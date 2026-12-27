const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
function load(file){const r=esbuild.buildSync({entryPoints:[file],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent'});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const {saving,chainOf,chainsIn}=load('src/deal-model.ts');
const DEALS=require('../src/data/deals.json');

test('a price card says how much is saved only for the same pack at another shop',()=>{
  const deal=(price,vsZh,vs)=>({price,vsZh,vs});
  assert.equal(saving(deal(5.99,'New World \u5356',8.49)),2.5);
  assert.equal(saving(deal(2.99,"PAK'nSAVE",3.69)),0.7);
  assert.equal(saving(deal(5.99,"PAK'nSAVE 18 \u4e2a",10.99)),null);
  assert.equal(saving(deal(9.99,'Woolworths 1.5kg',12)),null);
  assert.equal(saving(deal(58,'\u9ed1\u4e94\u4ef7',69)),null);
  assert.equal(saving(deal(498,'\u8fd1 3 \u4e2a\u6708\u6700\u4f4e',449)),null);
  assert.equal(saving(deal(9,'New World \u5356',8)),null);
  for(const d of DEALS.groups.flatMap(g=>g.buy)){const s=saving(d);if(s!==null)assert.equal(Math.round((d.price+s)*100),Math.round(d.vs*100),d.zh);}
});

test('the shop buttons cover every deal, with New World branches as one shop',()=>{
  for(const g of DEALS.groups){
    const chains=chainsIn(g.buy);
    assert.equal(new Set(chains).size,chains.length);
    assert.ok(g.buy.every(d=>chains.includes(chainOf(d.store))));
  }
  assert.equal(chainOf('New World Rototuna'),'New World');
});

test('homepage article photos exist, belong to real articles and resolve their credit',()=>{
  const {TALK_PHOTOS,talkPhotoCredits}=load('src/talk-photos.ts');
  const ids=new Set(['river-talk.json','river-talk-drafts.json'].flatMap(f=>require('../src/data/'+f).articles.map(a=>a.id)));
  for(const [id,photo] of Object.entries(TALK_PHOTOS)){
    assert.ok(ids.has(id),id);
    assert.ok(fs.existsSync(path.join(__dirname,'../public/photos',photo.file)),photo.file);
    if(photo.credit){const [c]=talkPhotoCredits([id]);assert.ok(c&&c.photoCredit&&c.photoLicense&&c.photoSource.startsWith('https://'),id);}
  }
});

// Paused week (2026-12-28): once `to` has passed, a `pauseNotice` keeps the heading and shows one notice, never last week's prices.
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
async function loadHome(deals){
  const r=await esbuild.build({entryPoints:['src/HomeDeals.tsx'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent',external:['react','react-dom','lucide-react'],
    plugins:deals?[{name:'deals',setup(b){b.onLoad({filter:/data[\\/]deals\.json$/},()=>({contents:JSON.stringify(deals),loader:'json'}));}}]:[]});
  const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;
}
function onDay(iso,fn){const Real=Date;const fixed=Real.parse(iso+'T10:00:00+13:00');class Fake extends Real{constructor(...a){if(a.length)super(...a);else super(fixed);}static now(){return fixed;}}global.Date=Fake;try{return fn();}finally{global.Date=Real;}}
const render=(mod,lang)=>renderToStaticMarkup(React.createElement(mod.HomeDeals,{t:(a,b)=>lang==='zh'?a:b,lang}));
const names=DEALS.groups.flatMap(g=>g.buy.map(d=>d.zh));

test('which view 屯里比价 shows: cards in the week, the pause notice after it only when the data has one',async ()=>{
  const {dealsView}=await loadHome();
  const notice={zhTitle:'x',zhBody:'x',enTitle:'x',enBody:'x'};
  assert.equal(dealsView('2026-12-27','2026-12-27',notice),'cards');
  assert.equal(dealsView('2026-12-28','2026-12-27',notice),'paused');
  assert.equal(dealsView('2026-12-28','2026-12-27',undefined),'hidden');
  assert.equal(dealsView('2027-01-02','2027-01-03',undefined),'cards');
});

test('after the week ends, the pause notice shows under the 屯里比价 heading without any expired price',async ()=>{
  assert.ok(DEALS.pauseNotice,'deals.json carries this week\'s pause notice');
  const mod=await loadHome();
  const zh=onDay('2026-12-28',()=>render(mod,'zh'));
  assert.match(zh,/data-testid="home-deals"/);
  assert.match(zh,/<h2>屯里比价<\/h2>/);
  assert.match(zh,/本周比价暂停更新/);
  assert.match(zh,/宁缺毋滥/);
  assert.match(zh,/2026-12-28 更新/);
  assert.doesNotMatch(zh,/hl-deal"|hl-deals-cards|\$\d/);
  for(const n of names)assert.ok(!zh.includes(n),n);
  const en=onDay('2026-12-28',()=>render(mod,'en'));
  assert.match(en,/<h2>Tron Prices<\/h2>/);
  assert.match(en,/Weekly price check paused/);
  assert.match(en,/Updated 28 Dec/);
  assert.doesNotMatch(en,/hl-deals-cards/);
});

test('while the week is current the cards render as before, even if a pause notice is still in the data',async ()=>{
  const mod=await loadHome();
  const zh=onDay('2026-12-23',()=>render(mod,'zh'));
  assert.match(zh,/hl-deals-cards/);
  assert.doesNotMatch(zh,/deals-pause/);
  assert.ok(names.some(n=>zh.includes(n)));
});

test('after the week ends with no pause notice, the section hides itself as before',async ()=>{
  const {pauseNotice,...rest}=DEALS;
  const mod=await loadHome(rest);
  assert.equal(onDay('2026-12-28',()=>render(mod,'zh')),'');
  assert.match(onDay('2026-12-23',()=>render(mod,'zh')),/hl-deals-cards/);
});
