const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const data=require('../src/data/river-talk.json');
const model=()=>import('../src/river-talk.mjs');
const at=(date,time='12:00:00')=>Date.parse(`${date}T${time}+13:00`);

test('boards keep the approved names in order',()=>{
  assert.deepEqual(data.boards.map(b=>b.zh),['市政大白话','生活小妙招','人生通关攻略','抠门研究所']);
});

test('every article follows the template and cites an https source',()=>{
  const boards=new Set(data.boards.map(b=>b.id));
  const required=['titleZh','titleEn','answerZh','answerEn','whoZh','whoEn','checked','published','validUntil'];
  for(const a of data.articles){
    assert.ok(boards.has(a.board),a.id);
    for(const key of required)assert.ok(a[key],a.id+' '+key);
    if(a.format==='long')continue; // long reads are checked in their own test below
    assert.equal(a.factsZh.length,a.factsEn.length,a.id);
    assert.equal(a.actionsZh.length,a.actionsEn.length,a.id);
    assert.ok(a.sources.length>0&&a.sources.every(s=>s.url.startsWith('https://')),a.id);
    assert.ok(a.validUntil>=a.checked,a.id);
  }
});

test('content expires after its last day in New Zealand time',async()=>{
  const {activeAlerts,activeArticles}=await model();
  const parking=data.alerts.find(a=>a.id==='parking-nov-28');
  assert.ok(activeAlerts({alerts:[parking]},at('2026-11-28','23:59:00')).length===1);
  assert.equal(activeAlerts({alerts:[parking]},at('2026-11-29','00:01:00')).length,0);
  const article=data.articles.find(a=>a.id==='fairfield-wastewater-tanks');
  assert.equal(activeArticles({articles:[article]},at(article.validUntil,'23:59:00')).length,1);
  assert.equal(activeArticles({articles:[article]},at('2026-12-12','00:01:00')).length,0);
});

test('at most three alerts show, soonest first',async()=>{
  const {activeAlerts,ALERT_LIMIT}=await model();
  const many=['2026-12-04','2026-12-01','2026-12-03','2026-12-02'].map((until,i)=>({id:String(i),until}));
  assert.deepEqual(activeAlerts({alerts:many},at('2026-11-23')).map(a=>a.until),['2026-12-01','2026-12-02','2026-12-03']);
  assert.equal(ALERT_LIMIT,3);
});

test('talk pages are real routes and old news links still work',async()=>{
  const {PAGES,readRoute}=await import('../src/site-routes.mjs');
  const {talkHref,isReleased}=await model();
  assert.deepEqual(readRoute('/talk/'),{route:'talk',tab:'',q:'',at:''});
  for(const a of data.articles.filter(a=>isReleased(a))){
    assert.ok(PAGES.some(p=>p.path===talkHref(a.id)),a.id);
    assert.equal(readRoute(talkHref(a.id)).route,'talk');
  }
  assert.equal(readRoute('/news/').route,'talk');
  assert.equal(readRoute('/news/old-story/').route,'talk');
});

test('internal links in the column point at real pages',async()=>{
  const {PAGES}=await import('../src/site-routes.mjs');
  const links=[...data.alerts.map(a=>a.href),...data.articles.map(a=>a.cta&&a.cta.href)].filter(h=>h&&h.startsWith('/'));
  for(const link of links)assert.ok(PAGES.some(p=>p.path===link),link);
});

test('licence total quoted in Level 1 matches the arrival checklist',()=>{
  const licence=require('../src/data/student-arrival.json').find(item=>item.id==='licence');
  const total=licence.stepsZh.join(' ').match(/= (\d+\.\d{2}) 纽币/)[1];
  const article=data.articles.find(a=>a.id==='level-1-just-landed');
  assert.ok(article.factsZh.some(f=>f.includes(total+' 纽币')));
  assert.ok(article.factsEn.some(f=>f.includes('NZ$'+total)));
});

