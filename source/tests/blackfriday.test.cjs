const { test } = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
function load() {
  const result = esbuild.buildSync({ entryPoints: ['src/blackfriday-model.ts'], bundle: true, platform: 'node', format: 'cjs', write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}
const item = { id: 'test', salePrice: 80, typicalPrice: 100, lowestPrice90d: 80, historyVerified: true, category: '数码', store: 'Store A', addedAt: '2026-11-15', raisedBeforeSale: false };

test('price check exposes an isolated new-tab GET search between the intro and filters', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const html = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { forceMode: 'blackfriday', t: zh => zh }));
  const form = html.match(/<form\b[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, 'a product search form is rendered');
  assert.match(form, /action="https:\/\/pricespy.co.nz\/search"/);
  assert.match(form, /method="get"/);
  assert.match(form, /target="_blank"/);
  assert.match(form, /rel="noopener noreferrer"/);
  assert.match(form, /<input\b[^>]*name="query"[^>]*required=""/);
  assert.ok(html.indexOf('class="bf-intro"') < html.indexOf(form));
  assert.ok(html.indexOf(form) < html.indexOf('class="bf-filters"'));
});
test('discount uses verified typical price, preserves increases and refuses unknown history', () => {
  const { realDiscount } = load();
  assert.equal(realDiscount(item), 20);
  assert.equal(realDiscount({ ...item, salePrice: 110 }), -10);
  for (const patch of [{ typicalPrice: null }, { typicalPrice: 0 }, { historyVerified: false }]) assert.equal(realDiscount({ ...item, ...patch }), null);
});
test('verdict requires historical evidence and applies fair comparison boundaries', () => {
  const { verdict } = load();
  assert.equal(verdict(item), '真优惠');
  assert.equal(verdict({ ...item, salePrice: 95 }), '一般');
  assert.equal(verdict({ ...item, salePrice: 100 }), '先别急');
  assert.equal(verdict({ ...item, raisedBeforeSale: true }), '真优惠');
  assert.equal(verdict({ ...item, typicalPrice: null, lowestPrice90d: null, historyVerified: false }), '待核实');
  assert.equal(verdict({ ...item, lowestPrice90d: null }), '待核实');
  assert.equal(verdict({ ...item, salePrice: 95, lowestPrice90d: 95, regularPromo: true }), '真优惠');
});
test('round two uses a one-dollar low tolerance and requires a pre-sale rise to end near typical', () => {
  const { verdict } = load();
  assert.equal(verdict({ ...item, salePrice: 81 }), '真优惠');
  assert.equal(verdict({ ...item, salePrice: 81.01 }), '一般');
  assert.equal(verdict({ ...item, salePrice: 90, raisedBeforeSale: true }), '一般');
  assert.equal(verdict({ ...item, salePrice: 99, raisedBeforeSale: true }), '先别急');
  assert.equal(verdict({ ...item, salePrice: 98.99, raisedBeforeSale: true }), '一般');
  assert.equal(verdict({ ...item, salePrice: 101 }), '先别急');
});
test('filters combine and all sorts handle unknown discounts without mutating data', () => {
  const { selectDeals } = load();
  const deals = [item, { ...item, id: 'unknown', historyVerified: false, salePrice: 1, category: '家电', addedAt: '2026-11-16' }, { ...item, id: 'other', store: 'Store B', salePrice: 90 }];
  assert.deepEqual(selectDeals(deals, '家电', 'Store B', 'discount'), []);
  assert.deepEqual(selectDeals(deals, 'all', 'all', 'discount').map(d => d.id), ['test', 'other', 'unknown']);
  assert.equal(selectDeals(deals, 'all', 'all', 'price')[0].id, 'unknown');
  assert.equal(selectDeals(deals, 'all', 'all', 'newest')[0].id, 'unknown');
  assert.equal(selectDeals(deals, '数码', 'Store A', 'price').length, 1);
  assert.equal(deals[0], item);
});
test('preview data has real source URLs and never substitutes list price for historical evidence', () => {
  const data = require('../src/data/blackfriday.json');
  const { realDiscount, verdict, CATEGORIES } = load();
  const validCategories = new Set(CATEGORIES.map(([zh]) => zh));
  assert.ok(data.length >= 45);
  assert.equal(new Set(data.map(d => d.id)).size, data.length);
  for (const d of data) {
    assert.ok(d.name && d.nameZh && d.category && d.store && d.addedAt && d.historyNote);
    assert.ok(validCategories.has(d.category), `unexpected category ${d.category} on ${d.id}`);
    assert.ok(d.salePrice > 0 && /^2026-11-27/.test(d.checkedAt), d.id);
    assert.ok(d.sources.includes(d.productUrl));
    assert.match(d.productUrl, /^https:\/\//);
    if (d.priceSpyUrl) assert.match(d.priceSpyUrl, /^https:\/\/(pricespy\.co\.nz\/product\.php\?p=\d+|www\.priceme\.co\.nz\/[^/]+\/p-\d+\.aspx)/);
    if (!d.historyVerified) { assert.equal(d.typicalPrice, null); assert.equal(realDiscount(d), null); assert.equal(verdict(d), '待核实'); }
  }
});
test('round three retains eight updated categories and records reproducible exact-variant history', () => {
  const data = require('../src/data/blackfriday.json');
  const { realDiscount, verdict, CATEGORIES } = load();
  assert.deepEqual(CATEGORIES.map(([zh]) => zh), ['数码', '家电', '家居家具', '美妆个护', '母婴玩具', '收藏潮玩', '户外运动', '其他']);
  assert.equal(new Set(data.map(d => d.category)).size, 8);
  assert.ok(data.filter(d => d.historyVerified).length >= 36);
  assert.ok(data.filter(d => d.category === '收藏潮玩').length >= 8);
  assert.ok(data.filter(d => d.category === '家居家具').length >= 3);
  assert.ok(data.filter(d => d.category === '母婴玩具').length >= 1);
  assert.ok(data.filter(d => d.category === '其他').length >= 2);
  for (const d of data) {
    assert.equal(d.verdict, verdict(d), d.id);
    assert.equal(d.discountPercent, realDiscount(d), d.id);
    if (!d.historyVerified) continue;
    assert.equal(d.historyEvidence.exactVariant, true, d.id);
    const validWindow =
      (d.historyEvidence.dayCount === 90 &&
        d.historyEvidence.windowStart === '2026-08-26' &&
        d.historyEvidence.windowEnd === '2026-11-23') ||
      (['apple-airpods5-jb', 'apple-iphone18-pro-256-jb', 'apple-iphone18-promax-256-jb'].includes(d.id) &&
        d.historyEvidence.windowStart === '2026-09-10' &&
        d.historyEvidence.windowEnd === '2026-11-23' &&
        d.historyEvidence.dayCount === 75);
    assert.ok(validWindow, `unexpected 90d window on ${d.id}: ${d.historyEvidence.windowStart}..${d.historyEvidence.windowEnd}`);
    assert.ok(d.sources.includes(d.priceSpyUrl), d.id);
    assert.ok(d.lowestPrice90d > 0 && d.lowestPrice90d <= d.typicalPrice, d.id);
    assert.ok(['market', 'retailer'].includes(d.historyScope), d.id);
    assert.match(d.historyEvidence.method, /Median of 90/, d.id);
  }
});
test('refresh 2026-11-27: counts, dates, retailer filters (including Bunnings & Mitre 10) and note states come from the data', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const data = require('../src/data/blackfriday.json');
  const { selectDeals } = load();
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const html = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { forceMode: 'blackfriday', t: zh => zh }));
  assert.ok(html.includes(`${data.length} 件商品 / 共 ${data.length} 件`));
  const dates = [...new Set(data.map(d => d.checkedAt.slice(0, 10)))].sort();
  const expectedRange = dates.length > 1 ? `${dates[0]} – ${dates[dates.length - 1]}` : dates[0];
  assert.ok(html.includes(expectedRange));
  assert.equal(dates.at(-1), '2026-11-27');
  const blocked = data.filter(d => d.currentPriceRecheck?.status === 'domain-blocked').length;
  assert.equal((html.match(/保留早前记录/g) || []).length, blocked);
  const spyConfirmed = data.filter(d => d.currentPriceRecheck?.status === 'pricespy-offer').length;
  assert.equal((html.match(/按 PriceSpy 当日同店报价核对/g) || []).length, spyConfirmed);
  for (const store of ['Bunnings', 'Mitre 10']) {
    const storeDeals = data.filter(d => d.store === store);
    assert.ok(storeDeals.length >= 6, `expected at least 6 ${store} items`);
    assert.ok(html.includes(`<option>${store}</option>`), `store filter includes ${store}`);
    assert.equal(selectDeals(data, 'all', store, 'discount').length, storeDeals.length);
  }
  assert.equal(data.some(d => d.id === 'sc-rh-sandwich-press'), false, 'sold-out sc-rh-sandwich-press dropped');
  for (const d of data) assert.ok(['真优惠', '一般', '先别急', '待核实'].includes(d.verdict), d.id);
});
test('unverified items render alternating bilingual humorous labels without exposing 待核实 in UI', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const { BlackFriday, UNVERIFIED_LABELS } = mod.exports;
  for (const [lang, t] of [['zh', zh => zh], ['en', (_zh, en) => en]]) {
    const html = renderToStaticMarkup(React.createElement(BlackFriday, { forceMode: 'blackfriday', t }));
    assert.doesNotMatch(html, /待核实/, `${lang} UI must not show 待核实`);
    assert.doesNotMatch(html, /History unverified/, `${lang} UI must not show History unverified`);
    const deals = require('../src/data/blackfriday.json');
    const kit = require('../src/data/gta6-kit.json');
    const byId = new Map(deals.map(d => [d.id, d]));
    const kitUnverified = kit.slots.flatMap(s => s.dealIds).filter(id => byId.get(id)?.verdict === '待核实').length;
    const unverifiedCount = deals.filter(d => d.verdict === '待核实').length;
    assert.ok(unverifiedCount > 0);
    const legendHtml = html.slice(0, html.indexOf('<section class="bf-kit"'));
    const gridHtml = html.slice(html.indexOf('<div class="bf-grid">'));
    const legendBadges = [...legendHtml.matchAll(/<span class="bf-verdict bf-verdict-unverified"[^>]*>([^<]+)<\/span>/g)].map(m => m[1]);
    const cardBadges = [...gridHtml.matchAll(/<span class="bf-verdict bf-verdict-unverified"[^>]*>([^<]+)<\/span>/g)].map(m => m[1]);
    const allBadges = [...html.matchAll(/<span class="bf-verdict bf-verdict-unverified"[^>]*>([^<]+)<\/span>/g)].map(m => m[1]);
    assert.equal(legendBadges.length, 2, `${lang} legend badge count`);
    assert.equal(cardBadges.length, unverifiedCount, `${lang} grid card badge count`);
    assert.equal(allBadges.length, 2 + kitUnverified + unverifiedCount, `${lang} total badge count`);
    for (let i = 1; i < cardBadges.length; i++) {
      assert.notEqual(cardBadges[i], cardBadges[i - 1], `${lang} neighbouring unverified cards ${i - 1} and ${i} must alternate`);
    }
    for (const item of UNVERIFIED_LABELS) {
      assert.ok(html.includes(lang === 'zh' ? item.zh : item.en), `${lang} label ${item.zh}`);
      const note = lang === 'zh' ? item.noteZh : item.noteEn.replace(/'/g, '&#x27;');
      assert.ok(html.includes(note), `${lang} note for ${item.zh}`);
    }
  }
});
test('apple flagship items include verified airport tax-free tips without affecting GST-inclusive verdicts', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const data = require('../src/data/blackfriday.json');
  const { realDiscount, verdict } = load();
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const taxFreeDeals = data.filter(d => d.taxFreeOffer);
  assert.equal(taxFreeDeals.length, 5, 'five available Apple airport offers remain after recheck');
  assert.equal(data.find(d => d.id === 'apple-iphone18-promax-256-jb').taxFreeOffer, undefined, 'sold-out airport offer is removed');
  for (const d of taxFreeDeals) {
    assert.ok(d.taxFreeOffer.price > 0 && d.taxFreeOffer.price < d.salePrice, `tax-free price lower than GST-inclusive price on ${d.id}`);
    assert.match(d.taxFreeOffer.url, /^https:\/\//, d.id);
    assert.ok(d.sources.includes(d.taxFreeOffer.url), `tax-free source recorded on ${d.id}`);
    // Verdict and discount remain strictly based on normal GST-inclusive price
    assert.equal(realDiscount(d), realDiscount({ ...d, taxFreeOffer: undefined }), d.id);
    assert.equal(verdict(d), verdict({ ...d, taxFreeOffer: undefined }), d.id);
  }
  const htmlZh = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { forceMode: 'blackfriday', t: zh => zh }));
  const htmlEn = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { forceMode: 'blackfriday', t: (_zh, en) => en }));
  assert.equal((htmlZh.match(/data-testid="bf-taxfree-tip"/g) || []).length, taxFreeDeals.length);
  assert.equal((htmlEn.match(/data-testid="bf-taxfree-tip"/g) || []).length, taxFreeDeals.length);
  assert.ok(htmlZh.includes('超级省钱妙招 · 机场免税'));
  assert.ok(htmlZh.includes('仅限3个月内乘国际航班离境新西兰的旅客'));
  assert.ok(htmlEn.includes('Money-saving tip · Airport tax-free'));
  assert.ok(htmlEn.includes('flying out of NZ within 3 months'));
  // Store filter options and counts remain derived from data
  const stores = [...new Set(data.map(d => d.store))].sort();
  for (const store of stores) assert.ok(htmlZh.includes(`<option>${store}</option>`));
});

