// Build-only: put the readable text of key pages straight into their static HTML
// (inside #root, replaced as soon as the app starts) and add Article / Breadcrumb / FAQ
// structured data, so search engines see the content without running the app.
// Frank 2026-12-12: grow traffic from Google search.
// Frank 2026-12-27 (SEO round 2): independent /en/... static pages, urgent/bins/pets prerendering,
// strictly factual Chinese FAQs + FAQPage JSON-LD, and internal links between /talk/ guides and tools.
import fs from 'node:fs';
import path from 'node:path';
import { eventLinkLabel } from './event-links.mjs';
import { liveArticles, releasedLinks, talkHref } from './river-talk.mjs';
import { SITE_ORIGIN } from './site-routes.mjs';
import { TALK_TOOL_LINKS } from './talk-related.mjs';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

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

const list = items => items?.length ? '<ul>' + items.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
const sources = items => items?.length ? '<h2>来源</h2><ul>' + items.map(s => '<li><a href="' + esc(s.url) + '">' + esc(s.label) + '</a></li>').join('') + '</ul>' : '';
const navZh = '<nav><a href="/">Hamilton Local 首页</a> · <a href="/talk/">屯里二三事</a> · <a href="/living/dining/">屯里食堂</a> · <a href="/living/places/">日常好去处</a> · <a href="/whatson/picks/">本周活动</a> · <a href="/tools/">实用工具</a></nav>';
const navEn = '<nav><a href="/">Hamilton Local Home</a> · <a href="/en/whatson/">What&#39;s On</a> · <a href="/en/living/grocers/">Asian Supermarkets</a> · <a href="/en/living/dining/">Restaurants</a> · <a href="/en/living/upick/">U-Pick Farms</a> · <a href="/en/tools/urgent/">Urgent Care</a></nav>';
const STATIC_STYLE = '<style>.hl-static{max-width:760px;margin:0 auto;padding:24px 16px;line-height:1.7}.hl-static nav{font-size:14px;margin-bottom:16px}.hl-static h1{font-size:26px;font-weight:700;margin:8px 0}.hl-static h2,.hl-static h3{font-size:19px;font-weight:700;margin:20px 0 6px}.hl-static p,.hl-static ul,.hl-static ol{margin:8px 0}.hl-static ul,.hl-static ol{padding-left:22px;list-style:disc}.hl-static table{border-collapse:collapse;margin:12px 0}.hl-static th,.hl-static td{border:1px solid #8884;padding:4px 8px;text-align:left}'
  // Visitors with JavaScript get a plain background instead of a flash of this text while app.js loads.
  // It appears after 6 seconds if the app still has not started; without JavaScript it shows at once.
  + '.hl-js .hl-static{animation:hl-static-in 0s linear 6s both!important}@keyframes hl-static-in{from{visibility:hidden}to{visibility:visible}}</style>'
  + "<script>document.documentElement.classList.add('hl-js')</script>";
const wrap = (inner, isEn = false) => '<div class="hl-static">' + (isEn ? navEn : navZh) + '<main>' + inner + '</main></div>';

