const { test } = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
function bundle(entry, external) {
  const result = esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', external, write: false });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}

test('gift price bands include the upper bound and skip items under $10', () => {
  const { giftBand } = bundle('src/blackfriday-model.ts');
  assert.equal(giftBand(9.99), null);
  assert.equal(giftBand(10), '10-20');
  assert.equal(giftBand(20), '10-20');
  assert.equal(giftBand(20.01), '20-50');
  assert.equal(giftBand(50), '20-50');
  assert.equal(giftBand(100), '50-100');
  assert.equal(giftBand(100.01), '100+');
});

test('festive data lists only retailer-checked deals at least 5% below the 90-day median', () => {
  const data = require('../src/data/festive.json');
  const { FESTIVE_CATEGORIES, realDiscount } = bundle('src/blackfriday-model.ts');
  const cats = new Set(FESTIVE_CATEGORIES.map(([zh]) => zh));
  assert.equal(new Set(data.map(d => d.id)).size, data.length);
  for (const d of data) {
    assert.ok(cats.has(d.category), `unexpected festive category ${d.category} on ${d.id}`);
    assert.equal(d.currentPriceRecheck.status, 'verified', d.id);
    assert.match(d.productUrl, /^https:\/\/(?!pricespy)/, d.id);
    assert.ok(d.sources.includes(d.productUrl), d.id);
    if (d.gift) {
      if (d.historyVerified) {
        assert.match(d.priceSpyUrl, /^https:\/\/pricespy\.co\.nz\/product\.php\?p=\d+$/, d.id);
      } else {
        assert.equal(d.typicalPrice, null, d.id);
        assert.ok(!d.priceSpyUrl, d.id);
      }
    } else {
      assert.equal(d.historyVerified, true, d.id);
      assert.ok(realDiscount(d) >= 5, `${d.id} discount ${realDiscount(d)}`);
      assert.match(d.priceSpyUrl, /^https:\/\/pricespy\.co\.nz\/product\.php\?p=\d+$/, d.id);
    }
  }
  for (const zh of cats) assert.ok(data.some(d => d.category === zh), `no ${zh} items`);
});

test('festive page shows home, tech, toys and a Christmas gifts tab', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const mod = bundle('src/BlackFriday.tsx', ['react']);
  const html = renderToStaticMarkup(React.createElement(mod.BlackFriday, { t: zh => zh, forceMode: 'festive', now: Date.parse('2026-12-11T12:00:00+13:00'), tab: 'festive' }));
  for (const label of ['家居', '数码', '玩具', '圣诞礼物']) assert.match(html, new RegExp('>' + label + '<'));
  assert.doesNotMatch(html, /家电|收藏潮玩/);
});
