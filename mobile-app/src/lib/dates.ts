import type { Lang } from '@/lib/i18n';

const WEEKDAYS = { zh: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const parse = (iso: string) => new Date(`${iso}T12:00:00Z`);

export const weekday = (iso: string, lang: Lang = 'zh') => WEEKDAYS[lang][parse(iso).getUTCDay()];
export const monthDay = (iso: string, lang: Lang = 'zh') => { const d = parse(iso); return lang === 'en' ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
export const monthShort = (iso: string, lang: Lang = 'zh') => { const d = parse(iso); return lang === 'en' ? MONTHS[d.getUTCMonth()] : `${d.getUTCMonth() + 1}月`; };
export const shortDay = (iso: string, lang: Lang = 'zh') => { const d = parse(iso); return lang === 'en' ? `${d.getUTCDate()}/${d.getUTCMonth() + 1}` : `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

export function daysBetween(start: string, end: string) {
  const out: string[] = [];
  for (let d = parse(start); d <= parse(end); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

/** "本周每天" / "周六 12月12日" / "周五、周六" (English: "Every day this week" / "Sat 12 Dec" ...) */
export function describeDates(dates: string[] | undefined, window?: { start: string; end: string }, lang: Lang = 'zh') {
  if (!dates?.length) return '';
  const sorted = [...dates].sort();
  if (window) {
    const all = daysBetween(window.start, window.end);
    if (all.every(d => sorted.includes(d))) return lang === 'en' ? 'Every day this week' : '本周每天';
  }
  if (sorted.length === 1) return `${weekday(sorted[0], lang)} ${monthDay(sorted[0], lang)}`;
  const consecutive = sorted.every((d, i) => i === 0 || daysBetween(sorted[i - 1], d).length === 2);
  const first = sorted[0], last = sorted[sorted.length - 1];
  if (consecutive && sorted.length > 2) return lang === 'en' ? `${weekday(first, lang)}–${weekday(last, lang)} (${shortDay(first, lang)}–${shortDay(last, lang)})` : `${weekday(first)}至${weekday(last)}（${shortDay(first)}–${shortDay(last)}）`;
  return sorted.map(d => `${weekday(d, lang)} ${shortDay(d, lang)}`).join(lang === 'en' ? ', ' : '、');
}

/** "12月7日–13日" -> "7–13 Dec" from the data window. */
export function weekLabel(window: { start: string; end: string }, zhLabel: string, lang: Lang) {
  if (lang !== 'en') return zhLabel;
  const s = parse(window.start), e = parse(window.end);
  return s.getUTCMonth() === e.getUTCMonth() ? `${s.getUTCDate()}–${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]}` : `${monthDay(window.start, 'en')} – ${monthDay(window.end, 'en')}`;
}

/** Frank 2026-12-13: events running 3+ days (exhibitions, Christmas trees, ice rink) go after one-off events. Same rule as the website homepage. */
export const isOngoing = (e: { dates?: string[] }) => (e.dates?.length ?? 0) >= 3;
export const ongoingLast = (a: { dates?: string[] }, b: { dates?: string[] }) => Number(isOngoing(a)) - Number(isOngoing(b));