test('site search finds column articles and the column itself',()=>{
  const esbuild=require('esbuild');
  const built=esbuild.buildSync({entryPoints:['src/search.ts'],bundle:true,platform:'node',format:'cjs',write:false});
  const mod={exports:{}};new Function('module','exports','require',built.outputFiles[0].text)(mod,mod.exports,require);
  const search=mod.exports;
  const ids=q=>search.searchMatches(q).map(m=>m.id);
  const active=id=>{const a=data.articles.find(x=>x.id===id);return Date.now()<=Date.parse(a.validUntil+'T23:59:59+13:00');};
  if(active('fairfield-wastewater-tanks'))assert.ok(ids('污水').includes('talk-fairfield-wastewater-tanks'));
  if(active('festive-free-parking')){assert.ok(ids('免费停车').includes('talk-festive-free-parking'));assert.equal(search.resolveSearch('免费停车'),'/search/?q='+encodeURIComponent('免费停车'));}
  for(const q of ['屯里二三事','Tron Talk','市政大白话','抠门研究所','快讯'])assert.equal(search.resolveSearch(q),'/talk/');
  assert.deepEqual(ids('水'),[]);
});

test('the daily briefing is gone from the site',()=>{
  for(const file of ['src/Briefing.tsx','src/News.tsx','src/briefing-model.ts','src/data/briefing.json','scripts/sync-briefing.mjs'])assert.ok(!fs.existsSync(file),file);
  const app=fs.readFileSync('src/App.tsx','utf8');
  assert.ok(!app.includes('每日快讯'));
  assert.ok(!fs.readFileSync('src/subscribe-model.ts','utf8').includes('briefing'));
});

test('every article and news item carries a known topic and a dated https source',async()=>{
  const {TALK_TOPICS}=await model();
  const topics=new Set(TALK_TOPICS.map(x=>x.id));
  assert.deepEqual(TALK_TOPICS.map(x=>x.zh),['钱袋子','出门在外','带娃日常','身子骨']);
  for(const item of [...data.articles,...data.news]){
    assert.ok(item.topics.length&&item.topics.every(x=>topics.has(x)),item.id);
  }
  for(const n of data.news){
    for(const key of ['titleZh','titleEn','bodyZh','bodyEn','takeZh','takeEn','source','date','until'])assert.ok(n[key],n.id+' '+key);
    assert.match(n.url,/^https:/);
    assert.ok(n.until>=n.date,n.id);
    assert.doesNotMatch(n.bodyZh+n.takeZh,/条评论|网友热议/);
  }
});

test('the storytelling article keeps the parent in charge',()=>{
  const a=data.articles.find(x=>x.id==='ai-storytelling-10-minutes');
  assert.match(a.noteZh,/13 岁/);
  assert.match(a.noteZh,/不保证/);
  assert.ok(a.topics.includes('kids'));
  assert.match(a.prompts[0].text,/I am the parent and the only person using this account/);
  assert.match(a.prompts[0].text,/Never ask for real names/);
  assert.doesNotMatch(JSON.stringify(a),/Gakku|皮卡丘|奥特曼/);
});

test('bed guide finds close sizes and flags fitted sheets that will be tight',async()=>{
  const {NZ_BEDS,CN_BEDS,closestBed,beddingFit}=await import('../src/bed-sizes.mjs');
  const queen=NZ_BEDS.find(b=>b.id==='nz-queen');
  const cn=closestBed(queen,CN_BEDS);
  assert.equal(cn.id,'cn-150-200');
  assert.equal(beddingFit(queen,cn).level,'tight');
  assert.equal(beddingFit(cn,queen).level,'loose');
  assert.equal(beddingFit(queen,queen).level,'same');
  assert.equal(beddingFit(NZ_BEDS.find(b=>b.id==='nz-king'),CN_BEDS.find(b=>b.id==='cn-180-200')).level,'different');
});