function faqHtml(faqs, heading = '常见问答') {
  if (!faqs?.length) return '';
  return `<h2>${esc(heading)}</h2><dl>` + faqs.map(f => `<dt><strong>${esc(f.q)}</strong></dt><dd>${esc(f.a)}</dd>`).join('') + '</dl>';
}
function faqJsonLd(faqs) {
  if (!faqs?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function relatedToolsHtml(articleId) {
  const links = TALK_TOOL_LINKS[articleId];
  if (!links?.length) return '';
  return '<h2>相关实用工具</h2><ul>' + links.map(l => `<li><a href="${esc(l.href)}">${esc(l.zh)}</a></li>`).join('') + '</ul>';
}

function articleBody(article, longReads) {
  const head = `<article><h1>${esc(article.titleZh)}</h1><p><time datetime="${esc(article.published)}">${esc(article.published)}</time>${article.updated ? `，更新于 <time datetime="${esc(article.updated)}">${esc(article.updated)}</time>` : ''}</p>`;
  const related = relatedToolsHtml(article.id);
  if (longReads[article.id]) {
    const md = longReads[article.id].replace(/^#\s+.*\n/, '');
    return head + `<p>${esc(article.answerZh)}</p>` + markdownToHtml(md) + related + sources(article.sources) + '</article>';
  }
  return head
    + `<p>${esc(article.answerZh)}</p>`
    + (article.whoZh ? `<h2>适合谁看</h2><p>${esc(article.whoZh)}</p>` : '')
    + (article.noteZh ? `<p>${esc(article.noteZh)}</p>` : '')
    + (article.factsZh ? `<h2>${esc(article.factsTitleZh || '要点')}</h2>` + list(article.factsZh) : '')
    + (article.actionsZh ? `<h2>${esc(article.actionsTitleZh || '你可以做什么')}</h2>` + list(article.actionsZh) : '')
    + related + sources(article.sources) + '</article>';
}

function talkIndex(articles) {
  return '<h1>屯里二三事：汉密尔顿学校、幼儿园、市政和生活攻略</h1><ul>'
    + articles.map(a => `<li><a href="${talkHref(a.id)}">${esc(a.titleZh)}</a>：${esc(a.answerZh)}</li>`).join('') + '</ul>';
}

function diningBody(food) {
  return `<h1>屯里食堂：汉密尔顿餐厅推荐（${food.places.length} 家）</h1><ul>`
    + food.places.map(p => `<li><strong>${esc(p.nameZh ? p.nameZh + ' ' + p.name : p.name)}</strong>（${esc(p.cuisineZh)}，${esc(p.suburb)}）${esc(p.address)}`
      + (p.occasions?.length ? '：' + esc(p.occasions.map(o => o.whyZh).filter(Boolean).join(' ')) : '') + '</li>').join('') + '</ul>'
    + '<p><a href="/en/living/dining/">English version: Where to eat in Hamilton NZ</a></p>';
}

function diningBodyEn(food) {
  return `<h1>Where to Eat in Hamilton, NZ: Restaurants by Occasion (${food.places.length} places)</h1>`
    + '<p>Tron Eats: restaurants in Hamilton, New Zealand picked by occasion, from Chinese and hotpot to Japanese, Korean, Southeast Asian, cafes and steak, with verified addresses and hours.</p><ul>'
    + food.places.map(p => {
      const why = p.occasions?.map(o => o.whyEn).filter(Boolean).join(' ');
      const hrs = p.hours?.length ? ' Hours: ' + p.hours.map(h => h.text).join('; ') + '.' : '';
      return `<li><strong>${esc(p.name)}</strong> (${esc(p.cuisineEn || '')}, ${esc(p.suburb || '')}) — ${esc(p.address || '')}.${hrs}${why ? ' ' + esc(why) : ''}</li>`;
    }).join('') + '</ul>'
    + '<p>Looking for Asian groceries? See <a href="/en/living/grocers/">Asian supermarkets in Hamilton NZ</a>, or switch to the <a href="/living/dining/">Chinese version</a>.</p>';
}

// Same filter as DAILY_PLACES in App.tsx (indoor kids' places live under 亲子遛娃).
const dailyPlaces = places => places.filter(p => p.id !== 'magical-bridge' && (!p.indoor || (p.km != null && p.km > 10)));
function placesBody(all) {
  const places = dailyPlaces(all);
  return `<h1>汉密尔顿周边好去处</h1><ul>`
    + places.map(p => `<li><strong>${esc(p.zh ? p.zh + '（' + p.name + '）' : p.name)}</strong>，${esc(p.area)}：${esc(p.description || '')}${p.price ? ' 价格：' + esc(p.price) : ''}</li>`).join('') + '</ul>';
}

function checklistBody(items) {
  return `<h1>新西兰留学生落地清单：到汉密尔顿先办这 ${items.length} 件事</h1><ol>`
    + items.map(it => `<li><h2>${esc(it.zh)}</h2><p>${esc(it.noteZh || '')}</p>${list(it.stepsZh)}${it.pitfallZh ? '<p>注意：' + esc(it.pitfallZh) + '</p>' : ''}</li>`).join('') + '</ol>';
}

function upickFaqs() {
  return [
    {
      q: '新西兰汉密尔顿（也常写作哈密尔顿）及怀卡托周边哪里可以自己摘蓝莓？',
      a: '本页收录的蓝莓采摘农场包括 Ōhaupō 的 Blueberry Country 蓝莓园、Cambridge 的 Monavale 有机蓝莓园、Newstead 的 Ryburn 蓝莓园、薰衣草后院花园（Lavender Backyard Garden）以及按供应开放的 Whatawhata 浆果农场。',
    },
    {
      q: '2026/27 采摘季汉密尔顿周边蓝莓园什么时候开、几点营业？',
      a: 'Blueberry Country 2026/27 季 12 月 11 日起每天 10:00–17:00 开放至 2 月初怀唐伊日周末；Monavale 有机蓝莓园 12 月 2 日起周二至周六 10:00–15:30（最晚 15:00 入园），周日和周一休息；Ryburn 蓝莓园 12 月 5 日至 1 月 10 日开放（圣诞节休息）。具体开放受天气和果量影响，出发前请查看农场官网。',
    },
    {
      q: '汉密尔顿附近哪里可以摘草莓或鲜花？',
      a: '草莓采摘有 Newstead 的 Ruakura 草莓采摘（10 月下旬起）、Cambridge 的 St. Kilda 草莓农场（10 月起），以及 Whatawhata 和 Tauwhare 浆果农场；Matangi 的 Tomtit 鲜花农场 12 月至 4 月可采时令鲜花。',
    },
  ];
}

function upickBody(farms) {
  const faqs = upickFaqs();
  return {
    html: '<h1>汉密尔顿周边水果采摘农场（蓝莓、草莓、鲜花）</h1>'
      + '<p>新西兰汉密尔顿（怀卡托）附近可以自己采摘的农场清单，包含蓝莓、草莓、黑莓、覆盆子和时令鲜花；采摘季与营业时间受天气和果量影响，出发前请以农场官网为准。</p><ul>'
      + farms.map(f => `<li><strong>${esc(f.zh || f.name)}</strong>（${esc(f.fruitZh)}，${esc(f.area)}）${f.address ? esc(f.address) + '；' : ''}${esc(f.seasonZh || '')}。${esc(f.introZh || '')}${f.url ? ' <a href="' + esc(f.url) + '">农场官网</a>' : ''}</li>`).join('') + '</ul>'
      + faqHtml(faqs)
      + '<p>周末出行还可以看<a href="/whatson/">汉密尔顿本周活动</a>或<a href="/en/living/upick/">English version: Pick your own berries near Hamilton NZ</a>。</p>',
    faqs,
  };
}

function upickBodyEn(farms) {
  return `<h1>Pick Your Own Blueberries &amp; Berries Near Hamilton, NZ (${farms.length} farms)</h1>`
    + '<p>U-pick farms around Hamilton and Waikato, New Zealand for blueberries, strawberries, blackberries, raspberries and seasonal flowers. Seasons and hours depend on weather and crop availability — check each farm&#39;s website before heading out.</p><ul>'
    + farms.map(f => `<li><strong>${esc(f.name)}</strong> (${esc(f.fruitEn || '')}, ${esc(f.area || '')})${f.address ? ' — ' + esc(f.address) : ''}. ${esc(f.seasonEn || '')}. ${esc(f.introEn || '')}${f.url ? ' <a href="' + esc(f.url) + '">Farm website</a>' : ''}</li>`).join('') + '</ul>'
    + '<p>See also <a href="/en/whatson/">What&#39;s on in Hamilton NZ this weekend</a>, or switch to the <a href="/living/upick/">Chinese version</a>.</p>';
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
  return '<h1>汉密尔顿壁画打卡</h1><p>位置和作者来自 Street Art Cities 与新闻报道，待和 Boon 官方地图核对（' + esc(d.checkedAt) + '）。</p><ul>'
    + d.murals.map(m => `<li><strong>${esc(m.title_zh)}</strong>，作者 ${esc(m.artist)}${m.year ? '（' + m.year + '）' : ''}，${esc(m.address)}${m.description_zh ? '：' + esc(m.description_zh) : ''}</li>`).join('') + '</ul>';
}

function staysBody(stays) {
  return '<h1>汉密尔顿亲友住宿</h1><ul>'
    + stays.map(s => `<li><strong>${esc(s.zh || s.name)}</strong>（${esc(s.type || '')}，${esc(s.area || '')}）：${esc(s.introZh || '')}</li>`).join('') + '</ul>';
}

// Frank 2026-12-13 (SEO round 1): home, grocers, what's on and the lookup intro also get static text.
const dateRange = dates => { const d = [...(dates || [])].sort(); return !d.length ? '' : d.length === 1 ? d[0] : d[0] + ' 至 ' + d[d.length - 1]; };
const dateRangeEn = dates => { const d = [...(dates || [])].sort(); return !d.length ? '' : d.length === 1 ? d[0] : d[0] + ' to ' + d[d.length - 1]; };
const firstDay = e => [...(e.dates || [])].sort()[0] || '9999';
const eventsSorted = data => [...data.events_this_week].sort((a, b) => (firstDay(a) + a.id).localeCompare(firstDay(b) + b.id));
const allMarkets = data => [...(data.markets.already_on_site || []), ...(data.markets.hamilton_new || []), ...(data.markets.waikato_other || [])];
const eventLink = e => /^https?:/.test(e.source_url || '') ? '（<a href="' + esc(e.source_url) + '">' + eventLinkLabel(e).zh + '</a>）' : '';
const eventLinkEn = e => /^https?:/.test(e.source_url || '') ? ' (<a href="' + esc(e.source_url) + '">' + eventLinkLabel(e).en + '</a>)' : '';
const eventLine = e => '<li><strong>' + esc(e.title_zh) + '</strong>：' + esc(dateRange(e.dates)) + (e.time ? ' ' + esc(e.time) : '') + '，' + esc([e.venue, e.town].filter(Boolean).join('，')) + (e.price_zh ? '，' + esc(e.price_zh) : '') + eventLink(e) + '</li>';
const eventLineEn = e => '<li><strong>' + esc(e.title_en || e.title_zh) + '</strong>: ' + esc(dateRangeEn(e.dates)) + (e.time ? ' ' + esc(e.time) : '') + ', ' + esc([e.venue, e.town].filter(Boolean).join(', ')) + (e.price_en ? ', ' + esc(e.price_en) : '') + eventLinkEn(e) + '</li>';

function homeBody(events, articles) {
  const links = [['/whatson/', '本周活动和周末集市'], ['/living/grocers/', '亚超与杂货店'], ['/living/dining/', '屯里食堂：餐厅推荐'], ['/living/upick/', '季节采摘：蓝莓、草莓'], ['/tools/lookup/', '地址一键查：学区、急诊、家庭医生'], ['/tools/urgent/', '急诊与夜间诊所'], ['/tools/bins/', '垃圾桶收运日历'], ['/kids/', '亲子遛娃'], ['/services/pets/', '宠物服务'], ['/talk/', '屯里二三事：学校、市政和生活攻略']];
  return '<h1>汉密尔顿（新西兰）华人本地生活指南</h1>'
    + '<p>Hamilton Local 是新西兰怀卡托地区汉密尔顿（Hamilton, Waikato, NZ）的中文本地生活指南：本周活动、吃饭买菜、学区和学校、遛娃去处和实用工具，独立整理并附官方来源。</p>'
    + '<h2>常用板块</h2><ul>' + links.map(([h, l]) => '<li><a href="' + h + '">' + esc(l) + '</a></li>').join('') + '</ul>'
    + '<h2>本周活动（' + esc(events.week_label_zh) + '）</h2><ul>' + eventsSorted(events).slice(0, 10).map(eventLine).join('') + '</ul><p><a href="/whatson/">查看本周全部活动</a></p>'
    + '<h2>最新文章</h2><ul>' + [...articles].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 6).map(a => '<li><a href="' + talkHref(a.id) + '">' + esc(a.titleZh) + '</a></li>').join('') + '</ul>';
}

function whatsonBody(events) {
  const items = eventsSorted(events), markets = allMarkets(events);
  return '<h1>汉密尔顿本周活动（' + esc(events.week_label_zh) + '）</h1>'
    + '<p>新西兰汉密尔顿（怀卡托）本周和周末的活动，附时间、地点和价格；时间和票价以主办方为准。</p>'
    + '<h2>活动（' + items.length + ' 项）</h2><ul>' + items.map(eventLine).join('') + '</ul>'
    + '<h2>周末集市（' + markets.length + ' 个）</h2><ul>' + markets.map(m => '<li><strong>' + esc(m.title_zh) + '</strong>：' + esc([m.day, m.hours].filter(Boolean).join(' ')) + '，' + esc([m.venue, m.town].filter(Boolean).join('，')) + eventLink(m) + '</li>').join('') + '</ul>'
    + '<p><a href="/en/whatson/">English version: What&#39;s on in Hamilton NZ this weekend</a></p>';
}

function whatsonBodyEn(events) {
  const items = eventsSorted(events), markets = allMarkets(events);
  return '<h1>What&#39;s On in Hamilton, NZ (' + esc(events.week_label_en || events.week_label_zh) + ')</h1>'
    + '<p>Events and weekend markets in Hamilton and Waikato, New Zealand this week, with dates, venues and prices. Confirm times and tickets with the organiser.</p>'
    + '<h2>Events (' + items.length + ')</h2><ul>' + items.map(eventLineEn).join('') + '</ul>'
    + '<h2>Weekend Markets (' + markets.length + ')</h2><ul>' + markets.map(m => '<li><strong>' + esc(m.title_en || m.title_zh) + '</strong>: ' + esc([m.day, m.hours].filter(Boolean).join(' ')) + ', ' + esc([m.venue, m.town].filter(Boolean).join(', ')) + (m.price_en ? ', ' + esc(m.price_en) : '') + eventLinkEn(m) + '</li>').join('') + '</ul>'
    + '<p>Looking for summer picking? See <a href="/en/living/upick/">U-pick farms near Hamilton NZ</a>, or switch to the <a href="/whatson/">Chinese version</a>.</p>';
}

function grocersFaqs(stores) {
  return [
    {
      q: '新西兰汉密尔顿（也常写作哈密尔顿）有哪些中国超市和亚洲超市？',
      a: `本页收录 ${stores.length} 家已核对的亚洲超市和杂货店，包括市中心和 The Base 的新宜超市（New Save）、物美超市（Wellmart）、Hamilton East 和 Rototuna 的绿盈超市（Green Patch / Borman Fresh）、华盛超市（Garden Fresh Rototuna）、Kim's Club 韩国超市以及 Frankton 的 Ing's Trading。`,
    },
    {
      q: '离怀卡托大学最近的亚超是哪家？',
      a: '离怀卡托大学最近的是 Hamilton East 680 Grey Street 的绿盈超市（Green Patch），约 3.2 公里、开车约 7 分钟；其次是 Enderley 的 Kim\x27s Club 韩国超市（约 4.3 公里、8 分钟）和市中心 Tristram Street 的新宜超市（约 4.5 公里、9 分钟）。',
    },
    {
      q: '汉密尔顿哪些亚洲超市周日也开门？',
      a: '新宜超市（市中心每天 8:30–19:00，The Base 每天 9:00–19:00）、物美超市（每天 8:30–19:00）、绿盈超市两家店（每天 8:30–18:30）和华盛超市（每天 8:30–19:00）均每天营业；Kim\x27s Club 和 Ing\x27s Trading 周日休息。营业时间可能变化，出发前请先确认。',
    },
    {
      q: '想买现做油条、韩国食材或打包盒分别去哪家？',
      a: '物美超市（Wellmart）店里有肉铺，也有现做的油条和麻球；Kim\x27s Club 主打韩国年糕、鲭鱼、梅子糖浆和韩式酱料；Ing\x27s Trading 有亚洲食品、速溶咖啡和打包盒。',
    },
  ];
}

function grocersBody(stores, checked) {
  const faqs = grocersFaqs(stores);
  return {
    html: '<h1>汉密尔顿亚超和杂货店（' + stores.length + ' 家）</h1>'
      + '<p>新西兰汉密尔顿（怀卡托）的亚洲超市和中国杂货店；营业时间可能变化，出发前请先确认。' + (checked ? '核对于 ' + esc(checked) + '。' : '') + '</p><ul>'
      + stores.map(s => '<li><strong>' + esc([s.zhName, s.name].filter(Boolean).join(' ')) + '</strong>（' + esc(s.suburb || '') + '）' + esc(s.address || '') + (s.hours && s.hours.zh ? '；' + esc(s.hours.zh) : '') + (s.phone ? '；电话 ' + esc(s.phone) : '') + (s.verificationStatus === 'verified' ? '' : '（品牌待核实）')
        + '。适合买：' + esc(s.goodFor.zh) + '。离怀卡托大学 ' + s.uni.km + ' 公里，开车约 ' + s.uni.min + ' 分钟。</li>').join('') + '</ul>'
      + faqHtml(faqs)
      + '<p>找房子可以看<a href="' + talkHref('hamilton-rent-by-suburb') + '">汉密尔顿各区租金</a>，或<a href="/tools/lookup/">输入地址查学区</a>；英文版见 <a href="/en/living/grocers/">Asian supermarkets in Hamilton NZ</a>。</p>',
    faqs,
  };
}

function grocersBodyEn(stores, checked) {
  return '<h1>Asian Supermarkets &amp; Groceries in Hamilton, New Zealand (' + stores.length + ' stores)</h1>'
    + '<p>Asian supermarkets and Chinese grocery stores in Hamilton (Waikato), New Zealand, with opening hours, addresses, phone numbers and driving distance from the University of Waikato. Hours can change — check ahead.' + (checked ? ' Checked ' + esc(checked) + '.' : '') + '</p><ul>'
    + stores.map(s => '<li><strong>' + esc(s.name) + '</strong> (' + esc(s.suburb || '') + ') — ' + esc(s.address || '') + (s.hours && s.hours.en ? '; ' + esc(s.hours.en) : '') + (s.phone ? '; phone ' + esc(s.phone) : '')
      + '. Good for: ' + esc(s.goodFor.en) + '. ' + s.uni.km + ' km from the University of Waikato (~' + s.uni.min + ' min drive).</li>').join('') + '</ul>'
    + '<p>See also <a href="/en/living/dining/">where to eat in Hamilton NZ</a>, or switch to the <a href="/living/grocers/">Chinese version</a>.</p>';
}

function urgentFaqs() {
  return [
    {
      q: '新西兰汉密尔顿（也常写作哈密尔顿）晚上看急诊去哪家？',
      a: '24 小时开放的急诊诊所有两家：市中心的 Anglesea Clinic Urgent Care（Gate 1, 3 Thackeray Street，电话 07 858 0800）和北区的 Tui Medical Te Rapa（26 Bryant Road, Te Rapa，电话 07 849 4181）。',
    },
    {
      q: '白天和傍晚还有哪些急诊诊所？',
      a: 'Victoria Clinic（173 Anglesea Street，电话 07 834 0333）每天 8:00–20:00 开放（圣诞节除外）；Tui Medical Rototuna（Rototuna Shopping Centre，电话 0800 175 175）每天 8:00–20:00 开放，关门后请去 Tui Medical Te Rapa。',
    },
    {
      q: '去汉密尔顿急诊诊所需要预约吗、要收费吗？',
      a: 'Anglesea 和 Victoria Clinic 无需预约，按病情紧急程度分诊看诊；Anglesea 需现场付费，Tui Medical Te Rapa 收费按年龄、是否注册及社区服务卡而定（详见官网）。出发前建议先致电确认。',
    },
    {
      q: '不确定要不要去急诊，或遇到危及生命的紧急情况怎么办？',
      a: '危及生命的紧急情况请立即拨打 111；不确定是否需要就医，可以免费拨打 24 小时健康热线 Healthline（0800 611 116）咨询。',
    },
  ];
}

function urgentBody(clinics) {
  const faqs = urgentFaqs();
  return {
    html: '<h1>新西兰汉密尔顿急诊与夜间诊所（Urgent Care &amp; After Hours）</h1>'
      + '<p><strong>危及生命的紧急情况请立即拨打 111。</strong>不确定是否需要看急诊，可拨打免费 24 小时健康热线 <strong>Healthline：0800 611 116</strong>。</p>'
      + '<h2>汉密尔顿急诊诊所清单（' + clinics.length + ' 家）</h2><ul>'
      + clinics.map(c => '<li><strong>' + esc(c.zh) + '（' + esc(c.name) + '）</strong>：' + esc(c.hours.zh) + '；地址 ' + esc(c.address) + '；电话 ' + esc(c.phone) + '。' + esc(c.note.zh) + (c.sources?.[0] ? ' <a href="' + esc(c.sources[0]) + '">官方信息</a>' : '') + '</li>').join('') + '</ul>'
      + '<p>营业安排可能变化，出发前请致电确认。</p>'
      + faqHtml(faqs)
      + '<p>也可以用<a href="/tools/lookup/">地址一键查</a>查离你最近的急诊与家庭医生，或看<a href="' + talkHref('level-1-just-landed') + '">刚落地先办这 5 件事</a>；英文版见 <a href="/en/tools/urgent/">Hamilton urgent care &amp; after-hours clinics</a>。</p>',
    faqs,
  };
}

function urgentBodyEn(clinics) {
  return '<h1>Urgent Care &amp; After-Hours Clinics in Hamilton, New Zealand</h1>'
    + '<p><strong>In a life-threatening emergency, call 111 immediately.</strong> For free 24/7 health advice, call <strong>Healthline on 0800 611 116</strong>.</p>'
    + '<h2>Hamilton Urgent Care Clinics (' + clinics.length + ')</h2><ul>'
    + clinics.map(c => '<li><strong>' + esc(c.name) + '</strong>: ' + esc(c.hours.en) + '; ' + esc(c.address) + '; phone ' + esc(c.phone) + '. ' + esc(c.note.en) + (c.sources?.[0] ? ' <a href="' + esc(c.sources[0]) + '">Clinic info</a>' : '') + '</li>').join('') + '</ul>'
    + '<p>Clinic hours can change — call ahead before visiting. Use our <a href="/tools/lookup/">Hamilton address lookup</a> to find your nearest urgent care clinic, or switch to the <a href="/tools/urgent/">Chinese version</a>.</p>';
}

function binsFaqs() {
  return [
    {
      q: '新西兰汉密尔顿（也常写作哈密尔顿）红桶和黄桶怎么轮换？',
      a: '红盖垃圾桶和黄盖回收桶（连同玻璃箱）隔周轮换收运，绿色厨余桶每周都收。每条街具体周几收、哪一周是红桶周或黄桶周，可到 Hamilton City Council 官网输入地址查询。',
    },
    {
      q: '垃圾桶几点前要推到路边？',
      a: '收运前一天下午 5 点后可以推到路边，最晚在收运当天早上 7 点前放好。',
    },
    {
      q: '圣诞和元旦假期垃圾桶哪天收？',
      a: '按 Hamilton City Council 通知，平时周五收桶的住户：2026 年 12 月 25 日改到 12 月 26 日周六，2027 年 1 月 1 日改到 1 月 2 日周六，早上 7 点前放好；其他工作日不变。',
    },
    {
      q: '瓶盖、软塑料袋和碎玻璃能放黄桶或玻璃箱吗？',
      a: '不能。黄盖桶只收洗净不套袋的 1、2、5 号塑料、易拉罐、纸和纸板；瓶盖太小回收机器处理不了，可放红桶或免费送去 Lincoln Street 回收中心；软塑料袋、外卖咖啡杯和牛奶果汁纸盒不能放黄桶；碎玻璃包好放红桶，玻璃箱只收去盖冲净的玻璃瓶和玻璃罐。',
    },
  ];
}

function binsBody() {
  const faqs = binsFaqs();
  return {
    html: '<h1>新西兰汉密尔顿垃圾分类与收运日历（红桶、黄桶、假期改期）</h1>'
      + '<p>汉密尔顿市（Hamilton City）路边垃圾收运实行红桶周与黄桶周隔周轮换，绿色厨余桶每周都收。前一天下午 5 点后可推出，最晚当天早上 7 点前放好。规则核对于 2026 年 12 月 24 日，来源：<a href="https://hamilton.govt.nz/fight-the-landfill/kerbside-collection">Hamilton City Council</a>。</p>'
      + '<h2>红桶周与黄桶周</h2><ul>'
      + '<li><strong>红桶周</strong>：红盖桶 + 绿色厨余桶。</li>'
      + '<li><strong>黄桶周</strong>：黄盖桶 + 玻璃箱 + 绿色厨余桶。</li></ul>'
      + '<h2>圣诞和元旦假期改期</h2>'
      + '<p>平时周五收桶的住户：2026 年 12 月 25 日改到 12 月 26 日周六，2027 年 1 月 1 日改到 1 月 2 日周六，早上 7 点前放好；其他日子不变（<a href="https://hamilton.govt.nz/your-council/news/holiday-reminder-changes-to-hamiltons-kerbside-collections">市议会通知</a>）。</p>'
      + '<h2>什么东西放哪个桶</h2><ul>'
      + '<li><strong>黄盖桶（回收）</strong>：放 1、2、5 号塑料瓶和塑料盒、罐头和易拉罐、纸和纸板、去掉剩菜的披萨盒（洗干净，不套袋）。别放瓶盖、软塑料袋、外卖咖啡杯、牛奶和果汁纸盒、喷雾罐、锡纸、纸巾、可降解包装、衣服。</li>'
      + '<li><strong>玻璃箱</strong>：放任意颜色的玻璃瓶和玻璃罐（冲干净，去掉盖子）。碎玻璃包好放红桶；玻璃锅和烤盘能用的捐掉、不能用的放红桶；窗玻璃送 Lincoln Street 回收中心。</li>'
      + '<li><strong>绿色厨余桶</strong>：每周都收。放生熟蔬果、剩饭剩菜、面包、奶制品、肉骨头和鱼骨头、蛋壳、海鲜壳、咖啡渣。</li>'
      + '<li><strong>红盖桶（一般垃圾）</strong>：放 3、4、6、7 号塑料、尿布、用过的纸巾、瓶盖等其他桶不能收的垃圾。别放锂电池和电子烟、化学品、没凉透的炭灰、液体、医疗垃圾。</li></ul>'
      + '<h2>桶没收走、丢了或坏了</h2>'
      + '<p>收桶车可能傍晚才到，等到当天结束再报；可拨打 Hamilton City Council 电话 07 838 6699 或在市议会官网报修。</p>'
      + faqHtml(faqs)
      + '<p>搬家或租房还可以看<a href="' + talkHref('hamilton-rent-by-suburb') + '">汉密尔顿各区租金</a>和<a href="/tools/lookup/">地址一键查学区与急诊</a>。</p>',
    faqs,
  };
}

function petsBody(categories) {
  const total = categories.reduce((n, c) => n + (c.items?.length || 0), 0);
  return '<h1>新西兰汉密尔顿宠物服务指南（' + total + ' 家机构与地点）</h1>'
    + '<p>新西兰汉密尔顿（怀卡托）养宠物常用清单：涵盖宠物用品、寄养与猫舍、洗护美容、兽医与夜间急诊、免牵引绳区域及狗狗日托，附地址与官网链接。</p>'
    + categories.map(cat => '<h2>' + esc(cat.zh) + '（' + esc(cat.en) + '）</h2><ul>'
      + (cat.items || []).map(it => '<li><strong>' + esc(it.name) + (it.zh ? '（' + esc(it.zh) + '）' : '') + '</strong>，' + esc(it.area || '') + (it.address ? '，' + esc(it.address) : '') + '：' + esc(it.introZh || '') + (it.url ? ' <a href="' + esc(it.url) + '">官网</a>' : '') + '</li>').join('')
      + '</ul>').join('')
    + '<p>想带狗散步可以看<a href="/living/dogs/">汉密尔顿遛狗好去处（32 处市内免牵引绳区域）</a>，紧急看病见<a href="/tools/urgent/">急诊诊所信息</a>。</p>';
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
    + '<p>选校和租房还可以看<a href="' + talkHref('hamilton-primary-intermediate-guide') + '">汉密尔顿小学与初中选校指南</a>、<a href="' + talkHref('hamilton-early-learning-guide') + '">幼儿园选园指南</a>、<a href="' + talkHref('hamilton-rent-by-suburb') + '">汉密尔顿各区租金</a>、<a href="/living/grocers/">亚超在哪、离怀大多远</a>，以及<a href="/tools/urgent/">急诊诊所</a>和<a href="/tools/bins/">垃圾桶收运日历</a>。</p>'
    + '<p>查询需要开启 JavaScript。</p>';
}

const BREADCRUMB_NAMES_ZH = { talk: '屯里二三事', living: '本地生活', whatson: '周末活动', kids: '亲子遛娃', tools: '实用工具', services: '便民黄页', travel: '出行攻略' };
const BREADCRUMB_NAMES_EN = { talk: 'Tron Talk', living: 'Local Living', whatson: "What's On", kids: 'Kids & Family', tools: 'Daily Essentials', services: 'Local Services', travel: 'Travel' };
function breadcrumb(page) {
  const isEn = page.lang === 'en';
  const rawPath = isEn ? page.zhPath : page.path;
  const parts = rawPath.split('/').filter(Boolean);
  if (!parts.length) return null;
  const names = isEn ? BREADCRUMB_NAMES_EN : BREADCRUMB_NAMES_ZH;
  const items = [{ name: 'Hamilton Local', url: SITE_ORIGIN + '/' }];
  if (names[parts[0]] && parts.length > 1) items.push({ name: names[parts[0]], url: SITE_ORIGIN + '/' + parts[0] + '/' });
  const title = (isEn ? page.en.title : page.zh.title).replace(/ · Hamilton Local$/, '');
  items.push({ name: title, url: SITE_ORIGIN + page.path });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.name, item: it.url })) };
}

