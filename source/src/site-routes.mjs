// Shared by the SPA and the static GitHub Pages build.
import riverTalkData from './data/river-talk.json' with { type: 'json' };
import { liveArticles, talkHref, talkIdFromPath, talkPath } from './river-talk.mjs';
import { localPath, registerEnglishPaths, stripEnglish } from './site-lang.mjs';
import { FESTIVE_META, isAfterFestive, isBoxingDay, showFestive, showDealsTab } from './festive-window.mjs';
import { TRAVEL_PATH, TRAVEL_META, TRAVEL_OG_IMAGE } from './travel-data.mjs';
import { SEO_META } from './seo-meta.mjs';
// Frank 2026-12-10: 实用工具 after 亲子遛娃, before 便民黄页.
export const SECTION_ORDER = ['home','living','weekend','kids','tools','services'];
export const TOOL_TABS = [
  ['lookup','一键查','Address lookup'], ['bins','垃圾分类与收运','Rubbish & recycling'], ['urgent','急诊信息','Urgent care'], ['bus','市区公交','City buses'],
  ['pay','税后收入','Pay calculator'], ['rent','租金查询','Rent check'], ['checklist','留学生清单','Student checklist'], ['benefits','家庭补贴','Family benefits'], ['car','车务提醒','WOF & rego'],
  ['gst','GST计算','GST calculator'], ['units','单位换算','Unit converter'],
  ['seasonal','季节提醒','Seasonal'], ['other','其他工具','Other tools'],
];
const toolAnchors = {
  'tool-bins':'bins', 'tool-lookup':'lookup', 'urgent-clinics':'urgent', 'tool-transport':'bus', 'tool-pay':'pay', 'tool-rent':'rent', 'tool-checklist':'checklist', 'tool-car':'car', 'tool-beds':'units',
  'tool-gst':'gst', 'tool-units':'units', 'tool-fishing':'seasonal', 'tool-pollen-flu':'seasonal',
  'tool-school-terms':'other', 'tool-find-school':'other',
  'tool-weather':'other', 'tool-outages':'other', 'tool-government':'other', 'tool-fuel':'other',
};
const petAnchors = new Set(['pets', ...['shops','boarding','grooming','vets','dog-parks','daycare'].map(id=>'pet-'+id)]);
export const AT_IDS = new Set(['stays','upick','everyday-places',...Object.keys(toolAnchors),...petAnchors]);
export function canonicalHash(hash) {
  const bare = hash.slice(1);
  if (petAnchors.has(bare)) return '#/services?tab=pets&at='+bare;
  if (Object.hasOwn(toolAnchors,bare)) return '#/tools?tab='+toolAnchors[bare]+'&at='+bare;
  if (!hash.startsWith('#/')) return '#/';
  const [path,query] = hash.slice(2).split('?');
  const params = new URLSearchParams(query);
  if (path === 'tools') {
    if (params.get('tab') === 'transport') {
      params.set('tab','bus');
      if (!params.has('at')) params.set('at','tool-transport');
    }
    const at = params.get('at') || '';
    if (Object.hasOwn(toolAnchors,at)) params.set('tab',toolAnchors[at]);
    return '#/tools'+(params.size?'?'+params:'');
  }
  if (path === 'weekend' && params.get('tab') === 'festivals') {
    params.set('tab','picks');
    return '#/weekend?'+params;
  }
  if (path === 'living' && (params.get('tab') === 'pets' || petAnchors.has(params.get('at') || ''))) {
    params.set('tab','pets');
    return '#/services?'+params;
  }
  return hash;
}

