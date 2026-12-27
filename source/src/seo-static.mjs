// Build-only: put the readable text of key pages straight into their static HTML
// (inside #root, replaced as soon as the app starts) and add Article / Breadcrumb
// structured data, so search engines see the content without running the app.
// Frank 2026-12-12: grow traffic from Google search.
import fs from 'node:fs';
import path from 'node:path';
import { eventLinkLabel } from './event-links.mjs';
import { liveArticles, releasedLinks, talkHref } from './river-talk.mjs';
import { SITE_ORIGIN } from './site-routes.mjs';
import { localPath } from './site-lang.mjs';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

// Small Markdown subset used by the long reads: headings, paragraphs, lists, tables, bold, links.
function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => '<a href="' + url.replace(/"/g, '&quot;') + '">' + label + '</a>');
}
export function markdownToHtml(md) {
  const lines = String(md).replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) { const n = Math.min(h[1].length + 1, 4); out.push(`<h${n}>${inline(h[2])}</h${n}>`); i++; continue; }
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      const body = rows.filter(r => !/^\s*\|?\s*:?-{2,}/.test(r)).map(cells);
      const [head, ...rest] = body;
      out.push('<table><thead><tr>' + head.map(c => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>'
        + rest.map(r => '<tr>' + r.map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*([-*]|\d+\.)\s+/, ''));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>` + items.map(it => '<li>' + inline(it) + '</li>').join('') + `</${tag}>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      out.push('<blockquote><p>' + inline(quote.join(' ')) + '</p></blockquote>');
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\s*\||\s*([-*]|\d+\.)\s|>)/.test(lines[i])) para.push(lines[i++].trim());
    out.push('<p>' + inline(para.join(' ')) + '</p>');
  }
  return out.join('\n');
}

export const list = items => items?.length ? '<ul>' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
const sources = items => items?.length ? '<h2>来源</h2><ul>' + items.map(s => '<li><a href="' + esc(s.url) + '">' + esc(s.label) + '</a></li>').join('') + '</ul>' : '';
const nav = '<nav><a href="/">Hamilton Local 首页</a> · <a href="/talk/">屯里二三事</a> · <a href="/living/dining/">屯里食堂</a> · <a href="/living/places/">日常好去处</a> · <a href="/whatson/picks/">本周活动</a> · <a href="/tools/">实用工具</a></nav>';
const STATIC_STYLE = '<style>.hl-static{max-width:760px;margin:0 auto;padding:24px 16px;line-height:1.7}.hl-static nav{font-size:14px;margin-bottom:16px}.hl-static h1{font-size:26px;font-weight:700;margin:8px 0}.hl-static h2,.hl-static h3{font-size:19px;font-weight:700;margin:20px 0 6px}.hl-static p,.hl-static ul,.hl-static ol{margin:8px 0}.hl-static ul,.hl-static ol{padding-left:22px;list-style:disc}.hl-static table{border-collapse:collapse;margin:12px 0}.hl-static th,.hl-static td{border:1px solid #8884;padding:4px 8px;text-align:left}'
  // Visitors with JavaScript get a plain background instead of a flash of this text while app.js loads.
  // It appears after 6 seconds if the app still has not started; without JavaScript it shows at once.
  + '.hl-js .hl-static{animation:hl-static-in 0s linear 6s both!important}@keyframes hl-static-in{from{visibility:hidden}to{visibility:visible}}</style>'
  + "<script>document.documentElement.classList.add('hl-js')</script>";
const wrap = (inner, links = nav) => '<div class="hl-static">' + links + '<main>' + inner + '</main></div>';

