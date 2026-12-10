import { localNowIso } from '../src/modules/assistant/assistantApi';
import { findGoal, quickNavigate } from '../src/modules/assistant/assistantNav';

describe('Talk to Melo', () => {
  it('sends the phone time with its UTC offset, which the server needs', () => {
    const iso = localNowIso(new Date(2026, 11, 10, 18, 5, 9));
    expect(iso).toMatch(/^2026-12-10T18:05:09[+-]\d{2}:\d{2}$/);
    // The offset matches this machine's time zone at that moment.
    const off = -new Date(2026, 11, 10, 18, 5, 9).getTimezoneOffset();
    const sign = off >= 0 ? '+' : '-';
    const hh = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
    const mm = String(Math.abs(off) % 60).padStart(2, '0');
    expect(iso.endsWith(`${sign}${hh}:${mm}`)).toBe(true);
    // And it parses back to the same moment.
    expect(new Date(iso).getTime()).toBe(new Date(2026, 11, 10, 18, 5, 9).getTime());
  });

  it('finds the goal the user named, and nothing when no goal is close', () => {
    const goals = [
      { id: '1', name: 'Get fit in 30 days' },
      { id: '2', name: 'Read 12 books' },
      { id: '3', name: 'Fitness morning walk' },
    ];
    expect(findGoal(goals, 'books')?.id).toBe('2');
    expect(findGoal(goals, 'my reading goal')?.id).toBe('2');
    expect(findGoal(goals, 'fitness')?.id).toBe('3');
    expect(findGoal(goals, 'guitar')).toBeNull();
    expect(findGoal(goals, 'my goal')).toBeNull();
    expect(findGoal([], 'fitness')).toBeNull();
  });

  it('opens plain screen asks on the phone, without the server', () => {
    const screen = (said: string) => quickNavigate(said, 'en')?.navigate?.screen ?? null;
    expect(screen('Change my password')).toBe('change_password');
    expect(screen('I want to change password')).toBe('change_password');
    expect(screen('delete my account')).toBe('delete_account');
    expect(screen('open settings')).toBe('settings');
    expect(screen('log out')).toBe('settings');
    expect(screen('show me the news')).toBe('news');
    expect(screen('go to my streak')).toBe('streak');
    expect(screen('my reminders')).toBe('reminders');
    expect(quickNavigate('సెట్టింగ్స్ తెరువు', 'te')?.reply).toBe('సెట్టింగ్స్ తెరుస్తున్నాను.');
  });

  it('leaves anything to write down or schedule to the server', () => {
    const quick = (said: string) => quickNavigate(said, 'en');
    expect(quick('remind me to change my password tomorrow')).toBeNull();
    expect(quick('news at 7 pm')).toBeNull();
    expect(quick('set a reminder to read the news')).toBeNull();
    expect(quick('write a note about my profile')).toBeNull();
    expect(quick('add a habit to my fitness goal')).toBeNull();
    expect(quick('open my fitness goal')).toBeNull();
    expect(quick('call amma tomorrow at seven in the evening please now')).toBeNull();
    expect(quick('hello')).toBeNull();
  });
});