export const SITE_ORIGIN = 'https://hamiltonlocal.nz';
export const BLACKFRIDAY_TAB = ['blackfriday', '黑五专区', 'Black Friday'];
export const FESTIVE_TAB = ['festive', '圣诞好价', 'Festive deals'];
export const BOXING_TAB = ['boxing-day', 'Boxing Day', 'Boxing Day'];
const LIVING_CORE = [['grocers', '亚超与杂货', 'Asian grocers'], ['dining', '屯里食堂', 'Tron Eats'], ['places', '日常好去处', 'Everyday outings'], ['dogs', '遛狗好去处', 'Dog walks'], ['street-art', '壁画打卡', 'Street art'], ['upick', '季节采摘', 'U-Pick farms'], ['stays', '亲友住宿', 'Family stays'], ['travel', '出行', 'Getting around']];
const DEAL_TABS = new Set(['blackfriday', 'festive', 'boxing-day']);
// Seasonal deals sit before 精选住宿 (Frank 2026-12-08).
const withDeal = (...deals) => { const at = LIVING_CORE.findIndex(([id]) => id === 'stays'); return [...LIVING_CORE.slice(0, at), ...deals, ...LIVING_CORE.slice(at)]; };
export const TABS = {
  living: withDeal(FESTIVE_TAB, BOXING_TAB),
  weekend: [['picks', '活动日历', 'Events Calendar'], ['markets', '周末集市', 'Weekend markets']],
  kids: [['map', 'Playground 地图', 'Playground map'], ['places', '遛娃好去处', 'Family outings'], ['parties', '派对与场地', 'Parties & venues']],
  services: [['daily', '生活便民', 'Everyday services'], ['home', '房屋维护', 'Home maintenance'], ['trades', '专业工种', 'Skilled trades'], ['pets', '宠物指南', 'Pet Guide'], ['advisors', '专业顾问', 'Professional Advice']],
  tools: TOOL_TABS,
};
const SECTIONS = {
  home: ['首页', 'Home', 'Hamilton Local：汉密尔顿本地生活、周末活动、亲子遛娃、便民黄页与实用工具。独立整理的本地生活指南。', 'An independent local guide to Hamilton: daily essentials, local living, events, family outings and local services.'],
  tools: ['实用工具', 'Daily Essentials', '把日常琐事，安排得更顺手。', 'The practical side of life, all in one place.'],
  living: ['本地生活', 'Local Living', '从一日三餐，到日常散步。', 'Groceries, good food and a little fresh air.'],
  weekend: ['周末活动', "What's On", '留一点时间，给周末。', 'Make a little room for the weekend.'],
  kids: ['亲子遛娃', 'Kids & Family', '陪孩子，把城市慢慢逛遍。', 'Small adventures, close to home.'],
  services: ['便民黄页', 'Local Services', '家里家外，总有需要帮忙的时候。', 'A little help for everyday life.'],
  privacy: ['隐私政策', 'Privacy Policy', 'Hamilton Local 隐私政策：我们如何处理访客统计、反馈与来信，以及你的隐私权利。', 'Hamilton Local privacy policy: how we handle visit statistics, feedback and emails, and your privacy rights.'],
  search: ['搜索结果', 'Search', '在 Hamilton Local 查找汉密尔顿本地生活、实用工具、周末活动与亲子信息。', 'Search Hamilton Local for daily essentials, local living, events and family outings.'],
  talk: ['屯里二三事', 'Tron Talk', '屯里大事小事，给你唠明白。市政大白话、人生通关攻略、抠门研究所，讲清汉密尔顿的事跟你有什么关系。', 'Big and small news from The Tron: council news in plain words, life guides and money-saving notes.'],
};
function clipChars(text, max) {
  const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
  if (chars.length <= max) return chars.join('');
  return chars.slice(0, max).join('') + '…';
}
// 屯里食堂 was noindex while it had few places (2026-11-19); opened to search on 2026-12-12.
export const NOINDEX_PATHS = new Set([
  '/services/home/',
  '/services/trades/',
  '/services/daily/',
  '/services/advisors/',
  '/search/',
]);
const sectionPath = route => route === 'weekend' ? 'whatson' : route;

export function href(route, tab, q, at) {
  if (route === 'travel') return localPath(TRAVEL_PATH);
  const knownTab = TABS[route]?.some(item => item[0] === tab) || (route === 'living' && DEAL_TABS.has(tab));
  const path = route === 'home' || !Object.hasOwn(SECTIONS, route) ? '/' : '/' + sectionPath(route) + '/' + (knownTab ? tab + '/' : '');
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (AT_IDS.has(at)) params.set('at', at);
  return localPath(path) + (params.size ? '?' + params : '');
}

