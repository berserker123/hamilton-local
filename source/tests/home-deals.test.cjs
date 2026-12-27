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

// 2026-12-28: a Woolworths-only week. A `notice` banner explains it, items without a comparison price show "本周传单特价",
// the mailer's own "was" price counts as a saving, and an emptied group or "先别急" list is left out.
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
async function loadHome(deals){
  const r=await esbuild.build({entryPoints:['src/HomeDeals.tsx'],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent',external:['react','react-dom','lucide-react'],
    plugins:deals?[{name:'deals',setup(b){b.onLoad({filter:/data[\\/]deals\.json$/},()=>({contents:JSON.stringify(deals),loader:'json'}));}}]:[]});
  const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;
}
function onDay(iso,fn){const Real=Date;const fixed=Real.parse(iso+'T10:00:00+13:00');class Fake extends Real{constructor(...a){if(a.length)super(...a);else super(fixed);}static now(){return fixed.getTime();}}global.Date=Fake;try{return fn();}finally{global.Date=Real;}}
const render=(mod,lang)=>renderToStaticMarkup(React.createElement(mod.HomeDeals,{t:(a,b)=>lang==='zh'?a:b,lang}));

test('a mailer "was" price shows the saving, and an item with no comparison price has none',()=>{
  assert.equal(saving({price:7.99,vsZh:'传单原价',vsEn:'Mailer was',vs:13.6}),5.61);
  assert.equal(saving({price:5.99}),null);
  assert.equal(saving({price:3.99,vsZh:'特价前',vsEn:'Was',vs:4.49}),0.5);
  assert.equal(saving({price:5.99,vsZh:'传单原价',vs:5.99}),null);
});

test('this week shows Woolworths, The Warehouse and FreshChoice, with the offline notice and no empty 家电家居 tab or 先别急',async ()=>{
  assert.equal(DEALS.from,'2026-12-28');assert.equal(DEALS.to,'2027-01-03');
  const buy=DEALS.groups[0].buy;
  assert.deepEqual(buy.slice(0,44).map(d=>d.store),Array(44).fill('Woolworths'));
  for(const d of buy.slice(0,44)){
    assert.equal(d.url,'https://www.woolworths.co.nz/#view=catalogue2&saleId=14482',d.zh);
    if(d.vs!=null){assert.equal(d.vsZh,'传单原价',d.zh);assert.ok(d.vs>d.price,d.zh);}
  }
  const stores=new Set(buy.map(d=>d.store));
  assert.deepEqual([...stores].sort(),['FreshChoice','The Warehouse','Woolworths']);
  for(const d of buy.slice(44)){
    assert.ok(d.store==='The Warehouse'||d.store==='FreshChoice',d.zh);
    const host=d.store==='The Warehouse'?'https://www.thewarehouse.co.nz/p/':'https://bormanroad.store.freshchoice.co.nz/lines/';
    assert.ok(d.url.startsWith(host),d.zh);
    if(d.store==='FreshChoice'){assert.equal(d.vsZh,'特价前',d.zh);assert.ok(d.vs>d.price,d.zh);}
    if(d.vs!=null)assert.ok(d.vs>d.price,d.zh);
  }
  assert.match(DEALS.notice.zh,/The Warehouse/);
  assert.match(DEALS.notice.zh,/FreshChoice/);
  assert.match(DEALS.notice.zh,/PAK'nSAVE 和 New World/);
  const mod=await loadHome();
  const zh=onDay('2026-12-28',()=>render(mod,'zh'));
  assert.match(zh,/data-testid="deals-notice"/);
  assert.ok(zh.includes(DEALS.notice.zh.replace(/'/g,'&#x27;')));
  assert.match(zh,/hl-deals-cards/);
  assert.doesNotMatch(zh,/家电家居|先别急|hl-deals-wait|\$NaN|\$undefined|deals-pause/);
  assert.doesNotMatch(zh,/PAK'nSAVE 卖|New World 卖/);
  for(const c of ['肉类','蔬果','冷藏冷冻','零食饮料','米面调料','日用'])assert.ok(zh.includes(c),c);
  const noVs=buy.slice(0,8).filter(d=>d.vs==null).length;
  assert.equal((zh.match(/本周传单特价/g)||[]).length,noVs,'first screen shows the mailer-special label for items without a comparison price');
  assert.doesNotMatch(zh,/传单原价<\/span><span>\$(0|NaN)/);
  const en=onDay('2026-12-28',()=>render(mod,'en'));
  assert.ok(en.includes(DEALS.notice.en.replace(/'/g,'&#x27;')));
  assert.doesNotMatch(en,/Home and tech|Hold off/);
});

test('after the week ends the section hides, unless a pauseNotice keeps the heading with a pause card and no prices',async ()=>{
  const mod=await loadHome();
  assert.equal(onDay('2027-01-04',()=>render(mod,'zh')),'');
  const paused={...DEALS,pauseNotice:{zhTitle:'本周比价暂停更新',zhBody:'说明',enTitle:'Weekly price check paused',enBody:'Note',updated:'2027-01-04'}};
  const pausedMod=await loadHome(paused);
  const html=onDay('2027-01-04',()=>render(pausedMod,'zh'));
  assert.match(html,/data-testid="deals-pause"/);
  assert.match(html,/<h2>屯里比价<\/h2>/);
  assert.doesNotMatch(html,/hl-deals-cards|\$\d/);
  assert.match(onDay('2026-12-30',()=>render(pausedMod,'zh')),/hl-deals-cards/,'a current week still shows cards even if a pause notice is left in');
});

test('an emptied first group never opens as a blank tab',async ()=>{
  const {firstLiveGroup}=await loadHome();
  assert.equal(firstLiveGroup([0,5]),1);
  assert.equal(firstLiveGroup([3,0]),0);
  assert.equal(firstLiveGroup([0,0]),0);
});