test('batching, keyword search, EN homepage banner and >=12px font sizes', () => {
  const fs = require('node:fs');
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const data = require('../src/data/blackfriday.json');
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const { BlackFriday, BlackFridayBanner, BF_BATCH_SIZE } = mod.exports;

  assert.equal(BF_BATCH_SIZE, 12);
  const pagedHtml = renderToStaticMarkup(React.createElement(BlackFriday, { forceMode: 'blackfriday', t: zh => zh, pageSize: 12 }));
  assert.equal((pagedHtml.match(/data-deal-id="/g) || []).length, 12);
  assert.match(pagedHtml, /data-testid="bf-pager"/);
  assert.ok(pagedHtml.includes(`显示更多（还有 ${data.length - 12} 件）`));

  const dysonHtml = renderToStaticMarkup(React.createElement(BlackFriday, { forceMode: 'blackfriday', t: zh => zh, query: '戴森', pageSize: 12 }));
  const dysonCount = (dysonHtml.match(/data-deal-id="/g) || []).length;
  assert.ok(dysonCount >= 2, '戴森 matches Dyson deals');
  assert.doesNotMatch(dysonHtml, /data-testid="bf-pager"/);

  const appleHtml = renderToStaticMarkup(React.createElement(BlackFriday, { forceMode: 'blackfriday', t: (_zh, en) => en, query: 'Apple', pageSize: 12 }));
  assert.match(appleHtml, /data-testid="bf-taxfree-tip"/);

  const bannerEn = renderToStaticMarkup(React.createElement(BlackFridayBanner, { forceMode: 'blackfriday', t: (_zh, en) => en }));
  assert.equal(bannerEn, '');
  assert.doesNotMatch(bannerEn, /黑五专区|Black Friday/);

  const css = fs.readFileSync('src/styles.css', 'utf8');
  const bfBlock = css.slice(css.indexOf('/* Black Friday preview'), css.indexOf('.ia-root .v25k-pet-card'));
  for (const [, px] of bfBlock.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
    assert.ok(Number(px) >= 12, `Black Friday CSS font-size ${px}px must be >= 12px`);
  }
});

test('mobile header theme pill (shown on the Black Friday page) is never below 12px', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync('src/styles.css', 'utf8');
  for (const m of css.matchAll(/[^{}]*\.sb-language[^{}]*\{([^}]*)\}/g)) {
    for (const [, px] of m[1].matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) {
      assert.ok(Number(px) >= 12, `.sb-language font-size ${px}px must be >= 12px`);
    }
  }
});

test('Local Living deals tab uses a single label matching the other tabs without a second-line subtitle', async () => {
  const fs = require('node:fs');
  const app = fs.readFileSync('src/App.tsx', 'utf8');
  const tabsMatch = app.match(/function Tabs\([\s\S]*?\n\}/);
  assert.ok(tabsMatch, 'Tabs function exists in src/App.tsx');
  const tabsFn = tabsMatch[0];
  assert.doesNotMatch(tabsFn, /bf-tab-label/, 'Tabs must not use bf-tab-label');
  assert.doesNotMatch(tabsFn, /<small\b/i, 'Tabs must not render a <small> subtitle');
  assert.doesNotMatch(tabsFn, /blackfriday/, 'Tabs must not special-case blackfriday');
  assert.match(tabsFn, /tabs\.map\(\(\[id,\s*zh,\s*en\]\)\s*=>\s*<a\b[^>]*>\{t\(zh,\s*en\)\}<\/a>\)/, 'all tabs render single-label t(zh, en)');

  const css = fs.readFileSync('src/styles.css', 'utf8');
  assert.doesNotMatch(css, /\.bf-tab-label\b/, 'unused .bf-tab-label CSS must not exist');
  assert.doesNotMatch(css, /#tab-blackfriday\s*\{/, '#tab-blackfriday must not have custom height/padding overrides');
  assert.doesNotMatch(css, /#tab-festive\s*\{/, '#tab-festive must not have custom height/padding overrides');
  assert.doesNotMatch(css, /\.bf-banner-date\s*\{\s*display:\s*none/, 'homepage banner date must stay visible on small screens');
  assert.match(css, /html body \.ia-root\[data-route="living"\] \.ia-tabs\.ia-tabs-compact:has\(> \.sb-tab:nth-child\(6\)\)\s*\{\s*grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\);\s*\}/);
  assert.match(css, /html body \.ia-root\[data-route="living"\] \.ia-tabs\.ia-tabs-compact:has\(> \.sb-tab:nth-child\(6\)\)\s*\{\s*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);\s*\}/);

  const { TABS, livingNavTabs, FESTIVE_TAB, BLACKFRIDAY_TAB } = await import('../src/site-routes.mjs');
  assert.deepEqual(TABS.living.find(([id]) => id === 'festive'), FESTIVE_TAB);
  assert.equal(TABS.living.some(([id]) => id === 'blackfriday'), false);
  const before = livingNavTabs({ now: Date.parse('2026-11-29T12:00:00+13:00') });
  const during = livingNavTabs({ now: Date.parse('2026-12-02T12:00:00+13:00') });
  const after = livingNavTabs({ now: Date.parse('2026-12-27T12:00:00+13:00') });
  assert.deepEqual(before.find(([id]) => id === 'blackfriday'), BLACKFRIDAY_TAB);
  assert.deepEqual(during.find(([id]) => id === 'festive'), FESTIVE_TAB);
  assert.ok(!after.some(([id]) => id === 'festive' || id === 'blackfriday'));
});

test('festive mode uses approved names, current-price wording, and hides ended today cards', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const now = Date.parse('2026-12-02T12:00:00+13:00');
  const htmlZh = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { t: zh => zh, forceMode: 'festive', now, tab: 'festive' }));
  const htmlEn = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { t: (_zh, en) => en, forceMode: 'festive', now, tab: 'festive' }));
  const bannerZh = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: zh => zh, forceMode: 'festive', now }));
  const bannerEn = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: (_zh, en) => en, forceMode: 'festive', now }));
  assert.match(htmlZh, /圣诞好价/);
  assert.match(htmlEn, /Festive deals/);
  assert.doesNotMatch(htmlZh, /黑五专区|黑五价|今天新上的黑五/);
  assert.doesNotMatch(htmlEn, /Black Friday price|BF offer unconfirmed/);
  assert.match(bannerZh, /圣诞好价/);
  assert.match(bannerEn, /Festive deals/);
  assert.doesNotMatch(bannerZh, /黑五|Black Friday|27 NOV 2026/);
  assert.doesNotMatch(bannerEn, /黑五|Black Friday|27 NOV 2026/);
  assert.match(bannerZh, /2–26 DEC 2026/);
  assert.match(bannerEn, /2–26 DEC 2026/);
  assert.match(bannerZh, /\/living\/festive\//);
  assert.doesNotMatch(bannerZh, /\/living\/blackfriday\//);
  assert.match(htmlZh, /内容整理中|今日圣诞好价/);
  assert.doesNotMatch(htmlZh, /待核实/);
  assert.doesNotMatch(htmlEn, /History unverified/);
});