// 本地生活 tab bar (Frank 2026-12-09 redesign): overview plus four core lists. U-Pick, seasonal deals and
// getting around left the bar; their pages still work and the overview links to them.
// Frank 2026-12-10 mockup: no overview; 屯里二三事 first (and the /living/ landing), festive deals last while in season.
export const LIVING_NAV = [['talk', '屯里二三事', 'Tron Talk'], ['dining', '屯里食堂', 'Tron Eats'], ['places', '日常好去处', 'Everyday outings'], ['dogs', '遛狗好去处', 'Dog walks'], ['street-art', '壁画打卡', 'Street art'], ['grocers', '亚超与杂货', 'Asian grocers'], ['stays', '亲友住宿', 'Family stays']];
export function livingNavTabs(opts = {}) {
  // One seasonal slot: Boxing Day takes it from festive deals on 24 December.
  if (isBoxingDay(opts.now)) return [...LIVING_NAV, BOXING_TAB];
  return showFestive(opts) ? [...LIVING_NAV, FESTIVE_TAB] : LIVING_NAV;
}

export function navTabs(route, opts = {}) {
  if (route === 'living') return livingNavTabs(opts);
  return TABS[route];
}

export function selectedNavTab(route, tab, tabs) {
  const list = tabs || navTabs(route);
  if (list.some(item => item[0] === tab)) return tab;
  if (route === 'living' && DEAL_TABS.has(tab)) {
    const deals = list.find(item => DEAL_TABS.has(item[0]));
    if (deals) return deals[0];
  }
  return tab;
}

const BF_META = {
  zh: { title: '黑五专区 · 本地生活 · Hamilton Local', description: 'Hamilton Local · 本地生活 · 黑五专区：对照近 90 天平时价，查看新西兰商家黑五优惠。价格来自商家页面，未核到的不收录。' },
  en: { title: 'Black Friday · Local Living · Hamilton Local', description: 'Hamilton Local · Local Living · Black Friday: compare NZ retailer Black Friday offers with typical prices from the last 90 days. Prices come from retailer pages; unverified offers are left out.' },
};

// Landing tab when a section URL names none. 便民黄页 opens on 生活便民 (Frank 2026-12-08); 本地生活 on its overview (Frank 2026-12-09).
const DEFAULT_TAB = { services: 'daily', living: 'talk' };
export const defaultTab = route => DEFAULT_TAB[route] || TABS[route]?.[0][0] || '';

