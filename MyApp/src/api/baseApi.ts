import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
  type FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query/react';
import type { RootState } from '../app/store';
import { API_ORIGINS, API_TIMEOUT_MS } from '../config/env';
import { apiBaseUrl, currentServer, failOver } from './servers';
import { credentialsSet, loggedOut, type AuthUser } from '../modules/auth/authSlice';
import { vaultLocked } from '../modules/vault/vaultSlice';
import { saveSession, clearSession } from '../utils/storage';

/** Shape returned by /auth/login, /auth/register and /auth/refresh. */
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

/** Endpoints that send a file (multipart form): fetch sets their content type. */
const UPLOAD_ENDPOINTS = new Set(['uploadVaultAudio', 'uploadPhoto', 'uploadVaultImage']);

const prepareHeaders = (headers: Headers, { getState, endpoint }: { getState: () => unknown; endpoint: string }) => {
    const state = getState() as RootState;
    const token = state.auth.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    // The Vault session token is a second, short-lived credential, held in memory only.
    if (state.vault.token) {
      headers.set('x-vault-token', state.vault.token);
    }
    if (!UPLOAD_ENDPOINTS.has(endpoint)) headers.set('content-type', 'application/json');
    return headers;
};

/** One client per backend server (see src/api/servers.ts). */
const serverQueries = API_ORIGINS.map((_, i) => fetchBaseQuery({ baseUrl: apiBaseUrl(i), prepareHeaders }));

type RawResult = Awaited<ReturnType<(typeof serverQueries)[number]>>;

/**
 * The server, not the request, is the problem: Render answers 502/503/504
 * (a suspended service answers 503 with a web page), the server can't be
 * reached, it doesn't answer in time, or it answers a web page instead of
 * the API's JSON.
 */
export function serverDown(result: RawResult): boolean {
  const error = result.error;
  if (!error) return false;
  if (error.status === 'FETCH_ERROR' || error.status === 'TIMEOUT_ERROR') return true;
  if (error.status === 'PARSING_ERROR') return error.originalStatus >= 500 || error.originalStatus === 404;
  return error.status === 502 || error.status === 503 || error.status === 504;
}

/**
 * Whether the same request may be sent to another server. Reading is always
 * safe. A change (POST, PATCH…) is sent again only when the first server
 * certainly didn't run it (Render refused it before it reached the app: 502 /
 * 503), so nothing is ever done twice; after a timeout the user retries.
 */
function mayResend(method: string, result: RawResult): boolean {
  if (method === 'GET' || method === 'HEAD') return true;
  const status = result.error?.status;
  const original = result.error && 'originalStatus' in result.error ? result.error.originalStatus : undefined;
  return status === 502 || status === 503 || original === 502 || original === 503;
}

/** Sends a request to the current server, moving to the next one(s) if it's down. */
const rawBaseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError, {}, FetchBaseQueryMeta> = async (
  args,
  api,
  extraOptions,
) => {
  const method = (typeof args === 'string' ? 'GET' : args.method ?? 'GET').toUpperCase();
  // Files take longer to send than ordinary requests.
  const timeoutMs = UPLOAD_ENDPOINTS.has(api.endpoint) ? 60000 : API_TIMEOUT_MS;
  let result!: RawResult;
  for (let attempt = 0; attempt < serverQueries.length; attempt++) {
    const server = currentServer();
    // Our own timeout, cancelled as soon as the server answers (fetchBaseQuery's
    // `timeout` leaves a timer running after every request).
    const controller = new AbortController();
    const onAbort = () => controller.abort(api.signal.reason);
    api.signal.addEventListener('abort', onAbort);
    const timer = setTimeout(() => controller.abort(Object.assign(new Error('signal timed out'), { name: 'TimeoutError' })), timeoutMs);
    try {
      result = await serverQueries[server](args, { ...api, signal: controller.signal }, extraOptions);
    } finally {
      clearTimeout(timer);
      api.signal.removeEventListener('abort', onAbort);
    }
    if (!serverDown(result)) return result;
    failOver(server);
    if (!mayResend(method, result)) return result;
  }
  return result;
};

// Endpoints that never need — and must never trigger — a token refresh.
const AUTH_FREE_URLS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password'];

function requestUrl(args: string | FetchArgs): string {
  return typeof args === 'string' ? args : args.url;
}

// Guards against a "refresh storm": if several requests 401 at once, only the
// first kicks off a refresh; the rest await that same in-flight promise.
let refreshPromise: Promise<RawResult> | null = null;

/**
 * Wraps fetchBaseQuery with automatic refresh-on-401 handling:
 *  - On a 401, calls POST /auth/refresh with the stored refresh token.
 *  - On success, stores the rotated tokens and retries the original request once.
 *  - On failure (or no refresh token available), logs the user out.
 */
export const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  // The server locked the Vault (session expired/invalid): drop our copy too.
  if (result.error?.status === 403 && result.meta?.response?.headers.get('x-vault-locked')) {
    api.dispatch(vaultLocked());
  }

  if (result.error && result.error.status === 401 && !AUTH_FREE_URLS.includes(requestUrl(args))) {
    const state = api.getState() as RootState;
    const refreshToken = state.auth.refreshToken;

    if (!refreshToken) {
      api.dispatch(loggedOut());
      clearSession().catch(() => undefined);
      return result;
    }

    if (!refreshPromise) {
      refreshPromise = Promise.resolve(
        rawBaseQuery(
          { url: '/auth/refresh', method: 'POST', body: { refresh_token: refreshToken } },
          api,
          extraOptions,
        ),
      ).finally(() => {
        refreshPromise = null;
      });
    }

    const refreshResult = await refreshPromise;

    if (refreshResult.data) {
      const data = refreshResult.data as TokenResponse;
      api.dispatch(
        credentialsSet({ user: data.user, accessToken: data.access_token, refreshToken: data.refresh_token }),
      );
      await saveSession({
        user: data.user,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
      }).catch(() => undefined);

      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(loggedOut());
      await clearSession().catch(() => undefined);
    }
  }

  return result;
};

/**
 * The single RTK Query API instance for the whole app. Feature modules call
 * `.injectEndpoints()` on this rather than creating their own `createApi`.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  // Keep data for 5 minutes after a screen closes (default 60s), so going
  // back to a screen shows it at once instead of a skeleton. Mutations still
  // invalidate by tag, so nothing stale lingers after a change.
  keepUnusedDataFor: 300,
  tagTypes: [
    'Me',
    'Profile',
    'Settings',
    'Dashboard',
    'Track',
    'Action',
    'Agenda',
    'Streak',
    'Achievement',
    'Reminder',
    'VaultStatus',
    'VaultEntry',
    'AdminUser',
    'AdminDashboard',
    'Wallet',
    'WhatsAppPlan',
    'AdminMoney',
    'Blocked',
    'AdminReport',
  ],
  endpoints: () => ({}),
});
