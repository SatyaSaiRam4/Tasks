/**
 * Repeating reminders on the phone. The server keeps `remind_at` on the next
 * time and moves it on once that time passes; the phone works out the times
 * after it (with the same rules as the server's repeat.py) so it can ring
 * them even when Memo isn't opened, and show them on later days.
 *
 * Every time is counted from `repeat_start`, the first time, in local time:
 * "the 31st of every month" is the 30th in April and the 31st again in May.
 */
export type Repeat = 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export const REPEAT_OPTIONS: { value: Repeat; label: string }[] = [
  { value: 'NONE', label: 'Once' },
  { value: 'DAILY', label: 'Every day' },
  { value: 'WEEKLY', label: 'Every week' },
  { value: 'MONTHLY', label: 'Every month' },
  { value: 'YEARLY', label: 'Every year' },
];

export function repeatLabel(repeat: Repeat | null | undefined): string | null {
  if (!repeat || repeat === 'NONE') return null;
  return REPEAT_OPTIONS.find(o => o.value === repeat)?.label ?? null;
}

/** `start` moved by whole months; a day the month doesn't have becomes its last day. */
function addMonths(start: Date, months: number): Date {
  const d = new Date(start.getFullYear(), start.getMonth() + months, 1, start.getHours(), start.getMinutes(), start.getSeconds());
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(start.getDate(), last));
  return d;
}

/** The n-th time (0 = the first) of a reminder that repeats from `start`. */
export function occurrence(start: Date, repeat: Repeat, n: number): Date {
  switch (repeat) {
    case 'DAILY':
      return new Date(start.getFullYear(), start.getMonth(), start.getDate() + n, start.getHours(), start.getMinutes(), start.getSeconds());
    case 'WEEKLY':
      return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * n, start.getHours(), start.getMinutes(), start.getSeconds());
    case 'MONTHLY':
      return addMonths(start, n);
    case 'YEARLY':
      return addMonths(start, 12 * n);
    default:
      return start;
  }
}

/** How many times ahead the phone schedules, so it keeps ringing for a while without Memo being opened. */
export const TIMES_AHEAD: Record<Repeat, number> = { NONE: 1, DAILY: 14, WEEKLY: 8, MONTHLY: 6, YEARLY: 3 };

interface Repeating {
  remind_at: string;
  repeat?: Repeat | null;
  repeat_start?: string | null;
}

/**
 * The reminder's next time, then the ones after it: at most `max`, none after
 * `until`. A one-off reminder gives just its own time.
 */
export function upcomingTimes(r: Repeating, max = TIMES_AHEAD[r.repeat ?? 'NONE'], until?: Date): Date[] {
  const first = new Date(r.remind_at);
  const repeat = r.repeat ?? 'NONE';
  const out = [first];
  if (repeat === 'NONE') return out;
  const start = new Date(r.repeat_start ?? r.remind_at);
  // Jump close to `first` (a daily reminder can be years old), then walk on.
  const days = Math.floor((first.getTime() - start.getTime()) / 86400000);
  let n = Math.max({ DAILY: days, WEEKLY: Math.floor(days / 7), MONTHLY: Math.floor(days / 31), YEARLY: Math.floor(days / 366) }[repeat] - 1, 0);
  while (out.length < max) {
    const t = occurrence(start, repeat, n++);
    if (t.getTime() <= first.getTime()) continue;
    if (until && t.getTime() > until.getTime()) break;
    out.push(t);
  }
  return out;
}