function articleBody(article, longReads) {
  const head = `<article><h1>${esc(article.titleZh)}</h1><p><time datetime="${esc(article.published)}">${esc(article.published)}</time>${article.updated ? `，更新于 <time datetime="${esc(article.updated)}">${esc(article.updated)}</time>` : ''}</p>`;
  if (longReads[article.id]) {
    const md = longReads[article.id].replace(/^#\s+.*\n/, '');
    return head + `<p>${esc(article.answerZh)}</p>` + markdownToHtml(md) + sources(article.sources) + '</article>';
  }
  return head
    + `<p>${esc(article.answerZh)}</p>`
    + (article.whoZh ? `<h2>适合谁看</h2><p>${esc(article.whoZh)}</p>` : '')
    + (article.noteZh ? `<p>${esc(article.noteZh)}</p>` : '')
    + (article.factsZh ? `<h2>${esc(article.factsTitleZh || '要点')}</h2>` + list(article.factsZh) : '')
    + (article.actionsZh ? `<h2>${esc(article.actionsTitleZh || '你可以做什么')}</h2>` + list(article.actionsZh) : '')
    + sources(article.sources) + '</article>';
}

function talkIndex(articles) {
  return '<h1>屯里二三事：汉密尔顿学校、幼儿园、市政和生活攻略</h1><ul>'
    + articles.map(a => `<li><a href="${talkHref(a.id)}">${esc(a.titleZh)}</a>：${esc(a.answerZh)}</li>`).join('') + '</ul>';
}

function diningBody(food) {
  return `<h1>屯里食堂：汉密尔顿餐厅推荐（${food.places.length} 家）</h1><ul>`
    + food.places.map(p => `<li><strong>${esc(p.nameZh ? p.nameZh + ' ' + p.name : p.name)}</strong>（${esc(p.cuisineZh)}，${esc(p.suburb)}）${esc(p.address)}`
      + (p.occasions?.length ? '：' + esc(p.occasions.map(o => o.whyZh).filter(Boolean).join(' ')) : '') + '</li>').join('') + '</ul>';
}

// Same filter as DAILY_PLACES in App.tsx (indoor kids' places live under 亲子遛娃).
export const dailyPlaces = places => places.filter(p => p.id !== 'magical-bridge' && (!p.indoor || (p.km != null && p.km > 10)));
function placesBody(all) {
  const places = dailyPlaces(all);
  return `<h1>汉密尔顿周边好去处</h1><ul>`
    + places.map(p => `<li><strong>${esc(p.zh ? p.zh + '（' + p.name + '）' : p.name)}</strong>，${esc(p.area)}：${esc(p.description || '')}${p.price ? ' 价格：' + esc(p.price) : ''}</li>`).join('') + '</ul>';
}

function checklistBody(items) {
  return `<h1>新西兰留学生落地清单：到汉密尔顿先办这 ${items.length} 件事</h1><ol>`
    + items.map(it => `<li><h2>${esc(it.zh)}</h2><p>${esc(it.noteZh || '')}</p>${list(it.stepsZh)}${it.pitfallZh ? '<p>注意：' + esc(it.pitfallZh) + '</p>' : ''}</li>`).join('') + '</ol>';
}

function upickBody(farms) {
  return '<h1>汉密尔顿周边水果采摘农场</h1><ul>'
    + farms.map(f => `<li><strong>${esc(f.zh || f.name)}</strong>（${esc(f.fruitZh)}，${esc(f.area)}）${esc(f.seasonZh || '')}。${esc(f.introZh || '')}</li>`).join('') + '</ul>';
}

function dogsBody(d) {
  const times = { all: '全天可松绳', timed: '平日 16:00–22:00、周末 8:00–17:00 须牵绳，其余时间可松绳', mixed: '部分区域限时' };
  return '<h1>汉密尔顿遛狗好去处</h1><p>市政规定核对日期：' + esc(d.checkedAt) + '</p><ul>'
    + d.picks.map(p => `<li><strong>${esc(p.zh)}（${esc(p.name)}）</strong>，${esc(p.area)}，${esc(p.labelZh)}：${esc(p.introZh)}${esc(p.noteZh)}</li>`).join('')
    + `</ul><h2>市内免牵引绳区域（${d.parks.length} 处）</h2><ul>`
    + d.parks.map(p => `<li>${esc(p.name)}（${esc(p.area)}）：${esc(times[p.rule])}${p.noteZh ? '。' + esc(p.noteZh) : ''}</li>`).join('')
    + '</ul><h2>这些地方别带狗</h2><ul>' + d.noGo.map(n => `<li>${esc(n.zh)}</li>`).join('') + '</ul>';
}

function streetArtBody(d) {
  const shown = d.murals.some(m => m.verified) ? d.murals.filter(m => m.verified) : d.murals;
  return '<h1>汉密尔顿壁画打卡</h1><p>作者和位置已按 Boon Arts 官网壁画清单核对（' + esc(d.checkedAt) + '）。</p><ul>'
    + shown.map(m => `<li><strong>${esc(m.title_zh)}</strong>，作者 ${esc(m.artist)}${m.year ? '（' + m.year + '）' : ''}，${esc(m.address)}${m.description_zh ? '：' + esc(m.description_zh) : ''}</li>`).join('') + '</ul>';
}

function staysBody(stays) {
  return '<h1>汉密尔顿亲友住宿</h1><ul>'
    + stays.map(s => `<li><strong>${esc(s.zh || s.name)}</strong>（${esc(s.type || '')}，${esc(s.area || '')}）：${esc(s.introZh || '')}</li>`).join('') + '</ul>';
}

// Frank 2026-12-13 (SEO round 1): home, grocers, what's on and the lookup intro also get static text.
const dateRange = dates => { const d = [...(dates || [])].sort(); return !d.length ? '' : d.length === 1 ? d[0] : d[0] + ' 至 ' + d[d.length - 1]; };
const firstDay = e => [...(e.dates || [])].sort()[0] || '9999';
export const eventsSorted = data => [...data.events_this_week].sort((a, b) => (firstDay(a) + a.id).localeCompare(firstDay(b) + b.id));
export const allMarkets = data => [...(data.markets.already_on_site || []), ...(data.markets.hamilton_new || []), ...(data.markets.waikato_other || [])];
const eventLink = e => /^https?:/.test(e.source_url || '') ? '（<a href="' + esc(e.source_url) + '">' + eventLinkLabel(e).zh + '</a>）' : '';
const eventLine = e => '<li><strong>' + esc(e.title_zh) + '</strong>：' + esc(dateRange(e.dates)) + (e.time ? ' ' + esc(e.time) : '') + '，' + esc([e.venue, e.town].filter(Boolean).join('，')) + (e.price_zh ? '，' + esc(e.price_zh) : '') + eventLink(e) + '</li>';

function homeBody(events, articles) {
  const links = [['/whatson/', '本周活动和周末集市'], ['/living/grocers/', '亚超与杂货店'], ['/living/dining/', '屯里食堂：餐厅推荐'], ['/living/upick/', '季节采摘：蓝莓、草莓'], ['/tools/lookup/', '地址一键查：学区、急诊、家庭医生'], ['/kids/', '亲子遛娃'], ['/tools/', '实用工具'], ['/talk/', '屯里二三事：学校、市政和生活攻略']];
  return '<h1>汉密尔顿（新西兰）华人本地生活指南</h1>'
    + '<p>Hamilton Local 是新西兰怀卡托地区汉密尔顿（Hamilton, Waikato, NZ）的中文本地生活指南：本周活动、吃饭买菜、学区和学校、遛娃去处和实用工具，独立整理并附官方来源。</p>'
    + '<h2>常用板块</h2><ul>' + links.map(([h, l]) => '<li><a href="' + h + '">' + esc(l) + '</a></li>').join('') + '</ul>'
    + '<h2>本周活动（' + esc(events.week_label_zh) + '）</h2><ul>' + eventsSorted(events).slice(0, 10).map(eventLine).join('') + '</ul><p><a href="/whatson/">查看本周全部活动</a></p>'
    + '<h2>最新文章</h2><ul>' + [...articles].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 6).map(a => '<li><a href="' + talkHref(a.id) + '">' + esc(a.titleZh) + '</a></li>').join('') + '</ul>';
}

