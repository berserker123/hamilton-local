// Hamilton kerbside collection dates. Red and yellow weeks alternate, but which one a street is on depends on
// the address, so the visitor tells us once (from the council lookup) and we count forward from there.
export type BinColour = 'red' | 'yellow';
export type BinSetting = { day: number; redParity: 0 | 1 }; // day: 1 = Monday … 5 = Friday
export type Collection = { usual: string; date: string; colour: BinColour };

const DAY = 86400000;
const KEY = 'hl-bin-week';

// Council-announced changes only: usual date -> actual date.
// https://hamilton.govt.nz/your-council/news/holiday-reminder-changes-to-hamiltons-kerbside-collections
export const HOLIDAY_MOVES: Record<string, string> = { '2026-12-25': '2026-12-26', '2027-01-01': '2027-01-02' };
export const HOLIDAY_NOTICE_UNTIL = '2027-01-02';

const toMs = (iso: string) => Date.parse(iso + 'T00:00:00Z');
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => toIso(toMs(iso) + n * DAY);
/** Weeks counted Monday to Sunday (1970-01-01 was a Thursday). */
export const weekIndex = (iso: string) => Math.floor((toMs(iso) / DAY + 3) / 7);
const mondayOf = (iso: string) => toIso((weekIndex(iso) * 7 - 3) * DAY);

/** The next `count` collection dates for a weekday, today included, with holiday moves applied. */
export function nextDates(today: string, day: number, count = 3) {
  const out: { usual: string; date: string }[] = [];
  for (let usual = addDays(mondayOf(today), day - 1); out.length < count; usual = addDays(usual, 7)) {
    const date = HOLIDAY_MOVES[usual] || usual;
    if (date >= today) out.push({ usual, date });
  }
  return out;
}

export function settingFrom(day: number, usual: string, colour: BinColour): BinSetting {
  const parity = weekIndex(usual) % 2;
  return { day, redParity: (colour === 'red' ? parity : 1 - parity) as 0 | 1 };
}

export function nextCollections(today: string, s: BinSetting, count = 3): Collection[] {
  return nextDates(today, s.day, count).map(d => ({ ...d, colour: weekIndex(d.usual) % 2 === s.redParity ? 'red' : 'yellow' }));
}

export function readSetting(raw: string | null): BinSetting | null {
  try {
    const v = JSON.parse(raw || 'null');
    return v && [1, 2, 3, 4, 5].includes(v.day) && (v.redParity === 0 || v.redParity === 1) ? { day: v.day, redParity: v.redParity } : null;
  } catch { return null; }
}
export function loadSetting() { try { return readSetting(localStorage.getItem(KEY)); } catch { return null; } }
export function saveSetting(s: BinSetting | null) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* Works for this visit only. */ }
}