export function createSeoStatic(srcDir, extra = {}) {
  const talk = readJson(path.join(srcDir, 'data', 'river-talk.json'));
  const longReads = readJson(path.join(srcDir, 'data', 'talk-long.json'));
  const articles = liveArticles(talk);
  const byPath = new Map(articles.map(a => [talkHref(a.id), a]));
  const bodies = {
    '/talk/': () => talkIndex([...articles].sort((a, b) => b.published.localeCompare(a.published))),
    '/living/dining/': () => diningBody(readJson(path.join(srcDir, 'data', 'food-guide.json'))),
    '/en/living/dining/': () => diningBodyEn(readJson(path.join(srcDir, 'data', 'food-guide.json'))),
    '/living/places/': () => placesBody(readJson(path.join(srcDir, 'places.json'))),
    '/living/dogs/': () => dogsBody(readJson(path.join(srcDir, 'dog-walks.json'))),
    '/living/street-art/': () => streetArtBody(readJson(path.join(srcDir, 'street-art.json'))),
    '/living/upick/': () => upickBody(readJson(path.join(srcDir, 'upick-v25.json'))),
    '/en/living/upick/': () => upickBodyEn(readJson(path.join(srcDir, 'upick-v25.json'))),
    '/living/stays/': () => staysBody(readJson(path.join(srcDir, 'stays-v25.json'))),
    '/tools/checklist/': () => checklistBody(readJson(path.join(srcDir, 'data', 'student-arrival.json'))),
    '/tools/bins/': () => binsBody(),
    '/services/pets/': () => petsBody(readJson(path.join(srcDir, 'pets-v25.json'))),
    '/': () => homeBody(readJson(path.join(srcDir, 'events-and-markets.json')), articles),
    '/whatson/': () => whatsonBody(readJson(path.join(srcDir, 'events-and-markets.json'))),
    '/en/whatson/': () => whatsonBodyEn(readJson(path.join(srcDir, 'events-and-markets.json'))),
    ...(extra.supermarkets ? {
      '/living/grocers/': () => grocersBody(extra.supermarkets, extra.grocersChecked),
      '/en/living/grocers/': () => grocersBodyEn(extra.supermarkets, extra.grocersChecked),
    } : {}),
    ...(extra.urgent ? {
      '/tools/urgent/': () => urgentBody(extra.urgent),
      '/en/tools/urgent/': () => urgentBodyEn(extra.urgent),
    } : {}),
    '/tools/lookup/': () => lookupBody(extra.lookupVersion),
  };
  return function apply(html, page) {
    if (page.noindex) return html;
    const isEn = page.lang === 'en';
    const article = byPath.get(page.path);
    const rendered = article
      ? articleBody(article, { [article.id]: longReads[article.id] && releasedLinks(longReads[article.id], talk) })
      : bodies[page.path]?.();
    const body = typeof rendered === 'string' ? rendered : rendered?.html;
    const faqs = typeof rendered === 'object' ? rendered?.faqs : null;
    const ld = [breadcrumb(page)];
    if (faqs?.length) ld.push(faqJsonLd(faqs));
    if (article) ld.push({
      '@context': 'https://schema.org', '@type': 'Article', headline: article.titleZh, description: article.answerZh,
      inLanguage: 'zh-Hans', datePublished: article.published, dateModified: article.updated || article.checked || article.published,
      ...(article.cover ? { image: SITE_ORIGIN + article.cover } : {}),
      mainEntityOfPage: SITE_ORIGIN + page.path,
      author: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/' },
      publisher: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/', logo: { '@type': 'ImageObject', url: SITE_ORIGIN + '/icon-512.png' } },
    });
    const scripts = ld.filter(Boolean).map(obj => '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>').join('\n');
    let out = scripts ? html.replace('</head>', scripts + '\n</head>') : html;
    if (body) out = out.replace('</head>', STATIC_STYLE + '</head>').replace('<div id="root"></div>', () => '<div id="root">' + wrap(body, isEn) + '</div>');
    return out;
  };
}