const CORE_PAGES = [...SECTION_ORDER, 'privacy', 'search'].flatMap(route => {
  const section = SECTIONS[route];
  const make = (tab = '') => {
    const labels = TABS[route]?.find(item => item[0] === tab);
    const path = href(route, tab);
    return {
      path, route, tab: tab || defaultTab(route),
      noindex: NOINDEX_PATHS.has(path),
      zh: { title: (labels ? labels[1] + ' · ' + section[0] : section[0]) + ' · Hamilton Local', description: labels ? 'Hamilton Local · ' + section[0] + ' · ' + labels[1] + '：' + section[2] : section[2] },
      en: { title: (labels ? labels[2] + ' · ' + section[1] : section[1]) + ' · Hamilton Local', description: labels ? 'Hamilton Local · ' + section[1] + ' · ' + labels[2] + ': ' + section[3] : section[3] },
    };
  };
  return [make(), ...(TABS[route] || []).map(([tab]) => make(tab))];
});
// 家庭补贴导航：中文搜索流量的入口，给它自己的标题和描述。
const benefitsPage = CORE_PAGES.find(page => page.path === '/tools/benefits/');
if (benefitsPage) {
  benefitsPage.zh = { title: '我家能领哪些补贴：20小时免费、FamilyBoost、Best Start 中文自测 · Hamilton Local', description: '6 道题中文自测，看看你家可能符合哪些新西兰育儿和托儿补贴：20 小时免费早教、FamilyBoost、Best Start、托儿补贴和 OSCAR。附中文申请步骤和官网链接，持工签也能先看清自己能领哪几项。' };
  benefitsPage.en = { title: 'Family Benefits Navigator: 20 Hours ECE, FamilyBoost, Best Start · Hamilton Local', description: 'Six questions to see which NZ childcare and family payments you may qualify for, with how to apply and official links: 20 Hours ECE, FamilyBoost, Best Start, Childcare Subsidy and OSCAR.' };
}
const festivePage = CORE_PAGES.find(page => page.path === '/living/festive/');
if (festivePage) {
  festivePage.zh = { title: FESTIVE_META.zh.title, description: FESTIVE_META.zh.description };
  festivePage.en = { title: FESTIVE_META.en.title, description: FESTIVE_META.en.description };
}
const boxingPage = CORE_PAGES.find(page => page.path === '/living/boxing-day/');
if (boxingPage) {
  boxingPage.zh = { title: 'Boxing Day 哪些值得出门？汉密尔顿 2026 购物指南 · Hamilton Local', description: '哪些去店里买，哪些在家下单，哪些别买。新西兰 Boxing Day 2026 商品、手机套餐和游戏价格，加上汉密尔顿商场 26 号开门时间。' };
  boxingPage.en = { title: 'Boxing Day 2026: what is worth leaving home for? · Hamilton Local', description: 'What to buy in store, what to order and what to skip in the NZ Boxing Day 2026 sales, with mobile plans, games and Hamilton opening times for 26 December.' };
}
// Black Friday was retired on 2026-12-02 (Frank): the old URL still opens, shows festive deals,
// points search engines at /living/festive/ and stays out of the sitemap.
const BLACKFRIDAY_PAGE = {
  path: '/living/blackfriday/', route: 'living', tab: 'blackfriday', noindex: true, canonical: '/living/festive/',
  zh: { title: FESTIVE_META.zh.title, description: FESTIVE_META.zh.description },
  en: { title: FESTIVE_META.en.title, description: FESTIVE_META.en.description },
};
export const PAGES = [...CORE_PAGES, BLACKFRIDAY_PAGE, {
  path: '/talk/', route: 'talk', tab: '', noindex: false,
  zh: { title: SECTIONS.talk[0] + ' · Hamilton Local', description: SECTIONS.talk[2] },
  en: { title: SECTIONS.talk[1] + ' · Hamilton Local', description: SECTIONS.talk[3] },
}, ...liveArticles(riverTalkData).map(article => ({
  path: talkPath(article.id), route: 'talk', tab: '', noindex: false, longRead: article.format === 'long', ...(article.cover ? { ogImage: article.cover } : {}),
  zh: { title: article.titleZh + ' · Hamilton Local', description: clipChars(article.answerZh, 120) },
  en: { title: article.titleEn + ' · ' + SECTIONS.talk[1] + ' · Hamilton Local', description: clipChars(article.answerEn, 160) },
})), {
  path: TRAVEL_PATH, route: 'travel', tab: '', noindex: false, ogImage: TRAVEL_OG_IMAGE,
  zh: TRAVEL_META.zh, en: TRAVEL_META.en,
}];

// Search-friendly titles and descriptions (src/seo-meta.mjs).
for (const page of PAGES) if (Object.hasOwn(SEO_META, page.path)) Object.assign(page, SEO_META[page.path]);

/** Pages with an English address under /en/ (Frank 2026-12-27). Left out: pages closed to search, the seasonal
 *  deals, and the long reads, whose body is only in Chinese. */
export const hasEnglish = page => !page.noindex && !page.longRead && !(page.route === 'living' && DEAL_TABS.has(page.tab));
export const EN_PAGES = PAGES.filter(hasEnglish);
registerEnglishPaths(EN_PAGES.map(page => page.path));
/** hreflang links between the two addresses. The Chinese address is the default: it picks a language by browser. */
const alternates = page => hasEnglish(page) ? [['zh-Hans', page.path], ['en', localPath(page.path, 'en')], ['x-default', page.path]] : [];

