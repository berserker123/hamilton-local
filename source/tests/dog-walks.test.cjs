const { test } = require('node:test');
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const data = require('../src/dog-walks.json');

function load(contents) {
  const result = esbuild.buildSync({ stdin: { contents, resolveDir: process.cwd(), loader: 'tsx' }, bundle: true, platform: 'node', format: 'cjs', write: false, external: ['react', 'react-dom', 'react-dom/server'] });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', result.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
function render(lang) {
  const View = load(`import React from 'react'; import { DogWalks } from './src/DogWalks'; import { FeedbackProvider } from './src/Feedback'; export default function View({lang}) { return <FeedbackProvider lang={lang} section="本地生活"><DogWalks t={(zh,en)=>lang==='zh'?zh:en}/></FeedbackProvider>; }`).default;
  return renderToStaticMarkup(React.createElement(View, { lang })).replaceAll('&#x27;', "'");
}

test('city list matches Schedule 1 of the Dog Control Policy (operative 2025-07-01)', () => {
  assert.equal(data.parks.length, 32);
  assert.equal(new Set(data.parks.map(p => p.name)).size, 32);
  const named = rule => data.parks.filter(p => p.rule === rule).map(p => p.name).sort();
  assert.deepEqual(named('timed'), ['Derek Heather Park', 'Hare Puke Park', 'Hillcrest Park', 'Raymond Park', 'Te Kootii Park']);
  assert.deepEqual(named('mixed'), ['Hamilton Gardens', 'Innes Common', 'Resthills Park']);
  // Parks where only part of the ground is off lead, or the area is temporary, must say so.
  for (const name of ['Hamilton Gardens', 'Hamilton Lake Domain', 'Innes Common', 'Mangaiti Park', 'Minogue Park', 'Porritt Stadium', 'Resthills Park', 'Te Manatu Park']) {
    const park = data.parks.find(p => p.name === name);
    assert.ok(park.noteZh && park.noteEn, name);
  }
  for (const banned of ['Waiwhakareke', 'Miropiko', 'Cemetery']) assert.ok(!data.parks.some(p => p.name.includes(banned)), banned);
});

test('every pick and ban has an official source, and the wording rules hold', () => {
  const official = /^https:\/\/(hamilton\.govt\.nz|www\.waikatodistrict\.govt\.nz)\//;
  for (const p of data.picks) {
    assert.ok(p.sources.length && p.sources.every(s => official.test(s)), p.id);
    for (const key of ['name', 'zh', 'area', 'address', 'labelZh', 'labelEn', 'introZh', 'introEn', 'noteZh', 'noteEn', 'url']) assert.ok(p[key], p.id + ' ' + key);
  }
  for (const n of data.noGo) assert.match(n.source, official, n.zh);
  assert.doesNotMatch(JSON.stringify(data), /放绳区/);
  assert.match(data.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
});

test('page renders in both languages with rules, set times and bans', () => {
  const zh = render('zh'), en = render('en');
  for (const p of data.picks) { assert.ok(zh.includes('data-directory-id="' + p.id + '"'), p.id); assert.ok(zh.includes(p.noteZh), p.id); assert.ok(en.includes(p.noteEn), p.id); }
  for (const p of data.parks) assert.ok(zh.includes('data-dog-park="' + p.name + '"'), p.name);
  assert.ok(zh.includes('平日 16:00–22:00、周末 8:00–17:00 须牵绳'));
  assert.ok(en.includes('on lead 4pm–10pm on weekdays and 8am–5pm at weekends'));
  assert.ok(zh.includes('这些地方别带狗')); assert.ok(en.includes('Leave the dog at home'));
  assert.ok(zh.includes('免牵引绳区域'));
  assert.ok(zh.includes(data.checkedAt) && en.includes(data.checkedAt));
  for (const banned of data.noGo) { assert.ok(zh.includes(banned.zh), banned.zh); assert.ok(en.includes(banned.en), banned.en); }
});

test('big cards like 日常好去处: photo on top, the rule on the card, details in a dialog', () => {
  const zh = render('zh');
  assert.ok(zh.includes('class="hl-spot-grid" data-accent="living" data-classic=""'));
  assert.equal((zh.match(/class="hl-dogs-rule"/g) || []).length, data.picks.length);
  assert.equal((zh.match(/<button type="button" class="hl-spot-cta/g) || []).length, data.picks.length);
  assert.equal((zh.match(/<a class="hl-spot-address"/g) || []).length, data.picks.length);
  assert.ok(zh.includes('<span class="hl-spot-pill">全围栏可松绳 · Forest Lake</span>'));
});

test('photos exist, carry author and licence, and say so when they show somewhere nearby', () => {
  const fs = require('node:fs');
  const { DOG_PICKS } = load(`export { DOG_PICKS } from './src/DogWalks';`);
  const shown = DOG_PICKS.filter(p => p.photo);
  assert.equal(shown.length, 14);
  // The live site serves the repository root, and the build does not copy photos there.
  for (const p of shown) { assert.ok(fs.existsSync('public/photos/' + p.photo), p.photo); assert.ok(fs.existsSync('../photos/' + p.photo), 'root ' + p.photo); assert.ok(p.photoAlt && p.photoAltEn, p.id); }
  // Frank's own photos need no credit line.
  const own = ['dogs-claudelands', 'dogs-tamahere'];
  for (const p of data.picks.filter(p => p.photo && !own.includes(p.id))) for (const key of ['photoCredit', 'photoLicense', 'photoLicenseUrl', 'photoSource']) assert.ok(p[key], p.id + ' ' + key);
  for (const id of ['dogs-pukete', 'dogs-horotiu', 'dogs-ngaruawahia', 'dogs-aroaro']) { const p = data.picks.find(x => x.id === id); assert.ok(p.photoNoteZh && p.photoNoteEn, id); }
});

test('no filter is ever empty', () => {
  const { DOG_FILTERS } = load(`export { DOG_FILTERS } from './src/DogWalks';`);
  assert.equal(DOG_FILTERS.length, 6);
  for (const [id] of DOG_FILTERS) if (id !== 'every') assert.ok(data.picks.some(p => p.groups.includes(id)), id);
});

test('route, search and static page text lead to the page', async () => {
  const { href, PAGES, readRoute } = await import('../src/site-routes.mjs');
  assert.equal(href('living', 'dogs'), '/living/dogs/');
  assert.equal(readRoute('/living/dogs/').tab, 'dogs');
  assert.ok(PAGES.some(p => p.path === '/living/dogs/' && !p.noindex));
  const { resolveSearch } = load(`export { resolveSearch } from './src/search';`);
  for (const q of ['遛狗', '狗公园', '遛狗好去处', 'dog park', 'dog walks', 'off-leash']) assert.equal(resolveSearch(q), '/living/dogs/', q);
  assert.match(resolveSearch('兽医'), /^\/services\/pets\//);
  assert.match(resolveSearch('遛娃'), /^\/kids\/places\//);
});