function whatsonBody(events) {
  const list = eventsSorted(events), markets = allMarkets(events);
  return '<h1>汉密尔顿本周活动（' + esc(events.week_label_zh) + '）</h1>'
    + '<p>新西兰汉密尔顿（怀卡托）本周和周末的活动，附时间、地点和价格；时间和票价以主办方为准。</p>'
    + '<h2>活动（' + list.length + ' 项）</h2><ul>' + list.map(eventLine).join('') + '</ul>'
    + '<h2>周末集市（' + markets.length + ' 个）</h2><ul>' + markets.map(m => '<li><strong>' + esc(m.title_zh) + '</strong>：' + esc([m.day, m.hours].filter(Boolean).join(' ')) + '，' + esc([m.venue, m.town].filter(Boolean).join('，')) + eventLink(m) + '</li>').join('') + '</ul>';
}

function grocersBody(stores, checked) {
  return '<h1>汉密尔顿亚超和杂货店（' + stores.length + ' 家）</h1>'
    + '<p>新西兰汉密尔顿（怀卡托）的亚洲超市和中国杂货店；营业时间可能变化，出发前请先确认。' + (checked ? '核对于 ' + esc(checked) + '。' : '') + '</p><ul>'
    + stores.map(s => '<li><strong>' + esc([s.zhName, s.name].filter(Boolean).join(' ')) + '</strong>（' + esc(s.suburb || '') + '）' + esc(s.address || '') + (s.hours && s.hours.zh ? '；' + esc(s.hours.zh) : '') + (s.phone ? '；电话 ' + esc(s.phone) : '') + (s.verificationStatus === 'verified' ? '' : '（品牌待核实）')
      + '。适合买：' + esc(s.goodFor.zh) + '。离怀卡托大学 ' + s.uni.km + ' 公里，开车约 ' + s.uni.min + ' 分钟。</li>').join('') + '</ul>'
    + '<p>找房子可以看<a href="' + talkHref('hamilton-rent-by-suburb') + '">汉密尔顿各区租金</a>，或<a href="/tools/lookup/">输入地址查学区</a>。</p>';
}

