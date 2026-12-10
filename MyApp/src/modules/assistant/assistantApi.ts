import { baseApi } from '../../api/baseApi';
import type { VoiceLang } from './voice';
import type { AssistantScreen } from './assistantNav';

/** What Melo understood from what the user said. Nothing is saved until they say yes. */
export interface AssistantDraft {
  intent: 'reminder' | 'goal' | 'navigate' | 'unknown';
  /** Ready for POST /reminders as is. */
  reminder: { title: string; remind_at: string; repeat: 'NONE' | 'DAILY' | 'WEEKLY' } | null;
  /** A goal is a track ({ name: title, start_date, end_date }); each habit becomes a daily task. */
  goal: { title: string; days: number; start_date: string; end_date: string; habits: string[] } | null;
  /**
   * A screen to open (risky ones like delete account only open; the user
   * confirms there). query: words of a goal's name (screens 'goal' and
   * 'new_habit'). text: what to fill in (new reminder/goal/habit title, note text).
   */
  navigate: { screen: AssistantScreen; query: string | null; text?: string | null } | null;
  /** One short sentence Melo says back, in the user's language. */
  reply: string;
  source: 'ai' | 'rules';
}

/** The phone's local time with its UTC offset, e.g. 2026-12-10T18:05:00+05:30. */
export function localNowIso(d = new Date()): string {
  const pad = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const off = -d.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${sign}${pad(off / 60)}:${pad(off % 60)}`
  );
}

export const assistantApi = baseApi.injectEndpoints({
  endpoints: builder => ({
    parseSpeech: builder.mutation<AssistantDraft, { text: string; lang: VoiceLang }>({
      query: ({ text, lang }) => ({ url: '/assistant/parse', method: 'POST', body: { text, lang, now: localNowIso() } }),
    }),
  }),
});

export const { useParseSpeechMutation } = assistantApi;
