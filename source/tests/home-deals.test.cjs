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
