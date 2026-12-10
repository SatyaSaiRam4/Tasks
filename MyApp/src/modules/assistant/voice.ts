import { NativeEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';

/**
 * Melo's ears and voice: the phone's own speech recognizer and text-to-speech
 * (android/.../MemoVoiceModule.kt). Free, nothing is recorded; what was heard
 * comes back as text.
 */
export type VoiceLang = 'te' | 'en';

export type VoiceEvent =
  | { type: 'ready' }
  | { type: 'level'; value: number }
  | { type: 'partial'; text: string }
  | { type: 'final'; text: string }
  | { type: 'error'; code: 'no-match' | 'no-speech' | 'permission' | 'network' | 'busy' | 'language' | 'unavailable' | 'other' }
  | { type: 'end' };

type Native = {
  isAvailable(): Promise<boolean>;
  start(lang: VoiceLang): void;
  stop(): void;
  cancel(): void;
  speak(text: string, lang: VoiceLang): Promise<boolean>;
  canSpeak(lang: VoiceLang): Promise<boolean>;
  stopSpeaking(): void;
};

const native: Native | undefined = Platform.OS === 'android' ? NativeModules.MemoVoice : undefined;
const emitter = native ? new NativeEventEmitter(NativeModules.MemoVoice) : null;

export const voice = {
  supported: Boolean(native),
  isAvailable: () => (native ? native.isAvailable().catch(() => false) : Promise.resolve(false)),
  /** Asks for the microphone (once); true when it's allowed. */
  async askMic(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    const mic = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
    if (await PermissionsAndroid.check(mic)) return true;
    const result = await PermissionsAndroid.request(mic, {
      title: 'Talk to Melo',
      message: 'Memo uses the microphone only while you talk to Melo. Your voice becomes text on your phone and is not recorded.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    });
    return result === PermissionsAndroid.RESULTS.GRANTED;
  },
  start: (lang: VoiceLang) => native?.start(lang),
  stop: () => native?.stop(),
  cancel: () => native?.cancel(),
  speak: (text: string, lang: VoiceLang) => (native ? native.speak(text, lang).catch(() => false) : Promise.resolve(false)),
  canSpeak: (lang: VoiceLang) => (native ? native.canSpeak(lang).catch(() => false) : Promise.resolve(false)),
  stopSpeaking: () => native?.stopSpeaking(),
  listen(handler: (event: VoiceEvent) => void) {
    const sub = emitter?.addListener('MemoVoice', handler as (e: unknown) => void);
    return () => sub?.remove();
  },
};

/** What to say when listening didn't work, in plain words. */
export function voiceErrorText(code: Extract<VoiceEvent, { type: 'error' }>['code'], lang: VoiceLang): string {
  const te = lang === 'te';
  switch (code) {
    case 'no-match':
    case 'no-speech':
      return te ? 'నాకు వినిపించలేదు. మళ్ళీ చెప్పండి.' : "I didn't catch that. Tap the mic and try again.";
    case 'permission':
      return te ? 'మైక్రోఫోన్ అనుమతి కావాలి.' : 'Allow the microphone to talk to me.';
    case 'network':
      return te ? 'ఇంటర్నెట్ లేదు. మళ్ళీ ప్రయత్నించండి.' : 'No internet right now. Try again in a moment.';
    case 'language':
      return te ? 'ఈ ఫోన్‌లో తెలుగు వాయిస్ లేదు. English ప్రయత్నించండి.' : "This phone can't listen in that language. Try English.";
    case 'unavailable':
      return "This phone doesn't have speech recognition. Install or turn on Google's voice typing to talk to me.";
    default:
      return te ? 'ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి.' : 'Something went wrong. Try again.';
  }
}
