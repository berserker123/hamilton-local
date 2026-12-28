// 屯里二三事 / Tron Talk: shared by the SPA, static build, feed and tests.
export const ALERT_LIMIT = 3;
export const HOME_CARD_LIMIT = 6;
export const TALK_TOPICS = [
  { id: 'money', zh: '钱袋子', en: 'Money' },
  { id: 'travel', zh: '出门在外', en: 'Getting around' },
  { id: 'kids', zh: '带娃日常', en: 'Kids' },
  { id: 'health', zh: '身子骨', en: 'Health' },
];

export function talkHref(id) {
  return id ? '/talk/' + encodeURIComponent(id) + '/' : '/talk/';
}

export function talkIdFromPath(pathname = '/') {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'talk' || !parts[1]) return '';
  try { return decodeURIComponent(parts[1]); } catch { return ''; }
}

/** Calendar date in New Zealand, so content expires at local midnight. */
export function nzDate(now = Date.now()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
}

export const isCurrent = (until, now = Date.now()) => !until || nzDate(now) <= until;

export function activeAlerts(data, now = Date.now()) {
  return (data.alerts || [])
    .filter(alert => isCurrent(alert.until, now))
    .sort((a, b) => a.until.localeCompare(b.until))
    .slice(0, ALERT_LIMIT);
}

/** Drafts (`"draft": true`) are written but not released: no page, no card, no search, no feed.
 *  Scheduled articles (Frank 2026-12-12, for his holiday) carry a future `published` date and stay
 *  hidden the same way until that day in New Zealand; the daily rebuild then gives them a page. */
export const isReleased = (article, now = Date.now()) => !article.draft && (!article.published || article.published <= nzDate(now));
export const liveArticles = (data, now = Date.now()) => (data.articles || []).filter(article => isReleased(article, now));

/** A season guide (`layout: 'hub'`) links to articles that may still be scheduled. List items pointing at
 *  an article that is not out yet are left out, and appear by themselves on that article's day. */
export function releasedLinks(markdown, data, now = Date.now()) {
  const live = new Set(liveArticles(data, now).map(article => article.id));
  return String(markdown || '').split('\n').filter(line => {
    const link = /^- \[[^\]]+\]\((\/talk\/[^)]+)\)/.exec(line);
    return !link || live.has(talkIdFromPath(link[1]));
  }).join('\n');
}

/** The season guide an article belongs to, if one is running and links to it. */
export function guideFor(article, data, bodies, now = Date.now()) {
  return activeArticles(data, now).find(item => item.layout === 'hub' && item.id !== article.id && (bodies[item.id] || '').includes('](' + talkHref(article.id) + ')'));
}

export function activeArticles(data, now = Date.now()) {
  return liveArticles(data, now)
    .filter(article => isCurrent(article.validUntil, now))
    .sort((a, b) => b.published.localeCompare(a.published));
}

export function activeNews(data, now = Date.now()) {
  return (data.news || [])
    .filter(item => isCurrent(item.until, now))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Featured long reads (the homepage banner and the top of /talk/), lowest `featured` first. */
// Frank 2026-12-10: only the newest featured long read.
export const FEATURED_LIMIT = 1;
export function featuredArticles(data, now = Date.now()) {
  return activeArticles(data, now)
    .filter(article => article.featured && !isQuiet(article, now))
    .sort((a, b) => a.featured - b.featured)
    .slice(0, FEATURED_LIMIT);
}

/** The homepage banner (Frank 2026-12-09: five articles): the current articles, newest first,
 *  with the featured long read second to last (Frank 2026-12-12: new articles go into the banner by default),
 *  hand-picked (`home`) breaking ties, up to BANNER_LIMIT. With nothing
 *  featured it still shows the newest articles, so the homepage always links into Tron Talk.
 *  An article with `pinUntil` (a season guide) leads the banner until that date. With `pinFrom` it can be
 *  published earlier without fuss: until that day it is an ordinary article in the /talk/ list and stays off
 *  the homepage and out of the featured slot (Frank 2026-12-25). */
export const BANNER_LIMIT = 5;
const isQuiet = (article, now) => !!article.pinFrom && nzDate(now) < article.pinFrom;
const pinnedArticle = (data, now) => activeArticles(data, now).find(article => article.pinUntil && isCurrent(article.pinUntil, now) && !isQuiet(article, now));
/** While a pinned guide has a `season`, the homepage section takes its name and shows only the guide and
 *  the articles in `season.with` (Frank 2026-12-22: 屯里二三事 becomes 留学生专题). Ends with `pinUntil`. */
export function bannerSeason(data, now = Date.now()) {
  const article = pinnedArticle(data, now);
  return article?.season ? { id: article.id, ...article.season } : null;
}
export function bannerArticles(data, now = Date.now()) {
  const pin = pinnedArticle(data, now);
  const pinned = pin ? [pin] : [];
  const season = bannerSeason(data, now);
  const inSeason = article => !season || season.with.includes(article.id);
  const featured = featuredArticles(data, now).filter(article => !pinned.includes(article) && inSeason(article));
  const picked = new Set([...pinned, ...featured].map(article => article.id));
  const rank = article => article.home ?? Number.MAX_SAFE_INTEGER;
  const rest = activeArticles(data, now)
    .filter(article => !picked.has(article.id) && !isQuiet(article, now) && inSeason(article))
    .sort((a, b) => b.published.localeCompare(a.published) || rank(a) - rank(b));
  // Frank 2026-12-12: newest articles lead; the featured long read sits second to last.
  const before = Math.max(0, BANNER_LIMIT - pinned.length - featured.length - 1);
  return [...pinned, ...rest.slice(0, before), ...featured, ...rest.slice(before)].slice(0, BANNER_LIMIT);
}

/** The line under the season section (Frank 2026-12-28): the newest article published since the guide went up.
 *  The section itself keeps its own articles, so new ones appear here instead of replacing them. */
export function seasonLatest(data, now = Date.now()) {
  const pin = pinnedArticle(data, now);
  if (!pin?.season) return null;
  const shown = new Set(bannerArticles(data, now).map(article => article.id));
  return activeArticles(data, now).find(article => article.published > pin.published && !shown.has(article.id)) || null;
}

/** Homepage cards: hand-picked items first, then the newest. Expired items drop out automatically.
 *  Articles already in the banner are left out here. */
export function homeFeed(data, now = Date.now()) {
  const featured = new Set(bannerArticles(data, now).map(article => article.id));
  const news = activeNews(data, now).map(item => ({ kind: 'news', item, date: item.date }));
  const articles = activeArticles(data, now).filter(item => !featured.has(item.id) && !isQuiet(item, now)).map(item => ({ kind: 'article', item, date: item.published }));
  const rank = entry => entry.item.home ?? Number.MAX_SAFE_INTEGER;
  return [...news, ...articles]
    .sort((a, b) => rank(a) - rank(b) || b.date.localeCompare(a.date))
    .slice(0, HOME_CARD_LIMIT);
}

export const hasTopic = (item, topic) => topic === 'all' || (item.topics || []).includes(topic);

export function articlesForBoard(data, board, now = Date.now()) {
  return activeArticles(data, now).filter(article => article.board === board);
}

export function formatTalkDate(date, lang) {
  const [y, m, d] = String(date).split('-').map(Number);
  if (!y || !m || !d) return '';
  if (lang === 'en') return d + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + y;
  return y + '年' + m + '月' + d + '日';
}