test('home shortcuts are the four Frank kept (2026-12-01); bed sizes stay on the tools page',async()=>{
  const tools=fs.readFileSync('src/PracticalTools.tsx','utf8');
  const block=tools.slice(tools.indexOf('const SHORTCUTS'),tools.indexOf('] as const;',tools.indexOf('const SHORTCUTS')));
  assert.deepEqual([...block.matchAll(/at:'([^']+)'/g)].map(m=>m[1]),['tool-pay','tool-checklist','urgent-clinics','tool-find-school']);
  const {AT_IDS}=await import('../src/site-routes.mjs');
  assert.ok(AT_IDS.has('tool-beds'));
});

test('homepage shows six cards, newest news first, and refills when items expire',async()=>{
  const {homeFeed,HOME_CARD_LIMIT}=await model();
  assert.equal(HOME_CARD_LIMIT,6);
  // Content as it stood on 2026-12-10 (later articles would otherwise lead as the newest).
  const asOf={...data,articles:data.articles.filter(a=>a.published<='2026-12-10'),news:data.news.filter(n=>n.date<='2026-12-08')};
  const cards=homeFeed(asOf,at('2026-12-10'));
  assert.equal(cards.length,6);
  assert.ok(cards.some(c=>c.item.id==='waikato-economy-dec'),'newest news is on the homepage');
  // Since 2026-12-09 the banner holds up to five articles, so the cards are mostly short news; none repeats the banner.
  const {bannerArticles}=await model();
  const inBanner=new Set(bannerArticles(asOf,at('2026-12-10')).map(a=>a.id));
  assert.ok(cards.some(c=>c.kind==='news')&&cards.every(c=>!inBanner.has(c.item.id)));
  const later=homeFeed(data,at('2027-03-01'));
  assert.ok(!later.some(c=>c.item.id==='waikato-economy-dec'));
});

test('Tron Talk is reached from the homepage, not the top navigation (Frank 2026-11-29), and unit converter leaves the shortcuts',()=>{
  const app=fs.readFileSync('src/App.tsx','utf8');
  assert.match(app,/const NAV_ITEMS = SECTIONS;/);
  assert.doesNotMatch(app,/NAV_ITEMS = \[[^\]]*'talk'/);
  assert.ok(app.includes('<TalkFeatureBanner t={t} />'), 'the feature banner is the homepage way into Tron Talk (Frank 2026-12-01)');
  assert.equal(app.split("{NAV_ITEMS.map(s =>").length-1,2);
  assert.doesNotMatch(fs.readFileSync('src/PracticalTools.tsx','utf8'),/at:'tool-units'/);
});

test('long reads have a body, a cover on disk and sources, and the packed JSON is current',async()=>{
  const {packLongReads,LONG_JSON}=await import('../src/talk-long.mjs');
  assert.equal(fs.readFileSync(LONG_JSON,'utf8'),packLongReads(),'run node src/talk-long.mjs');
  const bodies=JSON.parse(fs.readFileSync(LONG_JSON,'utf8'));
  for(const a of data.articles.filter(a=>a.format==='long')){
    assert.ok(bodies[a.id]&&bodies[a.id].length>500,a.id+' body');
    assert.ok(a.cover&&fs.existsSync(require('node:path').join(__dirname,'..','public',a.cover)),a.id+' cover');
    assert.ok(a.sources.length>0&&a.sources.every(s=>s.url.startsWith('https://')),a.id);
    assert.ok(a.validUntil>=a.checked,a.id);
  }
});

test('internal links inside long reads point at real pages',async()=>{
  const {releasedLinks}=await model();
  const {PAGES}=await import('../src/site-routes.mjs');
  const bodies=require('../src/data/talk-long.json');
  for(const [id,body] of Object.entries(bodies)){
    for(const m of releasedLinks(body,data).matchAll(/\]\((\/[^)\s]*)\)/g))assert.ok(PAGES.some(p=>p.path===m[1]),id+' -> '+m[1]);
  }
});

test('featured long reads lead, then stay out of the homepage cards',async()=>{
  const {featuredArticles,homeFeed,FEATURED_LIMIT}=await model();
  const now=at('2026-12-02');
  const featured=featuredArticles(data,now);
  assert.ok(featured.length>0&&featured.length<=FEATURED_LIMIT);
  assert.deepEqual(featured.map(a=>a.featured),[...featured.map(a=>a.featured)].sort((x,y)=>x-y));
  const ids=new Set(featured.map(a=>a.id));
  assert.ok(homeFeed(data,now).every(card=>!ids.has(card.item.id)));
  assert.equal(featuredArticles(data,at('2028-01-01')).length,0,'expired features drop out');
});

