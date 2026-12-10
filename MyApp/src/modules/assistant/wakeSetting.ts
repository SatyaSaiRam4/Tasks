import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * "Hey Melo" (waking Melo by voice) is a choice per phone: 'unset' until
 * Melo has asked once (on the first Talk to Melo), then 'on' or 'off'
 * (changeable in Settings → Melo).
 */
export type WakeSetting = 'unset' | 'on' | 'off';

const KEY = 'memo.heyMelo';
let current: WakeSetting | null = null;
const listeners = new Set<(v: WakeSetting) => void>();
let loading: Promise<WakeSetting> | null = null;

function load(): Promise<WakeSetting> {
  if (current) return Promise.resolve(current);
  loading ??= AsyncStorage.getItem(KEY)
    .then(v => (v === 'on' || v === 'off' ? v : 'unset') as WakeSetting)
    .catch(() => 'unset' as WakeSetting)
    .then(v => {
      current ??= v;
      return current;
    });
  return loading;
}

export function setWakeSetting(next: WakeSetting) {
  current = next;
  AsyncStorage.setItem(KEY, next).catch(() => undefined);
  listeners.forEach(l => l(next));
}

/** The setting (null while it's being read from the phone) and a setter. */
export function useWakeSetting(): [WakeSetting | null, (v: WakeSetting) => void] {
  const [value, setValue] = useState<WakeSetting | null>(current);
  useEffect(() => {
    listeners.add(setValue);
    load().then(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return [value, setWakeSetting];
}
