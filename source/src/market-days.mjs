// English wording for the recurring days and hours in events-and-markets.json, which are written in Chinese
// ("每月第二个周六（下次 12 月 12 日）"). Works from the existing fields, so the weekly data keeps its format.
// Bracketed notes stay in Chinese only; anything not recognised points the reader to the source.
const CJK = /[\u3400-\u9fff]/;
const DAYS = { 一: 'Monday', 二: 'Tuesday', 三: 'Wednesday', 四: 'Thursday', 五: 'Friday', 六: 'Saturday', 日: 'Sunday', 天: 'Sunday' };
const NTH = { 一: 'First', 二: 'Second', 三: 'Third', 四: 'Fourth' };

export function marketDayEn(day) {
  if (!CJK.test(day)) return day;
  const text = day.replace(/（[^）]*）/g, '').trim();
  const month = /^每月第([一二三四])个周([一二三四五六日天])$/.exec(text);
  if (month) {
    const skipped = /（(\d+) 月除外）/.exec(day);
    const name = skipped && new Intl.DateTimeFormat('en-NZ', { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2026, skipped[1] - 1, 1));
    return NTH[month[1]] + ' ' + DAYS[month[2]] + ' of the month' + (name ? ', except ' + name : '');
  }
  const week = /^(夏季|夏令时季)?每周([一二三四五六日天])(下午)?$/.exec(text);
  if (week) return 'Every ' + DAYS[week[2]] + (week[3] ? ' afternoon' : '') + (week[1] === '夏季' ? ' in summer' : week[1] ? ' during daylight saving' : '');
  return 'See the source for dates';
}

export function marketHoursEn(hours) {
  if (!CJK.test(hours)) return hours;
  const from = /^(\d{1,2}:\d{2}) 起，约 (\d+) 小时$/.exec(hours);
  return from ? 'From ' + from[1] + ', about ' + from[2] + ' hours' : 'Time unconfirmed';
}
