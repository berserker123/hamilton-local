const { test } = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(entry) {
  const r = esbuild.buildSync({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false,
    external: ['react', 'react-dom', 'lucide-react'], loader: { '.json': 'json' },
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

const search = load('src/search.ts');
const { SearchResults } = load('src/SearchResults.tsx');

test('GP / 家庭医生 / doctor route to search results linking both urgent care and arrival checklist', () => {
  for (const q of ['GP', 'gp', '家庭医生', 'doctor']) {
    const target = search.resolveSearch(q);
    assert.ok(target.startsWith('/search/?q='), `${q} -> ${target}`);
    const matches = search.searchMatches(q);
    assert.equal(matches.length, 2, `${q} should have 2 matches`);
    assert.ok(matches.some(m => m.href.startsWith('/tools/urgent/')), `${q} links urgent care`);
    assert.ok(matches.some(m => m.href.startsWith('/tools/checklist/')), `${q} links arrival checklist`);
  }
  const htmlZh = renderToStaticMarkup(React.createElement(SearchResults, { query: 'GP', t: zh => zh }));
  const htmlEn = renderToStaticMarkup(React.createElement(SearchResults, { query: 'GP', t: (_zh, en) => en }));
  assert.match(htmlZh, /data-testid="search-results"/);
  assert.match(htmlZh, /\/tools\/urgent\//);
  assert.match(htmlZh, /\/tools\/checklist\//);
  assert.match(htmlZh, /登记家庭医生/);
  assert.match(htmlEn, /Urgent care/);
  assert.match(htmlEn, /Enrol with a GP/);
});

test('Dyson / 戴森 and other deal products/brands route to the active deals page', () => {
  const before = { now: Date.parse('2026-11-29T12:00:00+13:00') };
  const during = { now: Date.parse('2026-12-02T12:00:00+13:00') };
  for (const q of ['Dyson', '戴森', 'iPhone', 'AirPods', 'Sony', '乐高', 'MacBook']) {
    const target = search.resolveSearch(q, before);
    assert.equal(target, '/living/blackfriday/?q=' + encodeURIComponent(q), `${q} -> ${target}`);
    const festive = search.resolveSearch(q, during);
    assert.equal(festive, '/living/festive/?q=' + encodeURIComponent(q), `${q} festive -> ${festive}`);
  }
  // Weber was only a Black Friday deal: it no longer leads to an empty festive page.
  assert.equal(search.resolveSearch('Weber', before), '/living/blackfriday/?q=Weber');
  assert.notEqual(search.resolveSearch('Weber', during), '/living/festive/?q=Weber');
  assert.equal(search.resolveSearch('黑五', before), '/living/blackfriday/');
  assert.equal(search.resolveSearch('黑五', during), '/living/festive/', 'Black Friday retired: festive deals instead');
  assert.equal(search.resolveSearch('Black Friday', during), '/living/festive/');
  const after = { now: Date.parse('2026-12-28T12:00:00+13:00') };
  assert.notEqual(search.resolveSearch('黑五', after), '/living/blackfriday/');
  assert.notEqual(search.resolveSearch('Dyson', after), '/living/blackfriday/?q=Dyson', 'no stale Black Friday deals after the festive window');
  assert.equal(search.resolveSearch('圣诞好价', during), '/living/festive/');
  assert.equal(search.resolveSearch('圣诞优惠', during), '/living/festive/');
  assert.equal(search.resolveSearch('Festive deals', during), '/living/festive/');
  assert.equal(search.resolveSearch('Boxing Day', during), '/living/festive/');
});

test('游乐场 / playground route to dedicated Playground map page', () => {
  for (const q of ['游乐场', 'playground', 'Playground', 'Magical Bridge']) {
    assert.equal(search.resolveSearch(q), '/kids/map/', q);
  }
});

test('gibberish routes to no-results page and NEVER defaults to Asian grocers', () => {
  for (const q of ['asdfghjkl', 'zxqvbnm123', '不存在的奇怪词xyz']) {
    const target = search.resolveSearch(q);
    assert.ok(target.startsWith('/search/?q='), `${q} -> ${target}`);
    assert.ok(!target.includes('/living/grocers'), `${q} must not default to grocers`);
    assert.deepEqual(search.searchMatches(q), []);
  }
  const during = Date.parse('2026-12-02T12:00:00+13:00');
  const htmlZh = renderToStaticMarkup(React.createElement(SearchResults, { query: 'asdfghjkl', t: zh => zh, now: during }));
  const htmlEn = renderToStaticMarkup(React.createElement(SearchResults, { query: 'asdfghjkl', t: (_zh, en) => en, now: during }));
  assert.match(htmlZh, /data-testid="search-no-results"/);
  assert.match(htmlZh, /没找到，可以试试这些/);
  assert.match(htmlEn, /No results, try these/);
  assert.doesNotMatch(htmlZh, /没有匹配的门店/);
  assert.ok(htmlZh.includes('/tools/bins/'));
  assert.ok(htmlZh.includes('/living/festive/'));
  assert.ok(htmlZh.includes('/kids/map/'));
});

test('actual supermarket queries still route to Asian grocers', () => {
  assert.equal(search.resolveSearch('New Save'), '/living/grocers/?q=New+Save');
  assert.equal(search.resolveSearch('Frankton'), '/living/grocers/?q=Frankton');
  assert.equal(search.resolveSearch('亚超'), '/living/grocers/');
});

test('popular suggestions and search placeholders follow the festive window', () => {
  const before = { now: Date.parse('2026-11-29T12:00:00+13:00') };
  const during = { now: Date.parse('2026-12-02T12:00:00+13:00') };
  const after = { now: Date.parse('2026-12-27T12:00:00+13:00') };
  const tZh = zh => zh;
  const tEn = (_zh, en) => en;

  const festiveIds = search.popularSuggestions(during).map(item => item.id);
  const bfIds = search.popularSuggestions(before).map(item => item.id);
  const afterIds = search.popularSuggestions(after).map(item => item.id);
  assert.ok(festiveIds.includes('festive') && !festiveIds.includes('blackfriday'));
  assert.ok(bfIds.includes('blackfriday') && !bfIds.includes('festive'));
  assert.ok(!afterIds.includes('festive') && !afterIds.includes('blackfriday'));
  assert.equal(search.popularSuggestions(during).find(item => item.id === 'festive').href, '/living/festive/');

  assert.match(search.dealsSearchPlaceholder('home', tZh, during), /圣诞好价/);
  assert.match(search.dealsSearchPlaceholder('home', tEn, during), /Festive deals/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('home', tZh, during), /黑五/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('home', tEn, during), /Black Friday/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('home', tZh, after), /黑五|圣诞好价/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('home', tEn, after), /Black Friday|Festive deals/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('home', tZh, before), /圣诞好价/);

  assert.match(search.dealsSearchPlaceholder('search', tZh, during), /圣诞好价/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('search', tZh, during), /黑五/);
  assert.match(search.dealsSearchPlaceholder('search', tZh, before), /黑五专区/);
  assert.doesNotMatch(search.dealsSearchPlaceholder('search', tZh, after), /黑五|圣诞好价/);

  const htmlAfter = renderToStaticMarkup(React.createElement(SearchResults, { query: 'asdfghjkl', t: tZh, now: after.now }));
  assert.doesNotMatch(htmlAfter, /黑五|圣诞好价|Black Friday|Festive deals|\/living\/festive\/|\/living\/blackfriday\//);
  const htmlDuring = renderToStaticMarkup(React.createElement(SearchResults, { query: 'asdfghjkl', t: tZh, now: during.now }));
  assert.match(htmlDuring, /圣诞好价/);
  assert.doesNotMatch(htmlDuring, /黑五/);
  assert.match(htmlDuring, /\/living\/festive\//);
});