function parse(pathname, search = '') {
  const parts = stripEnglish(pathname).split('/').filter(Boolean);
  const params = new URLSearchParams(search);
  // The daily briefing was retired; its old links land on the column.
  if (parts[0] === 'news') return { route: 'talk', tab: '', params, explicitTab: false, talkId: '' };
  // Only one travel guide so far; /travel/ itself lands on it.
  if (parts[0] === 'travel') return { route: 'travel', tab: '', params, explicitTab: false, talkId: '' };
  if (parts[0] === 'talk') return { route: 'talk', tab: '', params, explicitTab: false, talkId: talkIdFromPath(pathname) };
  let route = parts[0] === 'whatson' ? 'weekend' : parts[0];
  if (parts[1]) params.set('tab', parts[1]);
  if (route === 'supermarkets') { route = 'living'; params.set('tab', 'grocers'); }
  if (!Object.hasOwn(SECTIONS, route)) route = 'home';
  // Reuse the current tool, pet and festival compatibility rules.
  const normalized = canonicalHash('#/' + (route === 'home' ? '' : route) + '?' + params);
  const [name, query] = normalized.slice(2).split('?');
  route = Object.hasOwn(SECTIONS, name) ? name : 'home';
  const next = new URLSearchParams(query);
  if (route === 'living' && next.get('tab') === 'places' && next.get('at') === 'upick') next.set('tab', 'upick');
  const requested = next.get('tab');
  const tab = TABS[route]?.find(item => item[0] === requested)?.[0] || (route === 'living' && DEAL_TABS.has(requested) ? requested : null) || defaultTab(route);
  return { route, tab, params: next, explicitTab: next.has('tab') };
}

export function readRoute(pathname = '/', search = '') {
  const {route,tab,params} = parse(pathname, search);
  return { route, tab, q: params.get('q') || '', at: AT_IDS.has(params.get('at')) ? params.get('at') : '' };
}

function pathWithParams(parsed) {
  const {route,tab,params,explicitTab} = parsed;
  params.delete('tab');
  const base = route === 'talk' ? talkHref(parsed.talkId) : route === 'travel' ? localPath(TRAVEL_PATH) : href(route, explicitTab ? tab : undefined);
  return base + (params.size ? '?' + params : '');
}

export function legacyHashPath(hash) {
  const bare = hash.slice(1);
  if (!hash.startsWith('#/') && !AT_IDS.has(bare)) return null;
  if (['stays','upick','everyday-places'].includes(bare)) return href('living', bare === 'everyday-places' ? 'places' : bare, undefined, bare);
  const [path, query] = hash.startsWith('#/') ? hash.slice(1).split('?') : canonicalHash(hash).slice(1).split('?');
  return pathWithParams(parse(path, query));
}

export function normalizeLocation({pathname = '/', search = '', hash = ''}) {
  const legacy = legacyHashPath(hash);
  if (legacy !== null) {
    const url = new URL(legacy, SITE_ORIGIN);
    const params = new URLSearchParams(search);
    params.delete('tab');
    for (const [key, value] of url.searchParams) params.set(key, value);
    return url.pathname + (params.size ? '?' + params : '');
  }
  const knownSection = ['whatson','weekend','supermarkets','privacy','search','news','talk','travel',...Object.keys(TABS)].includes(stripEnglish(pathname).split('/').filter(Boolean)[0]);
  if (stripEnglish(pathname) !== '/' && !knownSection) return pathname + search + hash;
  return pathWithParams(parse(pathname, search)) + hash;
}

