import { localNowIso } from '../src/modules/assistant/assistantApi';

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
});
