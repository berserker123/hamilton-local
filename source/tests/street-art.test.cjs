const { test } = require('node:test');
const assert = require('node:assert/strict');
const data = require('../src/street-art.json');

test('every mural has an artist, an address, an area and a source; none uses another site\'s photo', () => {
  const areas = new Set(data.areas.map(a => a[0]));
  assert.ok(data.murals.length >= 30);
  assert.equal(new Set(data.murals.map(m => m.id)).size, data.murals.length);
  for (const m of data.murals) {
    assert.ok(m.artist && m.artist.trim(), m.id);
    assert.ok(m.address && m.title_zh && m.title_en, m.id);
    assert.ok(areas.has(m.area), m.id);
    assert.ok(m.sources.length > 0 && m.sources.every(s => s.startsWith('https://')), m.id);
    assert.equal(m.photo, null, m.id + ': photos stay empty until Frank takes his own');
    assert.equal(typeof m.verified, 'boolean', m.id);
    if (m.lat !== null) { assert.ok(m.lat < -37.7 && m.lat > -37.85 && m.lng > 175.2 && m.lng < 175.35, m.id + ' pin inside Hamilton'); }
  }
});

test('/living/street-art/ is a real page with its own title, in the nav and the sitemap', async () => {
  const { PAGES, href, LIVING_NAV } = await import('../src/site-routes.mjs');
  assert.equal(href('living', 'street-art'), '/living/street-art/');
  const page = PAGES.find(p => p.path === '/living/street-art/');
  assert.ok(page && !page.noindex);
  assert.match(page.zh.title, /壁画/);
  assert.ok(LIVING_NAV.some(([id]) => id === 'street-art'));
  const fs = require('node:fs'), path = require('node:path');
  assert.ok(fs.readFileSync(path.join(__dirname, '..', '..', 'sitemap.xml'), 'utf8').includes('/living/street-art/'));
});

test('search for 壁画 or street art opens the page', async () => {
  const esbuild = require('esbuild');
  const out = esbuild.buildSync({ entryPoints: ['src/search.ts'], bundle: true, platform: 'node', format: 'cjs', write: false });
  const m = { exports: {} }; new Function('module', 'exports', 'require', out.outputFiles[0].text)(m, m.exports, require);
  for (const q of ['壁画', '汉密尔顿壁画打卡', 'street art', 'murals']) assert.equal(m.exports.resolveSearch(q), '/living/street-art/', q);
});
