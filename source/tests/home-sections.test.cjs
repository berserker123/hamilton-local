const {test}=require('node:test');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
function load(){const result=esbuild.buildSync({entryPoints:['src/HomeSections.tsx'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent',external:['react','lucide-react'],loader:{'.webp':'empty','.css':'empty'}});const m={exports:{}};new Function('module','exports','require',result.outputFiles[0].text)(m,m.exports,require);return m.exports;}

test('homepage blocks without repeats (便民黄页 band added 2026-12-08): lookup inside everyday tools, no stats or scrolling shortcuts (Frank 2026-11-30); Tron Talk shows only as the feature banner (Frank 2026-12-01)',()=>{
  const app=require('fs').readFileSync('src/App.tsx','utf8');
  assert.match(app,/<div id="overview"><TalkFeatureBanner t=\{t\} \/><\/div><CommonTools t=\{t\}><HomeLookup t=\{t\} \/><TravelLink t=\{t\} \/><\/CommonTools><HomeDirectory t=\{t\} cats=\{SERVICE_CATS\} \/><HomeWeek t=\{t\} \/><HomeFood t=\{t\} \/><\/>;/);
  assert.doesNotMatch(app,/BlackFridayBanner/);
  assert.doesNotMatch(app,/RiverTalkHome/);
  assert.doesNotMatch(app,/<GuideStats|<GuideMarquee/);
});

test('homepage week block shows at most six upcoming picks, preferring the ones marked home',()=>{
  const {homeEvents}=load();
  const data=require('../src/events-and-markets.json');
  const start=data.window.start;
  const picks=homeEvents(start);
  assert.ok(picks.length>0 && picks.length<=6);
  const marked=data.events_this_week.filter(e=>e.home===true);
  if(marked.length) assert.ok(picks.every(e=>e.home===true));
  for(const e of picks) assert.ok(e.dates.some(d=>d>=start));
  const sorted=[...picks].map(e=>e.dates.find(d=>d>=start));
  assert.deepEqual(sorted,[...sorted].sort());
  assert.equal(homeEvents('2099-01-01').length,0);
});
