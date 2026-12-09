import { NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AuthUser } from '../modules/auth/authSlice';

const KEYS = {
  ACCESS_TOKEN: '@rememberly/access_token',
  REFRESH_TOKEN: '@rememberly/refresh_token',
  USER: '@rememberly/user',
} as const;

/**
 * The sign-in tokens live in MemoSecureStore (Android): encrypted with an
 * AES-GCM key held in the Android Keystore (MemoSecureStoreModule.kt). The
 * user record (name, email, photo URL…) isn't a secret and stays in
 * AsyncStorage. Where the native module doesn't exist (tests, iOS) tokens fall
 * back to AsyncStorage.
 */
interface SecureStore {
  setItem(name: string, value: string): Promise<boolean>;
  getItem(name: string): Promise<string | null>;
  removeItem(name: string): Promise<boolean>;
}

const secure = (NativeModules as { MemoSecureStore?: SecureStore }).MemoSecureStore;

export interface StoredSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

async function writeTokens(accessToken: string, refreshToken: string): Promise<boolean> {
  if (!secure) {
    await AsyncStorage.setMany({ [KEYS.ACCESS_TOKEN]: accessToken, [KEYS.REFRESH_TOKEN]: refreshToken });
    return true;
  }
  try {
    await secure.setItem(KEYS.ACCESS_TOKEN, accessToken);
    await secure.setItem(KEYS.REFRESH_TOKEN, refreshToken);
    return true;
  } catch {
    // The Keystore failed: never fall back to plain storage. The session then
    // lasts until the app closes, and the user signs in again next time.
    return false;
  }
}

/** Persists the session so it survives an app restart. */
export async function saveSession(session: StoredSession): Promise<void> {
  const saved = await writeTokens(session.accessToken, session.refreshToken);
  if (secure) await AsyncStorage.removeMany([KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN]); // no plain copies
  if (saved) await AsyncStorage.setItem(KEYS.USER, JSON.stringify(session.user));
}

/** Keeps the saved user up to date (name, photo, tour finished…) without touching the tokens. */
export async function saveUser(user: AuthUser): Promise<void> {
  if ((await AsyncStorage.getItem(KEYS.USER)) === null) return; // signed out meanwhile
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(user));
}

/**
 * Reads the persisted session, if any. Returns null if incomplete/missing/corrupt.
 * Tokens saved in AsyncStorage by older versions of Memo are moved into the
 * secure store once, then removed from AsyncStorage.
 */
export async function loadSession(): Promise<StoredSession | null> {
  const values = await AsyncStorage.getMany([KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN, KEYS.USER]);
  let accessToken = values[KEYS.ACCESS_TOKEN];
  let refreshToken = values[KEYS.REFRESH_TOKEN];
  const userRaw = values[KEYS.USER];

  if (secure) {
    const legacy = accessToken && refreshToken ? { accessToken, refreshToken } : null;
    accessToken = await secure.getItem(KEYS.ACCESS_TOKEN);
    refreshToken = await secure.getItem(KEYS.REFRESH_TOKEN);
    if (legacy && (!accessToken || !refreshToken)) {
      // If the Keystore write fails the tokens still work until the app closes.
      await writeTokens(legacy.accessToken, legacy.refreshToken);
      accessToken = legacy.accessToken;
      refreshToken = legacy.refreshToken;
    }
    if (values[KEYS.ACCESS_TOKEN] || values[KEYS.REFRESH_TOKEN]) {
      await AsyncStorage.removeMany([KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN]);
    }
  }

  if (!accessToken || !refreshToken || !userRaw) {
    return null;
  }

  try {
    const user = JSON.parse(userRaw) as AuthUser;
    return { user, accessToken, refreshToken };
  } catch {
    return null;
  }
}

/** Clears the persisted session (logout, or refresh failure). */
export async function clearSession(): Promise<void> {
  await AsyncStorage.removeMany([KEYS.ACCESS_TOKEN, KEYS.REFRESH_TOKEN, KEYS.USER]);
  if (secure) {
    await secure.removeItem(KEYS.ACCESS_TOKEN).catch(() => undefined);
    await secure.removeItem(KEYS.REFRESH_TOKEN).catch(() => undefined);
  }
}

/** The chosen accent name; read at startup before any styles are created. */
export const ACCENT_STORAGE_KEY = '@rememberly/accent';
export const THEME_STORAGE_KEY = '@rememberly/theme';
/** Which news the News screen shows: "te", "en" or "all". */
export const NEWS_LANG_STORAGE_KEY = '@rememberly/news-lang';
