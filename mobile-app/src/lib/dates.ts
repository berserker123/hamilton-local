const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const parse = (iso: string) => new Date(`${iso}T12:00:00Z`);

export const weekday = (iso: string) => WEEKDAYS[parse(iso).getUTCDay()];
export const monthDay = (iso: string) => { const d = parse(iso); return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日`; };
export const shortDay = (iso: string) => { const d = parse(iso); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

export function daysBetween(start: string, end: string) {
  const out: string[] = [];
  for (let d = parse(start); d <= parse(end); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10));
  return out;
}

/** "12月7日–13日 每天" / "周六 12月12日" / "周五、周六" */
export function describeDates(dates: string[] | undefined, window?: { start: string; end: string }) {
  if (!dates?.length) return '';
  const sorted = [...dates].sort();
  if (window) {
    const all = daysBetween(window.start, window.end);
    if (all.every(d => sorted.includes(d))) return '本周每天';
  }
  if (sorted.length === 1) return `${weekday(sorted[0])} ${monthDay(sorted[0])}`;
  const consecutive = sorted.every((d, i) => i === 0 || daysBetween(sorted[i - 1], d).length === 2);
  if (consecutive && sorted.length > 2) return `${weekday(sorted[0])}至${weekday(sorted[sorted.length - 1])}（${shortDay(sorted[0])}–${shortDay(sorted[sorted.length - 1])}）`;
  return sorted.map(d => `${weekday(d)} ${shortDay(d)}`).join('、');
}