const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
export function renderDocument(template, page, lang = 'zh') {
  const {title,description} = page[lang];
  const url = SITE_ORIGIN + localPath(page.canonical || page.path, lang);
  if (lang === 'en') template = template.replace('<html lang="zh-CN">', '<html lang="en-NZ">').replace('content="zh_CN"', 'content="en_NZ"')
    .replace(/(<meta (?:name="twitter:image:alt"|property="og:image:alt") content=")[^"]*(")/g, (_all,start,end) => start + 'Hamilton Local, an everyday guide to life by the Waikato River' + end);
  const links = alternates(page).map(([code, path]) => '<link rel="alternate" hreflang="' + code + '" href="' + SITE_ORIGIN + path + '">').join('');
  const image = page.ogImage ? SITE_ORIGIN + page.ogImage : '';
  const baseTag = page.noindex ? '<base href="/"><meta name="robots" content="noindex">' : '<base href="/">';
  return template.replace(/\r\n/g, '\n').replace('<head>', '<head>' + baseTag)
    .replace(/<title>.*?<\/title>/, () => '<title>' + esc(title) + '</title>')
    .replace(/(<meta (?:name="(?:description|twitter:description)"|property="og:description") content=")[^"]*(")/g, (_all,start,end) => start + esc(description) + end)
    .replace(/(<meta (?:name="twitter:title"|property="og:title") content=")[^"]*(")/g, (_all,start,end) => start + esc(title) + end)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, (_all,start,end) => start + url + end)
    .replace('</head>', () => links + '</head>')
    .replace(/(<meta property="og:url" content=")[^"]*(")/, (_all,start,end) => start + url + end)
    .replace(/(<meta (?:name="twitter:image"|property="og:image") content=")[^"]*(")/g, (all,start,end) => image ? start + image + end : all)
    .replace(/(<meta (?:name="twitter:image:alt"|property="og:image:alt") content=")[^"]*(")/g, (all,start,end) => image ? start + esc(title) + end : all);
}

export function renderNotFound(template) {
  return renderDocument(template, { ...PAGES[0], noindex: true });
}

// lastmods: { [path]: 'YYYY-MM-DD' } from src/sitemap-lastmod.mjs (build only); pages without one get no <lastmod>.
// Standalone pages outside the SPA that search engines should find.
export const STANDALONE_PATHS = ['/play/waikato/', '/wallpapers/'];

export function renderSitemap(lastmods = {}) {
  const pages = [...PAGES.filter(page => !page.noindex), ...EN_PAGES.map(page => ({ path: localPath(page.path, 'en') })), ...STANDALONE_PATHS.map(path => ({ path }))];
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + pages.map(page => '  <url><loc>' + SITE_ORIGIN + page.path + '</loc>' + (lastmods[stripEnglish(page.path)] ? '<lastmod>' + lastmods[stripEnglish(page.path)] + '</lastmod>' : '') + '</url>').join('\n')
    + '\n</urlset>\n';
}

export function applyDocumentMeta(pathname, lang, search = '', hostname) {
  pathname = stripEnglish(pathname);
  let page = PAGES.find(page => page.path === pathname);
  const festiveOn = showFestive({ search, hostname });
  if (pathname === '/living/blackfriday/' && festiveOn) page = PAGES.find(page => page.path === '/living/festive/') || page;
  const shouldNoindex = !page || !!page.noindex;
  const existing = document.querySelector('meta[name="robots"][content="noindex"]');
  if (shouldNoindex) {
    if (!existing) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      meta.setAttribute('content', 'noindex');
      document.head.appendChild(meta);
    }
  } else {
    existing?.remove();
  }
  const copy = (page || PAGES[0])[lang === 'en' ? 'en' : 'zh'];
  document.title = copy.title;
  document.documentElement.lang = lang === 'en' ? 'en-NZ' : 'zh-CN';
  const set = (selector, attr, value) => document.querySelector(selector)?.setAttribute(attr, value);
  for (const selector of ['meta[name="description"]','meta[property="og:description"]','meta[name="twitter:description"]']) set(selector, 'content', copy.description);
  for (const selector of ['meta[property="og:title"]','meta[name="twitter:title"]']) set(selector, 'content', copy.title);
  const canonicalPath = (festiveOn && (pathname === '/living/blackfriday/' || pathname === '/living/festive/'))
    ? '/living/festive/'
    : localPath(page?.path || pathname, lang);
  set('link[rel="canonical"]', 'href', SITE_ORIGIN + canonicalPath);
  set('meta[property="og:url"]', 'content', SITE_ORIGIN + canonicalPath);
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => link.remove());
  for (const [code, path] of page ? alternates(page) : []) {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = code;
    link.href = SITE_ORIGIN + path;
    document.head.appendChild(link);
  }
}