test('long reads share their own cover image',async()=>{
  const {PAGES}=await import('../src/site-routes.mjs');
  const {talkHref}=await model();
  const {isReleased}=await model();
  for(const a of data.articles.filter(a=>a.cover&&isReleased(a))){
    assert.equal(PAGES.find(p=>p.path===talkHref(a.id)).ogImage,a.cover,a.id);
  }
});

test('drafts get no page, card, search hit or feed entry',async()=>{
  const {activeArticles,featuredArticles,homeFeed,talkHref}=await model();
  const {PAGES}=await import('../src/site-routes.mjs');
  const fake={...data,articles:[{...data.articles[0],id:'secret-draft',draft:true,featured:1,validUntil:'2099-01-01'},...data.articles]};
  const now=at('2026-12-02');
  assert.ok(!activeArticles(fake,now).some(a=>a.id==='secret-draft'));
  assert.ok(!featuredArticles(fake,now).some(a=>a.id==='secret-draft'));
  assert.ok(!homeFeed(fake,now).some(c=>c.item.id==='secret-draft'));
  const drafts=require('../src/data/river-talk-drafts.json').articles;
  const bodies=require('../src/data/talk-long.json');
  for(const a of drafts){
    assert.ok(a.draft,a.id+' is marked draft');
    assert.ok(!data.articles.some(x=>x.id===a.id),a.id+' not in the released list');
    assert.ok(!PAGES.some(p=>p.path===talkHref(a.id)),a.id+' has no page');
    assert.ok(!(a.id in bodies),a.id+' text stays out of the bundle');
  }
});

test('the homepage banner shows up to five articles, featured first (Frank 2026-12-09), and they stay out of the cards',async()=>{
  const {bannerArticles,featuredArticles,activeArticles,homeFeed,BANNER_LIMIT}=await model();
  const now=at('2026-12-09');
  const banner=bannerArticles(data,now), featured=featuredArticles(data,now);
  assert.equal(BANNER_LIMIT,5);
  assert.equal(banner.length,Math.min(BANNER_LIMIT,activeArticles(data,now).length));
  // Frank 2026-12-12: newest first, the featured long read second to last.
  if(banner.length===BANNER_LIMIT)assert.deepEqual(banner.slice(BANNER_LIMIT-1-featured.length,BANNER_LIMIT-1),featured,'featured second to last');
  assert.equal(new Set(banner.map(a=>a.id)).size,banner.length,'no repeats');
  const fids=new Set(featured.map(a=>a.id)), rest=banner.filter(a=>!fids.has(a.id)), rank=a=>a.home??Number.MAX_SAFE_INTEGER;
  // Frank 2026-12-12: newest first, so new articles reach the banner; hand-picked breaks ties.
  for(let i=1;i<rest.length;i++)assert.ok(rest[i-1].published>rest[i].published||(rest[i-1].published===rest[i].published&&rank(rest[i-1])<=rank(rest[i])),'newest, then hand-picked');
  const ids=new Set(banner.map(a=>a.id));
  assert.ok(homeFeed(data,now).every(card=>!ids.has(card.item.id)),'no article twice on the homepage');
  const noFeature={...data,articles:data.articles.map(({featured,...a})=>a)};
  assert.ok(bannerArticles(noFeature,now).length>=1,'still shows articles with nothing featured');
});

