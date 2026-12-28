const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const DATA = JSON.parse(fs.readFileSync('src/data/boxing-day.json', 'utf8'));
const at = day => Date.parse(day + 'T12:00:00+13:00');

test('every Boxing Day item has a price, a retailer link, a photo and a reason', () => {
  const cats = new Set(DATA.cats.map(([id]) => id));
  assert.equal(new Set(DATA.items.map(i => i.id)).size, DATA.items.length);
  for (const i of DATA.items) {
    assert.ok(['go', 'home', 'virtual', 'skip'].includes(i.v), i.id);
    assert.ok(cats.has(i.cat), i.id);
    assert.ok(i.price > 0 && i.was > 0, i.id);
    assert.match(i.url, /^https:\/\//, i.id);
    assert.ok(i.zh && i.en && i.whyZh && i.whyEn, i.id);
    assert.ok(fs.existsSync(`public/photos/boxing-day/${i.id}.webp`), i.id + ' photo');
    assert.ok(fs.existsSync(`../photos/boxing-day/${i.id}.webp`), i.id + ' root photo');
    if (i.wasKind === 'typical') assert.ok(['JB Hi-Fi', 'Noel Leeming', 'Harvey Norman', 'PB Tech', 'Farmers'].includes(i.wasStore), i.id + ' must name a major store for its usual price');
    if (i.cat === 'games') assert.ok(['ps5', 'switch', 'xbox', 'pc'].includes(i.plat), i.id + ' needs a platform');
    if (i.v === 'skip') assert.ok(i.wasKind === 'typical' && i.price >= i.was, i.id + ' must not be cheaper than usual');
    else assert.ok(i.price < i.was, i.id + ' must be cheaper');
  }
  for (const c of cats) assert.ok(DATA.items.some(i => i.cat === c) || (c === 'digital' && DATA.plans.length > 0), c + ' is empty');
});

test('Boxing Day is off the homepage and 本地生活 from 28 December (Frank 2026-12-28), and festive deals do not come back', async () => {
  const { livingNavTabs, selectedNavTab } = await import('../src/site-routes.mjs');
  const { isBoxingDay } = await import('../src/festive-window.mjs');
  const last = day => livingNavTabs({ now: at(day) }).at(-1)[0];
  assert.equal(last('2026-12-23'), 'festive');
  for (const day of ['2026-12-24', '2026-12-26', '2026-12-27']) assert.equal(last(day), 'boxing-day', day);
  for (const day of ['2026-12-28', '2027-01-11']) {
    assert.equal(isBoxingDay(at(day)), false, day);
    assert.ok(!livingNavTabs({ now: at(day) }).some(([id]) => id === 'boxing-day' || id === 'festive'), day);
  }
  assert.equal(selectedNavTab('living', 'festive', livingNavTabs({ now: at('2026-12-24') })), 'boxing-day');
});
