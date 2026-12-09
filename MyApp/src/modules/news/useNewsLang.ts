import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NEWS_LANG_STORAGE_KEY } from '../../utils/storage';
import type { NewsLang } from './newsApi';

// Kept in memory too, so Home's ticker and the News screen agree at once.
let remembered: NewsLang | null = null;
const listeners = new Set<(lang: NewsLang) => void>();

/**
 * The news language chosen on this phone (Telugu, English or Both; Both until
 * chosen). Null while it's being read, so no wrong-language fetch goes out.
 */
export function useNewsLang(): [NewsLang | null, (next: NewsLang) => void] {
  const [lang, setLang] = useState<NewsLang | null>(remembered);
  useEffect(() => {
    listeners.add(setLang);
    if (!remembered) {
      AsyncStorage.getItem(NEWS_LANG_STORAGE_KEY)
        .catch(() => null)
        .then(saved => {
          remembered ??= saved === 'te' || saved === 'en' || saved === 'all' ? saved : 'all';
          setLang(remembered);
        });
    }
    return () => {
      listeners.delete(setLang);
    };
  }, []);
  const choose = useCallback((next: NewsLang) => {
    remembered = next;
    listeners.forEach(l => l(next));
    AsyncStorage.setItem(NEWS_LANG_STORAGE_KEY, next).catch(() => undefined);
  }, []);
  return [lang, choose];
}