test('the festive page is gated before 2 Dec and after 26 Dec unless localhost preview is used', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const result = esbuild.buildSync({ entryPoints: ['src/BlackFriday.tsx'], bundle: true, platform: 'node', format: 'cjs', external: ['react'], write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  const before = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { t: zh => zh, now: Date.parse('2026-11-29T12:00:00+13:00'), tab: 'festive' }));
  assert.match(before, /圣诞好价从 12 月 2 日起上线/);
  const after = renderToStaticMarkup(React.createElement(mod.exports.BlackFriday, { t: zh => zh, now: Date.parse('2026-12-27T12:00:00+13:00'), tab: 'festive' }));
  assert.match(after, /已经结束/);
  const bannerGone = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: zh => zh, now: Date.parse('2026-12-27T12:00:00+13:00') }));
  const bannerGoneEn = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: (_zh, en) => en, now: Date.parse('2026-12-27T12:00:00+13:00') }));
  assert.equal(bannerGone, '');
  assert.equal(bannerGoneEn, '');
  assert.doesNotMatch(bannerGone, /黑五|Black Friday|27 NOV 2026/);
  const bannerBf = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: zh => zh, forceMode: 'blackfriday', now: Date.parse('2026-11-29T12:00:00+13:00') }));
  assert.equal(bannerBf, '');
  assert.doesNotMatch(bannerBf, /黑五专区|27 NOV 2026|\/living\/blackfriday\//);
  const bannerDec1 = renderToStaticMarkup(React.createElement(mod.exports.BlackFridayBanner, { t: zh => zh, now: Date.parse('2026-12-01T12:00:00+13:00') }));
  assert.equal(bannerDec1, '');
});
