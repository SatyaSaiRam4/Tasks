/**
 * Repeating reminders on the phone: the later times it schedules and shows
 * follow the same rules as the server (counted from the first time, the
 * month's last day when it has no 31st).
 */
import { repeatLabel, upcomingTimes } from '../src/modules/reminders/repeat';

const at = (y: number, m: number, d: number, h = 9, min = 0) => new Date(y, m - 1, d, h, min);

it('a one-off reminder has only its own time', () => {
  const r = { remind_at: at(2026, 12, 20).toISOString(), repeat: 'NONE' as const, repeat_start: null };
  expect(upcomingTimes(r)).toEqual([at(2026, 12, 20)]);
  expect(repeatLabel('NONE')).toBeNull();
});

it('monthly on the 31st falls on the last day of shorter months, then back to the 31st', () => {
  const r = { remind_at: at(2027, 2, 28).toISOString(), repeat: 'MONTHLY' as const, repeat_start: at(2027, 1, 31).toISOString() };
  expect(upcomingTimes(r, 4)).toEqual([at(2027, 2, 28), at(2027, 3, 31), at(2027, 4, 30), at(2027, 5, 31)]);
});

it('daily schedules two weeks ahead by default, and stops at `until`', () => {
  const r = { remind_at: at(2026, 12, 10, 7, 30).toISOString(), repeat: 'DAILY' as const, repeat_start: at(2025, 1, 1, 7, 30).toISOString() };
  const times = upcomingTimes(r);
  expect(times).toHaveLength(14);
  expect(times[1]).toEqual(at(2026, 12, 11, 7, 30));
  expect(upcomingTimes(r, 100, at(2026, 12, 13, 0, 0))).toHaveLength(3);
});

it('yearly birthday', () => {
  const r = { remind_at: at(2027, 3, 14, 8).toISOString(), repeat: 'YEARLY' as const, repeat_start: at(2027, 3, 14, 8).toISOString() };
  expect(upcomingTimes(r, 3)).toEqual([at(2027, 3, 14, 8), at(2028, 3, 14, 8), at(2029, 3, 14, 8)]);
  expect(repeatLabel('YEARLY')).toBe('Every year');
});