function lookupBody(lookupVersion) {
  return '<h1>汉密尔顿地址一键查：学区、急诊、家庭医生、附近活动</h1>'
    + '<p>输入 Hamilton 的地址（英文，例如 12 Grey Street），一次看到：在哪些学校的学区内、最近的急诊、附近的家庭医生、这周附近的活动和游乐场。</p>'
    + '<h2>能查到什么</h2><ul>'
    + '<li>学区：只列出有学区的学校；没有学区的学校，谁都可以报名。教会学校和特殊学校还有别的入学条件。边界数据比较粗，住在边界附近请以学校官方为准。</li>'
    + '<li>急诊：最近的急症诊所，距离是直线距离；危及生命请拨 111。</li>'
    + '<li>家庭医生（GP）：打开 Healthpoint，按离这个地址的远近排好；是否收新病人以诊所为准。</li>'
    + '<li>附近活动和游乐场：来自网站本周活动表和收录的游乐场。</li></ul>'
    + (lookupVersion ? '<h2>数据来源</h2><p>' + esc(lookupVersion) + '</p>' : '')
    + '<p>租房前也可以看<a href="' + talkHref('hamilton-rent-by-suburb') + '">汉密尔顿各区租金</a>和<a href="/living/grocers/">亚超在哪、离怀大多远</a>。</p>'
    + '<p>查询需要开启 JavaScript。</p>';
}