test('follow-up boxes use a real QR file, and a WeChat group code is dated (it lasts 7 days)',async()=>{
  const {isCurrent}=await model();
  const path=require('node:path');
  for(const a of data.articles.filter(a=>a.followUp)){
    const f=a.followUp;
    assert.ok(f.titleZh&&f.textZh&&f.hintZh,a.id);
    if(f.groupQr){
      assert.match(f.groupQrUntil||'',/^\d{4}-\d{2}-\d{2}$/,a.id+' group code needs an end date');
      assert.ok(fs.existsSync(path.join(__dirname,'..','public',f.groupQr.replace(/^\.\//,''))),a.id+' group QR file');
      assert.ok(fs.existsSync(path.join(__dirname,'..','..',f.groupQr.replace(/^\.\//,''))),a.id+' group QR deployed at the site root');
      assert.equal(isCurrent(f.groupQrUntil,at(f.groupQrUntil,'23:59:00')),true);
      assert.equal(isCurrent(f.groupQrUntil,at('2026-12-09','00:01:00')),false,'falls back to the personal code after the end date');
    }
  }
});

test('new-arrival article does not direct general migrants into the student checklist',()=>{
 const a=data.articles.find(a=>a.id==='level-1-just-landed');assert.equal(a.cta,undefined);
 assert.ok(!a.actionsZh.some(x=>x.includes('清单')));assert.ok(!a.actionsEn.some(x=>x.includes('checklist')));
});

test('scheduled articles (future published date) stay hidden until their day in New Zealand',async()=>{
  const {isReleased,activeArticles,bannerArticles,bannerSeason,talkHref}=await model();
  const {PAGES,renderSitemap}=await import('../src/site-routes.mjs');
  const {buildAppData}=await import('../src/app-data.mjs');
  const a={id:'x',published:'2027-01-13'};
  assert.equal(isReleased(a,at('2027-01-12','23:59:00')),false);
  assert.equal(isReleased(a,at('2027-01-13','00:01:00')),true);
  assert.equal(isReleased({...a,draft:true},at('2027-02-01')),false);
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Pacific/Auckland'}).format(new Date());
  const later=data.articles.filter(x=>x.published>today);
  const app=buildAppData(require('node:path').join(__dirname,'..','src'));
  for(const x of later){
    assert.ok(!PAGES.some(p=>p.path===talkHref(x.id)),x.id+' has no page yet');
    assert.ok(!renderSitemap().includes(talkHref(x.id)),x.id+' not in sitemap yet');
    assert.ok(!app.talk.articles.some(y=>y.id===x.id),x.id+' not in app data yet');
    assert.ok(!activeArticles(data).some(y=>y.id===x.id),x.id+' not listed yet');
    const day=at(x.published,'08:00:00');
    assert.ok(activeArticles(data,day).some(y=>y.id===x.id),x.id+' listed on its day');
    // During a season (Frank 2026-12-22) the homepage section holds only that season's articles.
    const season=bannerSeason(data,day);
    if(!season||season.id===x.id||season.with.includes(x.id))assert.ok(bannerArticles(data,day).some(y=>y.id===x.id),x.id+' in the banner on its day');
  }
});

test('the student season guide leads the banner, links only to released articles and steps back after its pin',async()=>{
  const {bannerArticles,featuredArticles,guideFor,releasedLinks,talkIdFromPath}=await model();
  const {PAGES}=await import('../src/site-routes.mjs');
  const bodies=JSON.parse(fs.readFileSync('src/data/talk-long.json','utf8'));
  const id='hamilton-student-start-2027', guide=data.articles.find(a=>a.id===id);
  const links=now=>[...releasedLinks(bodies[id],data,at(now)).matchAll(/\]\((\/[^)]+)\)/g)].map(m=>m[1]);
  const late=['/talk/hamilton-student-discounts-2027/','/talk/hamilton-student-transport/'];
  assert.ok(late.every(l=>!links('2026-12-29').includes(l)),'scheduled articles are not linked early');
  assert.ok(late.every(l=>links('2027-01-30').includes(l)),'and appear on their day');
  for(const l of links('2027-01-30')){
    const talk=talkIdFromPath(l);
    assert.ok(talk?data.articles.some(a=>a.id===talk):PAGES.some(p=>p.path===l),l+' exists');
  }
  assert.equal(bannerArticles(data,at('2027-02-01'))[0].id,id);
  assert.equal(featuredArticles(data,at('2027-02-01'))[0].id,id);
  assert.equal(guideFor(data.articles.find(a=>a.id==='hamilton-rent-by-suburb'),data,bodies,at('2027-02-01')).id,id);
  assert.equal(guideFor(guide,data,bodies,at('2027-02-01')),undefined);
  assert.notEqual(bannerArticles(data,at('2027-04-01'))[0].id,id);
});

test('the 12 student articles come out in two batches of six, 30 December and 11 January, in 最新文章 and never in place of the homepage four (Frank 2026-12-28)',async()=>{
  const {activeArticles,bannerArticles,seasonLatest}=await model();
  assert.deepEqual(seasonLatest(data,at('2027-03-08')),[],'gone when the season ends');
  const four=bannerArticles(data,at('2026-12-29')).map(a=>a.id);
  assert.deepEqual([...four].sort(),['convert-overseas-driver-licence-nz','hamilton-rent-by-suburb','hamilton-student-start-2027','nz-student-part-time-work']);
  for(const day of ['2026-12-30','2027-01-11']){
    const out=data.articles.filter(a=>a.published===day).map(a=>a.id);
    assert.equal(out.length,6,day);
    assert.ok(out.every(id=>activeArticles(data,at(day)).some(a=>a.id===id)),day);
    assert.deepEqual(bannerArticles(data,at(day)).map(a=>a.id),four,day);
    const latest=seasonLatest(data,at(day)).map(a=>a.id);
    assert.deepEqual(latest.slice(0,6).sort(),[...out].sort(),day+' lead the 最新文章 row');
    assert.ok(latest.length<=10&&latest.every(id=>!four.includes(id)),day);
  }
});

test('an article with pinFrom is readable early but stays off the homepage until that day',async()=>{
  const {activeArticles,bannerArticles,bannerSeason,featuredArticles,homeFeed}=await model();
  const live=JSON.parse(fs.readFileSync('src/data/river-talk.json','utf8'));
  const id='hamilton-student-start-2027', guide=live.articles.find(a=>a.id===id);
  assert.equal(guide.pinFrom,'2026-12-25','the student guide leads the homepage from Christmas Day (Frank)');
  const data={...live,articles:live.articles.map(a=>a.id===id?{...a,pinFrom:'2027-01-04'}:a)};
  for(const now of [at(guide.published),at('2027-01-03','23:59:00')]){
    assert.ok(activeArticles(data,now).some(a=>a.id===id),'readable in /talk/');
    assert.equal(bannerSeason(data,now),null);
    assert.ok(!bannerArticles(data,now).some(a=>a.id===id));
    assert.ok(!featuredArticles(data,now).some(a=>a.id===id));
    assert.ok(!homeFeed(data,now).some(e=>e.item.id===id));
  }
  assert.equal(bannerArticles(data,at('2027-01-04','00:01:00'))[0].id,id);
});

test('the homepage section becomes 留学生专题 from 25 December to 7 March, then goes back (Frank 2026-12-22, start moved 2026-12-25)',async()=>{
  const {bannerArticles,bannerSeason,activeArticles,BANNER_LIMIT}=await model();
  const id='hamilton-student-start-2027';
  assert.equal(bannerSeason(data,at('2026-12-24','23:59:00')),null);
  for(const day of ['2026-12-25','2027-01-02','2027-01-04','2027-01-09','2027-01-10','2027-01-16','2027-01-30','2027-03-07']){
    const season=bannerSeason(data,at(day)), banner=bannerArticles(data,at(day));
    assert.equal(season.zh,'留学生专题',day);
    assert.equal(season.id,id);
    assert.equal(banner[0].id,id,day+' guide first');
    // Frank 2026-12-28: the section keeps these four; newer articles never replace them.
    assert.equal(banner.length,4,day);
    assert.ok(banner.slice(1).every(a=>season.with.includes(a.id)),day+' season articles only');
  }
  assert.ok(data.articles.find(a=>a.id===id).season.with.every(x=>data.articles.some(a=>a.id===x)),'every listed article exists');
  assert.equal(bannerSeason(data,at('2027-03-08','00:01:00')),null);
  const after=bannerArticles(data,at('2027-03-08'));
  assert.notEqual(after[0].id,id);
  assert.equal(after.length,Math.min(BANNER_LIMIT,activeArticles(data,at('2027-03-08')).length));
});
