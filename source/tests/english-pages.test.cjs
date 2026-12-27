// English pages at their own /en/ addresses (Frank 2026-12-27).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),CJK=/[\u3400-\u9fff]/;
const load=async()=>({...await import('../src/site-routes.mjs'),...await import('../src/site-lang.mjs'),...await import('../src/river-talk.mjs')});

test('every English page is built in English and points at its Chinese twin',async()=>{
  const {EN_PAGES}=await load();
  const sitemap=fs.readFileSync(path.join(root,'dist/sitemap.xml'),'utf8');
  for(const page of EN_PAGES){
    const zhUrl='https://hamiltonlocal.nz'+page.path,enUrl='https://hamiltonlocal.nz/en'+page.path;
    const html=fs.readFileSync(path.join(root,'dist/en',page.path,'index.html'),'utf8');
    const twin=fs.readFileSync(path.join(root,'dist',page.path,'index.html'),'utf8');
    assert.equal(html,fs.readFileSync(path.join(root,'../en',page.path,'index.html'),'utf8'),'deployed copy matches the build');
    assert.ok(html.includes('<html lang="en-NZ">')&&html.includes('<link rel="canonical" href="'+enUrl+'">'),page.path);
    assert.ok(twin.includes('<html lang="zh-CN">')&&twin.includes('<link rel="canonical" href="'+zhUrl+'">'),page.path);
    for(const doc of [html,twin])for(const [code,url] of [['zh-Hans',zhUrl],['en',enUrl],['x-default',zhUrl]])
      assert.ok(doc.includes('<link rel="alternate" hreflang="'+code+'" href="'+url+'">'),page.path+' '+code);
    assert.ok(sitemap.includes('<loc>'+enUrl+'</loc>'),page.path);
    assert.ok(!CJK.test(html.match(/<title>(.*?)<\/title>/)[1]+html.match(/<meta name="description" content="([^"]+)"/)[1]),page.path);
    assert.ok(!CJK.test(html.slice(html.indexOf('<body>'))),page.path+' has no Chinese in its text');
  }
  for(const p of ['whatson','kids/map','kids/places','living/places'])assert.match(fs.readFileSync(path.join(root,'dist/en',p,'index.html'),'utf8'),/<div class="hl-static">/,p);
});

test('pages closed to search, seasonal deals and Chinese-only long reads have no English address',async()=>{
  const {PAGES,EN_PAGES,renderDocument}=await load();
  const paths=EN_PAGES.map(p=>p.path),template=fs.readFileSync(path.join(root,'index.html'),'utf8');
  for(const p of ['/search/','/services/trades/','/living/festive/','/living/boxing-day/','/talk/hamilton-rent-by-suburb/']){
    assert.ok(!paths.includes(p),p);
    assert.ok(!renderDocument(template,PAGES.find(page=>page.path===p)).includes('hreflang'),p);
  }
});

test('addresses and links follow the language on screen',async()=>{
  const {href,talkHref,talkIdFromPath,normalizeLocation,readRoute,localPath,setSiteLang}=await load();
  assert.deepEqual(readRoute('/en/kids/map/'),readRoute('/kids/map/'));
  assert.equal(readRoute('/en/').route,'home');
  assert.equal(talkIdFromPath('/en/talk/festive-free-parking/'),'festive-free-parking');
  assert.equal(localPath('/en/tools/bins/?q=x#a','zh'),'/tools/bins/?q=x#a');
  try{
    setSiteLang('en');
    assert.equal(href('home'),'/en/');
    assert.equal(href('living','places','lake'),'/en/living/places/?q=lake');
    assert.equal(href('travel'),'/en/travel/auckland/');
    assert.equal(href('living','festive'),'/living/festive/');
    assert.equal(talkHref('festive-free-parking'),'/en/talk/festive-free-parking/');
    assert.equal(talkHref('hamilton-rent-by-suburb'),'/talk/hamilton-rent-by-suburb/');
    assert.equal(normalizeLocation({pathname:'/whatson/',search:'?tab=markets'}),'/en/whatson/markets/');
    assert.equal(normalizeLocation({pathname:'/en/talk/hamilton-rent-by-suburb/'}),'/talk/hamilton-rent-by-suburb/');
    assert.equal(normalizeLocation({pathname:'/en/nothing/'}),'/en/nothing/');
  }finally{setSiteLang('zh');}
  assert.equal(normalizeLocation({pathname:'/en/whatson/'}),'/whatson/');
  assert.equal(href('home'),'/');
});

test('an /en/ link opens in English for everyone and offers Chinese to Chinese readers',async()=>{
  const {pickLang}=await load();
  const at=o=>pickLang({pathname:'/en/whatson/',...o});
  assert.deepEqual(at({languages:['en-NZ']}),{lang:'en',offer:false,keepSaved:false});
  assert.deepEqual(at({languages:['zh-CN']}),{lang:'en',offer:true,keepSaved:true});
  assert.deepEqual(at({languages:['en-NZ'],stored:'zh'}),{lang:'en',offer:true,keepSaved:true});
  assert.deepEqual(at({languages:['zh-CN'],stored:'en'}),{lang:'en',offer:false,keepSaved:false});
  assert.equal(at({languages:['en-US'],userAgent:'Googlebot/2.1'}).lang,'en');
  assert.equal(at({languages:['zh-CN'],search:'?lang=zh'}).lang,'zh');
  assert.equal(pickLang({pathname:'/',languages:['en-US'],userAgent:'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)'}).lang,'zh');
});

test('market days written in Chinese read as English',async()=>{
  const {marketDayEn,marketHoursEn}=await import('../src/market-days.mjs');
  for(const [zh,en] of [['Every Sunday','Every Sunday'],['每周六','Every Saturday'],['每周四（本季至 12 月中）','Every Thursday'],['夏季每周日','Every Sunday in summer'],
    ['夏令时季（约 10 月–3 月）每周四下午','Every Thursday afternoon during daylight saving'],['每月第二个周日（下次 12 月 13 日）','Second Sunday of the month'],
    ['每月第一个周六（1 月除外）','First Saturday of the month, except January'],['看情况','See the source for dates']])assert.equal(marketDayEn(zh),en);
  assert.equal(marketHoursEn('08:00–12:00'),'08:00–12:00');
  assert.equal(marketHoursEn('07:30 起，约 5 小时'),'From 07:30, about 5 hours');
  assert.equal(marketHoursEn('待确认（正文写 8:30 至正午）'),'Time unconfirmed');
});