const BREADCRUMB_NAMES = { talk: '屯里二三事', living: '本地生活', whatson: '周末活动', kids: '亲子遛娃', tools: '实用工具', services: '便民黄页', travel: '出行攻略' };
function breadcrumb(page, lang, names) {
  const parts = page.path.split('/').filter(Boolean);
  if (!parts.length) return null;
  const at = path => SITE_ORIGIN + localPath(path, lang);
  const items = [{ name: 'Hamilton Local', url: at('/') }];
  if (names[parts[0]] && parts.length > 1) items.push({ name: names[parts[0]], url: at('/' + parts[0] + '/') });
  items.push({ name: page[lang].title.replace(/ · Hamilton Local$/, ''), url: at(page.path) });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.name, item: it.url })) };
}

/** Put the body text and structured data into one page's HTML. Shared with seo-static-en.mjs. */
export function withStatic(html, { page, lang = 'zh', article, body, nav: links = nav, breadcrumbNames = BREADCRUMB_NAMES }) {
  const text = lang === 'en' ? 'En' : 'Zh';
  const ld = [breadcrumb(page, lang, breadcrumbNames)];
  if (article) ld.push({
    '@context': 'https://schema.org', '@type': 'Article', headline: article['title' + text], description: article['answer' + text],
    inLanguage: lang === 'en' ? 'en-NZ' : 'zh-Hans', datePublished: article.published, dateModified: article.updated || article.checked || article.published,
    ...(article.cover ? { image: SITE_ORIGIN + article.cover } : {}),
    mainEntityOfPage: SITE_ORIGIN + localPath(page.path, lang),
    author: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/' },
    publisher: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/', logo: { '@type': 'ImageObject', url: SITE_ORIGIN + '/icon-512.png' } },
  });
  const scripts = ld.filter(Boolean).map(obj => '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>').join('\n');
  let out = scripts ? html.replace('</head>', () => scripts + '\n</head>') : html;
  if (body) out = out.replace('</head>', () => STATIC_STYLE + '</head>').replace('<div id="root"></div>', () => '<div id="root">' + wrap(body, links) + '</div>');
  return out;
}

export function createSeoStatic(srcDir, extra = {}) {
  const talk = readJson(path.join(srcDir, 'data', 'river-talk.json'));
  const longReads = readJson(path.join(srcDir, 'data', 'talk-long.json'));
  const articles = liveArticles(talk);
  const byPath = new Map(articles.map(a => [talkHref(a.id), a]));
  const bodies = {
    '/talk/': () => talkIndex([...articles].sort((a, b) => b.published.localeCompare(a.published))),
    '/living/dining/': () => diningBody(readJson(path.join(srcDir, 'data', 'food-guide.json'))),
    '/living/places/': () => placesBody(readJson(path.join(srcDir, 'places.json'))),
    '/living/dogs/': () => dogsBody(readJson(path.join(srcDir, 'dog-walks.json'))),
    '/living/street-art/': () => streetArtBody(readJson(path.join(srcDir, 'street-art.json'))),
    '/living/upick/': () => upickBody(readJson(path.join(srcDir, 'upick-v25.json'))),
    '/living/stays/': () => staysBody(readJson(path.join(srcDir, 'stays-v25.json'))),
    '/tools/checklist/': () => checklistBody(readJson(path.join(srcDir, 'data', 'student-arrival.json'))),
    '/': () => homeBody(readJson(path.join(srcDir, 'events-and-markets.json')), articles),
    '/whatson/': () => whatsonBody(readJson(path.join(srcDir, 'events-and-markets.json'))),
    ...(extra.supermarkets ? { '/living/grocers/': () => grocersBody(extra.supermarkets, extra.grocersChecked) } : {}),
    '/tools/lookup/': () => lookupBody(extra.lookupVersion),
  };
  return function apply(html, page) {
    if (page.noindex) return html;
    const article = byPath.get(page.path);
    const body = article ? articleBody(article, { [article.id]: longReads[article.id] && releasedLinks(longReads[article.id], talk) }) : bodies[page.path]?.();
    return withStatic(html, { page, article, body });
  };
}
