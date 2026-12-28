// NZ-date window for the festive deals section, plus a localhost-only preview hook.
export const FESTIVE_START = '2026-12-02';
export const FESTIVE_END = '2026-12-26';
// Boxing Day special (Frank, 2026-12-24). Frank 2026-12-28: hidden from the homepage and 本地生活 now that the day has passed.
export const BOXING_START = '2026-12-24';
export const BOXING_END = '2026-12-27';

export function nzDateString(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Pacific/Auckland',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(now));
}

export function isFestivePeriod(now = Date.now()) {
  const d = nzDateString(now);
  return d >= FESTIVE_START && d <= FESTIVE_END;
}

export function isBoxingDay(now = Date.now()) {
  const d = nzDateString(now);
  return d >= BOXING_START && d <= BOXING_END;
}

export function isBlackFridayPeriod(now = Date.now()) {
  return nzDateString(now) < FESTIVE_START;
}

export function isAfterFestive(now = Date.now()) {
  return nzDateString(now) > FESTIVE_END;
}

export function isLocalPreviewHost(hostname) {
  const host = hostname ?? (typeof location !== 'undefined' ? location.hostname : '');
  return /^(localhost|127\.0\.0\.1)$/.test(host);
}

export function festivePreviewRequested(search) {
  const raw = search ?? (typeof location !== 'undefined' ? location.search : '');
  const q = String(raw).startsWith('?') ? String(raw).slice(1) : String(raw);
  return new URLSearchParams(q).get('preview') === 'festive';
}

export function showFestive({ now = Date.now(), search, hostname, force } = {}) {
  if (force === 'festive') return true;
  if (force === 'blackfriday') return false;
  return isFestivePeriod(now) || (isLocalPreviewHost(hostname) && festivePreviewRequested(search));
}

export function showDealsTab(opts = {}) {
  if (showFestive(opts)) return true;
  if (opts.force === 'blackfriday') return true;
  return !isAfterFestive(opts.now ?? Date.now());
}

// Hide a card after its end date. The end date itself is still shown.
export function isEnded(ends, now = Date.now()) {
  if (!ends) return false;
  return nzDateString(now) > ends;
}

export const FESTIVE_META = {
  zh: {
    title: '圣诞好价 · 本地生活 · Hamilton Local',
    description: 'Hamilton Local · 本地生活 · 圣诞好价：对照近 90 天平时价，查看新西兰商家圣诞与节礼日优惠。价格来自商家页面，未核到的不收录。',
  },
  en: {
    title: 'Festive deals · Local Living · Hamilton Local',
    description: 'Hamilton Local · Local Living · Festive deals: compare NZ retailer Christmas and Boxing Day offers with typical prices from the last 90 days. Prices come from retailer pages; unverified offers are left out.',
  },
};
