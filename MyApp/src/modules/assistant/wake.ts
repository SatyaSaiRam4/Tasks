import { useEffect, useRef } from 'react';
import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

/**
 * "Hey Melo": the offline wake-word listener (android/.../MemoWakeModule.kt).
 * It runs on the phone only, records nothing, and stops whenever Memo is in
 * the background.
 */
type WakeEvent = { type: 'wake' } | { type: 'error'; code: 'permission' | 'model' | 'other' };

type Native = { start(): void; stop(): void };

const native: Native | undefined = Platform.OS === 'android' ? NativeModules.MemoWake : undefined;
const emitter = native ? new NativeEventEmitter(NativeModules.MemoWake) : null;

export const wakeSupported = Boolean(native);

/**
 * Listens for "Hey Melo" while `active` is true (and the microphone is
 * already allowed; this never asks for it). Calls `onWake` when he's called.
 */
export function useHeyMelo(active: boolean, onWake: () => void) {
  const wake = useRef(onWake);
  wake.current = onWake;

  useEffect(() => {
    if (!native || !emitter || !active) return;
    let cancelled = false;
    const sub = emitter.addListener('MemoWake', e => {
      if ((e as WakeEvent).type === 'wake') wake.current();
    });
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO)
      .then(ok => {
        if (ok && !cancelled) native.start();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      sub.remove();
      native.stop();
    };
  }, [active]);
}
