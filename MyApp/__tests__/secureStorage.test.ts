/**
 * Sign-in tokens are kept in the Keystore-backed MemoSecureStore, never in
 * plain AsyncStorage; tokens left in AsyncStorage by older versions move over once.
 */
import { NativeModules } from 'react-native';

const mockPlain = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockPlain.get(k) ?? null,
    setItem: async (k: string, v: string) => {
      mockPlain.set(k, v);
    },
    getMany: async (keys: string[]) => Object.fromEntries(keys.map(k => [k, mockPlain.get(k) ?? null])),
    setMany: async (entries: Record<string, string>) => Object.entries(entries).forEach(([k, v]) => mockPlain.set(k, v)),
    removeMany: async (keys: string[]) => keys.forEach(k => mockPlain.delete(k)),
  },
}));

const vault = new Map<string, string>();
let failWrites = false;
(NativeModules as any).MemoSecureStore = {
  setItem: async (k: string, v: string) => {
    if (failWrites) throw new Error('keystore broken');
    vault.set(k, v);
    return true;
  },
  getItem: async (k: string) => vault.get(k) ?? null,
  removeItem: async (k: string) => vault.delete(k),
};

// Imported after the native module stand-in exists.
const storage = require('../src/utils/storage') as typeof import('../src/utils/storage');

const USER = { id: 'u1', email: 'a@example.com', display_name: 'A' } as any;
const ACCESS = '@rememberly/access_token';
const REFRESH = '@rememberly/refresh_token';

beforeEach(() => {
  mockPlain.clear();
  vault.clear();
  failWrites = false;
});

test('a new session keeps its tokens only in the secure store', async () => {
  await storage.saveSession({ user: USER, accessToken: 'acc', refreshToken: 'ref' });
  expect(vault.get(ACCESS)).toBe('acc');
  expect(vault.get(REFRESH)).toBe('ref');
  expect(mockPlain.has(ACCESS) || mockPlain.has(REFRESH)).toBe(false);
  expect(await storage.loadSession()).toEqual({ user: USER, accessToken: 'acc', refreshToken: 'ref' });
});

test('tokens saved by an older version move into the secure store once', async () => {
  mockPlain.set(ACCESS, 'old-acc');
  mockPlain.set(REFRESH, 'old-ref');
  mockPlain.set('@rememberly/user', JSON.stringify(USER));
  const session = await storage.loadSession();
  expect(session?.refreshToken).toBe('old-ref');
  expect(vault.get(REFRESH)).toBe('old-ref');
  expect(mockPlain.has(ACCESS) || mockPlain.has(REFRESH)).toBe(false);
  // Next start reads them from the secure store.
  expect((await storage.loadSession())?.accessToken).toBe('old-acc');
});

test('a broken keystore never leaves tokens in plain storage', async () => {
  failWrites = true;
  await storage.saveSession({ user: USER, accessToken: 'acc', refreshToken: 'ref' });
  expect(mockPlain.has(ACCESS) || mockPlain.has(REFRESH)).toBe(false);
  expect(await storage.loadSession()).toBeNull(); // signs in again next time
});

test('signing out clears both stores', async () => {
  await storage.saveSession({ user: USER, accessToken: 'acc', refreshToken: 'ref' });
  await storage.clearSession();
  expect(vault.size).toBe(0);
  expect(mockPlain.size).toBe(0);
  expect(await storage.loadSession()).toBeNull();
});
