const {test}=require('node:test');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const model=load('src/bin-model.ts');
const {BinWeek,BinDetails}=load('src/BinGuide.tsx');
const zh=a=>a,en=(a,b)=>b;
const html=(C,props)=>renderToStaticMarkup(React.createElement(C,props));

test('red and yellow alternate, across the year end too',()=>{
  const s=model.settingFrom(3,'2026-12-23','red');
  assert.deepEqual(model.nextCollections('2026-12-23',s,4).map(c=>c.date+c.colour),['2026-12-23red','2026-12-30yellow','2027-01-06red','2027-01-13yellow']);
  assert.equal(model.nextCollections('2026-12-24',s,1)[0].date,'2026-12-30');
  assert.equal(model.nextCollections('2026-12-24',model.settingFrom(3,'2026-12-30','red'),1)[0].colour,'red');
});

test('Friday collections move to Saturday on 25 December and 1 January without changing colour',()=>{
  const s=model.settingFrom(5,'2026-12-25','yellow');
  assert.deepEqual(model.nextCollections('2026-12-24',s,3).map(c=>c.date+c.colour),['2026-12-26yellow','2027-01-02red','2027-01-08yellow']);
  assert.equal(model.nextCollections('2026-12-26',s,1)[0].date,'2026-12-26');
  assert.equal(model.nextCollections('2026-12-27',s,1)[0].date,'2027-01-02');
});

test('saved setting is validated',()=>{
  assert.deepEqual(model.readSetting('{"day":2,"redParity":1}'),{day:2,redParity:1});
  for(const bad of [null,'','x','{}','{"day":6,"redParity":1}','{"day":2,"redParity":3}'])assert.equal(model.readSetting(bad),null);
});

test('page asks when nothing is saved and shows the right bins when it is',()=>{
  const ask=html(BinWeek,{t:zh,today:'2026-12-24',initial:null});
  assert.ok(ask.includes('平时周几收桶')&&!ask.includes('重新选'));
  const s=model.settingFrom(5,'2026-12-25','yellow');
  const out=html(BinWeek,{t:zh,today:'2026-12-24',initial:s});
  assert.ok(out.includes('黄桶周')&&out.includes('玻璃箱')&&out.includes('假期改期')&&out.includes('12月26日'));
  const e=html(BinWeek,{t:en,today:'2026-12-25',initial:s});
  assert.ok(e.includes('Tomorrow')&&e.includes('Yellow week')&&!/[\u4e00-\u9fff]/.test(e));
});

test('holiday notice disappears after the last moved collection',()=>{
  assert.ok(html(BinDetails,{t:zh,today:'2027-01-02'}).includes('圣诞和元旦改期'));
  assert.ok(!html(BinDetails,{t:zh,today:'2027-01-03'}).includes('圣诞和元旦改期'));
});
