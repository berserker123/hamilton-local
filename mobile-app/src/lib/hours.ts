// 汉密尔顿一日 (Hamilton Hours): pure time and sun maths, no React Native imports (tested in tests/hours.test.mjs).
import { getPosition, getTimes } from 'suncalc';

export const TZ = 'Pacific/Auckland';
export const DAY = 1440;

export type HoursManifest = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** The date the frames were rendered for (YYYY-MM-DD, NZ local). */
  renderDate: string;
  timezone: string;
  weathers: string[];
  /** "HHMM" in NZ local time, sorted. */
  frames: string[];
  /** Absolute URL of the scene folder, ending in "/"; empty for the frames bundled in the app. */
  baseUrl: string;
  attribution: string;
  placeholder?: boolean;
};

const FRAME = /^([01]\d|2[0-3])[0-5]\d$/;
export const frameMinutes = (f: string) => Number(f.slice(0, 2)) * 60 + Number(f.slice(2));

export function isHoursManifest(v: unknown): v is HoursManifest {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const m = v as Record<string, unknown>;
  const strings = (x: unknown) => Array.isArray(x) && x.length > 0 && x.every(s => typeof s === 'string');
  if (!(typeof m.id === 'string' && typeof m.name === 'string' && typeof m.attribution === 'string')) return false;
  if (!(typeof m.lat === 'number' && typeof m.lng === 'number')) return false;
  if (!(typeof m.renderDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.renderDate))) return false;
  if (!(strings(m.weathers) && strings(m.frames))) return false;
  const frames = m.frames as string[];
  if (frames.length < 2 || !frames.every(f => FRAME.test(f))) return false;
  if (!frames.every((f, i) => i === 0 || frameMinutes(frames[i - 1]) < frameMinutes(f))) return false;
  return typeof m.baseUrl === 'string' && (m.baseUrl === '' || /^https:\/\/.+\/$/.test(m.baseUrl));
}

/** The two frames either side of minute t (wrapping past midnight), and how far t is from A to B (0–1). */
export function bracket(frames: string[], t: number) {
  const m = frames.map(frameMinutes);
  const n = m.length;
  const x = ((t % DAY) + DAY) % DAY;
  for (let i = 0; i < n - 1; i++) {
    if (x >= m[i] && x < m[i + 1]) return { a: i, b: i + 1, mix: (x - m[i]) / (m[i + 1] - m[i]) };
  }
  const span = m[0] + DAY - m[n - 1];
  const into = x >= m[n - 1] ? x - m[n - 1] : x + DAY - m[n - 1];
  return { a: n - 1, b: 0, mix: into / span };
}

const parts = (d: Date) => {
  const p = new Intl.DateTimeFormat('en-NZ', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d);
  const get = (type: string) => Number(p.find(x => x.type === type)?.value);
  return { y: get('year'), mo: get('month'), d: get('day'), h: get('hour') % 24, mi: get('minute'), s: get('second') };
};

/** NZ local date (YYYY-MM-DD) and minute of the day for an instant. */
export function nzClock(now = new Date()) {
  const p = parts(now);
  const date = `${p.y}-${String(p.mo).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  return { date, minutes: p.h * 60 + p.mi + p.s / 60 };
}

/** The instant of NZ local `minutes` on `date`, handling NZST/NZDT. */
export function nzInstant(date: string, minutes: number) {
  const [y, mo, d] = date.split('-').map(Number);
  const wall = Date.UTC(y, mo - 1, d) + minutes * 60000;
  let guess = wall - 13 * 3600000;
  for (let i = 0; i < 2; i++) {
    const p = parts(new Date(guess));
    const seen = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
    guess += wall - seen;
  }
  return new Date(guess);
}

// SunCalc gives null when the sun never rises/sets that day (not at Hamilton's latitude); show it as NaN.
const minutesOn = (date: string, at: Date | null) => {
  if (!at) return NaN;
  const c = nzClock(at);
  return c.minutes + (c.date < date ? -DAY : c.date > date ? DAY : 0);
};

/** Sun times on an NZ date, as minutes of that day. */
export function sunDay(date: string, lat: number, lng: number) {
  const t = getTimes(nzInstant(date, 12 * 60), lat, lng);
  return {
    sunrise: minutesOn(date, t.sunrise),
    sunset: minutesOn(date, t.sunset),
    noon: minutesOn(date, t.solarNoon),
    /** Morning golden hour ends / evening golden hour starts. */
    goldenMorningEnd: minutesOn(date, t.goldenHourEnd),
    goldenEveningStart: minutesOn(date, t.goldenHour),
    dawn: minutesOn(date, t.dawn),
    dusk: minutesOn(date, t.dusk),
  };
}

export const sunAltitude = (date: string, minutes: number, lat: number, lng: number) =>
  getPosition(nzInstant(date, minutes), lat, lng).altitude;

export function phase(altitude: number, minutes: number, noon: number) {
  if (altitude < -6) return '夜晚';
  if (altitude < 0) return minutes < noon ? '黎明' : '暮色';
  if (altitude < 6) return minutes < noon ? '日出' : '日落';
  if (altitude < 12) return '黄金时段';
  return '白天';
}

// Sky colour by sun altitude (degrees): night navy → dawn violet → sunrise orange → day blue.
const ANCHORS: [number, [number, number, number]][] = [
  [-18, [14, 26, 58]],
  [-10, [30, 45, 90]],
  [-4, [107, 78, 138]],
  [0, [240, 138, 60]],
  [6, [246, 185, 107]],
  [15, [156, 203, 234]],
  [40, [191, 227, 247]],
];
export function skyColor(alt: number) {
  if (alt <= ANCHORS[0][0]) return rgb(ANCHORS[0][1]);
  for (let i = 1; i < ANCHORS.length; i++) {
    const [a1, c1] = ANCHORS[i];
    if (alt <= a1) {
      const [a0, c0] = ANCHORS[i - 1];
      const k = (alt - a0) / (a1 - a0);
      return rgb(c0.map((v, j) => v + (c1[j] - v) * k) as [number, number, number]);
    }
  }
  return rgb(ANCHORS[ANCHORS.length - 1][1]);
}
const rgb = ([r, g, b]: [number, number, number]) => `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;

/** Colour stops for the timeline, one every `step` minutes across the day. */
export function timelineStops(date: string, lat: number, lng: number, step = 30) {
  const colors: string[] = [];
  const locations: number[] = [];
  for (let m = 0; m <= DAY; m += step) {
    colors.push(skyColor(sunAltitude(date, m, lat, lng)));
    locations.push(m / DAY);
  }
  return { colors, locations };
}

export const hm = (minutes: number) => {
  const x = Math.round(((minutes % DAY) + DAY) % DAY) % DAY;
  return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
};
