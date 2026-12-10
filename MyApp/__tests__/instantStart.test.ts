/**
 * A cold start opens Home with the data saved on the phone last time (fresh
 * data loads behind it), instead of grey placeholders while the server answers.
 */
// jest.setup.js stands this module in for every other test; here it's the subject.
jest.unmock('../src/api/persistCache');

const mockPlain = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockPlain.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      mockPlain.set(k, v);
    },
    removeItem: async (k: string) => {
      mockPlain.delete(k);
    },
    getMany: async (keys: string[]) => Object.fromEntries(keys.map(k => [k, mockPlain.get(k) ?? null])),
    setMany: async (entries: Record<string, string>) => Object.entries(entries).forEach(([k, v]) => mockPlain.set(k, v)),
    removeMany: async (keys: string[]) => keys.forEach(k => mockPlain.delete(k)),
  },
}));

const USER = { id: 'u1', email: 'a@example.com', display_name: 'A' };
const DASHBOARD = { streak: { current_streak: 3 }, upcoming_reminders: [] };

beforeEach(() => {
  jest.resetModules();
  mockPlain.clear();
  mockPlain.set('@rememberly/access_token', 'a');
  mockPlain.set('@rememberly/refresh_token', 'r');
  mockPlain.set('@rememberly/user', JSON.stringify(USER));
  mockPlain.set(
    '@memo/api_cache_v1',
    JSON.stringify({ userId: 'u1', entries: [{ endpointName: 'getDashboard', originalArgs: undefined, data: DASHBOARD }] }),
  );
  // No server in tests: every request just fails.
  globalThis.fetch = jest.fn(() => Promise.reject(new Error('offline'))) as never;
});

test('saved data is back before the first screen, and stays saved', async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  const { store } = require('../src/app/store');
  const { baseApi } = require('../src/api/baseApi');
  require('../src/modules/streaks/streaksApi');
  const { hydrateApiCache } = require('../src/api/persistCache');
  const { restoreSession } = require('../src/modules/auth/authSlice');

  await hydrateApiCache(store.dispatch);
  await store.dispatch(restoreSession());

  const dashboard = baseApi.endpoints.getDashboard.select(undefined)(store.getState());
  expect(dashboard.data).toEqual(DASHBOARD);

  // The next save (2 s later) keeps the copy for the start after this one.
  jest.advanceTimersByTime(2500);
  await Promise.resolve();
  const saved = JSON.parse(mockPlain.get('@memo/api_cache_v1') ?? 'null');
  expect(saved?.entries?.map((e: { endpointName: string }) => e.endpointName)).toContain('getDashboard');
  jest.useRealTimers();
});

test('a slow sign-in at launch never deletes the saved copy', async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  const { store } = require('../src/app/store');
  require('../src/modules/streaks/streaksApi');
  const { hydrateApiCache } = require('../src/api/persistCache');

  await hydrateApiCache(store.dispatch);
  // The save timer fires while the session is still being read.
  jest.advanceTimersByTime(2500);
  await Promise.resolve();
  expect(mockPlain.has('@memo/api_cache_v1')).toBe(true);
  jest.useRealTimers();
});

test('a huge copy keeps Home’s data and leaves out old goal grids', async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  const { store } = require('../src/app/store');
  require('../src/modules/streaks/streaksApi');
  require('../src/modules/routines/routinesApi');
  const { baseApi } = require('../src/api/baseApi');
  const { restoreSession } = require('../src/modules/auth/authSlice');
  await store.dispatch(restoreSession());
  const big = 'గ'.repeat(400_000);
  await store.dispatch(baseApi.util.upsertQueryData('trackGrid' as never, 'old-1' as never, { big } as never));
  await store.dispatch(baseApi.util.upsertQueryData('trackGrid' as never, 'old-2' as never, { big } as never));
  await store.dispatch(baseApi.util.upsertQueryData('getDashboard' as never, undefined as never, DASHBOARD as never));
  jest.advanceTimersByTime(2500);
  await Promise.resolve();
  const saved = JSON.parse(mockPlain.get('@memo/api_cache_v1') ?? 'null');
  expect(saved.entries[0].endpointName).toBe('getDashboard');
  expect(saved.entries.filter((e: { endpointName: string }) => e.endpointName === 'trackGrid')).toHaveLength(1);
  expect(mockPlain.get('@memo/api_cache_v1')!.length).toBeLessThan(600_000 + 1000);
  jest.useRealTimers();
});
