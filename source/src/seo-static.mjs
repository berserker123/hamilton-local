// Build-only: put the readable text of key pages straight into their static HTML
// (inside #root, replaced as soon as the app starts) and add Article / Breadcrumb
// structured data, so search engines see the content without running the app.
// Frank 2026-12-12: grow traffic from Google search.
import fs from 'node:fs';
import path from 'node:path';
import { liveArticles, talkHref } from './river-talk.mjs';
import { SITE_ORIGIN } from './site-routes.mjs';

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
const nav = '<nav><a href="/">Hamilton Local 首页</a> · <a href="/talk/">屯里二三事</a> · <a href="/living/dining/">屯里食堂</a> · <a href="/living/places/">日常好去处</a> · <a href="/whatson/picks/">本周活动</a> · <a href="/tools/">实用工具</a></nav>';
const STATIC_STYLE = '<style>.hl-static{max-width:760px;margin:0 auto;padding:24px 16px;line-height:1.7}.hl-static nav{font-size:14px;margin-bottom:16px}.hl-static h1{font-size:26px;font-weight:700;margin:8px 0}.hl-static h2,.hl-static h3{font-size:19px;font-weight:700;margin:20px 0 6px}.hl-static p,.hl-static ul,.hl-static ol{margin:8px 0}.hl-static ul,.hl-static ol{padding-left:22px;list-style:disc}.hl-static table{border-collapse:collapse;margin:12px 0}.hl-static th,.hl-static td{border:1px solid #8884;padding:4px 8px;text-align:left}</style>';
const wrap = inner => '<div class="hl-static">' + nav + '<main>' + inner + '</main></div>';

function articleBody(article, longReads) {
  const head = `<article><h1>${esc(article.titleZh)}</h1><p><time datetime="${esc(article.published)}">${esc(article.published)}</time></p>`;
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

function upickBody(farms) {
  return '<h1>汉密尔顿周边水果采摘农场</h1><ul>'
    + farms.map(f => `<li><strong>${esc(f.zh || f.name)}</strong>（${esc(f.fruitZh)}，${esc(f.area)}）${esc(f.seasonZh || '')}。${esc(f.introZh || '')}</li>`).join('') + '</ul>';
}

function staysBody(stays) {
  return '<h1>汉密尔顿亲友住宿</h1><ul>'
    + stays.map(s => `<li><strong>${esc(s.zh || s.name)}</strong>（${esc(s.type || '')}，${esc(s.area || '')}）：${esc(s.introZh || '')}</li>`).join('') + '</ul>';
}

const BREADCRUMB_NAMES = { talk: '屯里二三事', living: '本地生活', whatson: '周末活动', kids: '亲子遛娃', tools: '实用工具', services: '便民黄页', travel: '出行攻略' };
function breadcrumb(page) {
  const parts = page.path.split('/').filter(Boolean);
  if (!parts.length) return null;
  const items = [{ name: 'Hamilton Local', url: SITE_ORIGIN + '/' }];
  if (BREADCRUMB_NAMES[parts[0]] && parts.length > 1) items.push({ name: BREADCRUMB_NAMES[parts[0]], url: SITE_ORIGIN + '/' + parts[0] + '/' });
  items.push({ name: page.zh.title.replace(/ · Hamilton Local$/, ''), url: SITE_ORIGIN + page.path });
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, n) => ({ '@type': 'ListItem', position: n + 1, name: it.name, item: it.url })) };
}

export function createSeoStatic(srcDir) {
  const talk = readJson(path.join(srcDir, 'data', 'river-talk.json'));
  const longReads = readJson(path.join(srcDir, 'data', 'talk-long.json'));
  const articles = liveArticles(talk);
  const byPath = new Map(articles.map(a => [talkHref(a.id), a]));
  const bodies = {
    '/talk/': () => talkIndex([...articles].sort((a, b) => b.published.localeCompare(a.published))),
    '/living/dining/': () => diningBody(readJson(path.join(srcDir, 'data', 'food-guide.json'))),
    '/living/places/': () => placesBody(readJson(path.join(srcDir, 'places.json'))),
    '/living/upick/': () => upickBody(readJson(path.join(srcDir, 'upick-v25.json'))),
    '/living/stays/': () => staysBody(readJson(path.join(srcDir, 'stays-v25.json'))),
    '/tools/checklist/': () => checklistBody(readJson(path.join(srcDir, 'data', 'student-arrival.json'))),
  };
  return function apply(html, page) {
    if (page.noindex) return html;
    const article = byPath.get(page.path);
    const body = article ? articleBody(article, longReads) : bodies[page.path]?.();
    const ld = [breadcrumb(page)];
    if (article) ld.push({
      '@context': 'https://schema.org', '@type': 'Article', headline: article.titleZh, description: article.answerZh,
      inLanguage: 'zh-Hans', datePublished: article.published, dateModified: article.checked || article.published,
      ...(article.cover ? { image: SITE_ORIGIN + article.cover } : {}),
      mainEntityOfPage: SITE_ORIGIN + page.path,
      author: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/' },
      publisher: { '@type': 'Organization', name: 'Hamilton Local', url: SITE_ORIGIN + '/', logo: { '@type': 'ImageObject', url: SITE_ORIGIN + '/icon-512.png' } },
    });
    const scripts = ld.filter(Boolean).map(obj => '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</script>').join('\n');
    let out = scripts ? html.replace('</head>', scripts + '\n</head>') : html;
    if (body) out = out.replace('</head>', STATIC_STYLE + '</head>').replace('<div id="root"></div>', () => '<div id="root">' + wrap(body) + '</div>');
    return out;
  };
}
