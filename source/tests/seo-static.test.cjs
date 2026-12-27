// Search engines get page text and structured data in the static HTML (src/seo-static.mjs).
const test=require('node:test');const assert=require('node:assert');const fs=require('node:fs');const path=require('node:path');
const root=path.join(__dirname,'..');
test('key pages carry readable text and structured data in their static HTML',()=>{
  const read=p=>fs.readFileSync(path.join(root,'dist',p,'index.html'),'utf8');
  const guide=read('talk/hamilton-early-learning-guide');
  assert.match(guide,/<div id="root"><div class="hl-static">/);
  assert.match(guide,/<h1>汉密尔顿幼儿园怎么选/);
  assert.match(guide,/"@type":"Article"/);
  assert.match(guide,/"@type":"BreadcrumbList"/);
  assert.match(guide,/<table>/);
  for(const p of ['living/dining','living/places','tools/checklist','talk'])assert.match(read(p),/<div class="hl-static">/,p);
  // SEO round 1 (2026-12-13): home, grocers, what's on and the lookup intro carry text and one h1 each
  const home=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  for(const [name,html] of [['home',home],['grocers',read('living/grocers')],['whatson',read('whatson')],['lookup',read('tools/lookup')]]){
    assert.match(html,/<div id="root"><div class="hl-static">/,name);
    assert.equal((html.match(/<h1>/g)||[]).length,1,name+' has one h1');
  }
  assert.match(read('living/grocers'),/新宜超市/);
  assert.match(read('tools/lookup'),/<link rel="canonical" href="https:\/\/hamiltonlocal\.nz\/tools\/lookup\/">/);
  // noindex pages and the 404 page stay empty
  assert.match(read('search'),/<div id="root"><\/div>/);
  assert.match(fs.readFileSync(path.join(root,'dist','404.html'),'utf8'),/<div id="root"><\/div>/);
});

test('static text stays hidden while the app loads, and shows when it does not',()=>{
  const read=p=>fs.readFileSync(path.join(root,'dist',p,'index.html'),'utf8');
  for(const p of ['.','living/dining']){
    const html=read(p),head=html.slice(0,html.indexOf('</head>'));
    assert.match(head,/<script>document\.documentElement\.classList\.add\('hl-js'\)<\/script>/,p);
    assert.match(head,/\.hl-js \.hl-static\{animation:hl-static-in 0s linear 6s both!important\}/,p);
    assert.doesNotMatch(html,/<html[^>]*hl-js/,p);
  }
});

test('event links are labelled by who runs the page, and appear in the static text',async()=>{
  const {eventLinkLabel}=await import(require('node:url').pathToFileURL(path.join(root,'src/event-links.mjs')).href);
  const zh=(source_url,source_kind)=>eventLinkLabel({source_url,source_kind}).zh;
  assert.equal(zh('https://www.glowshow.co.nz/glotron','Official GLOtron'),'主办方官网');
  assert.equal(zh('https://www.lovethecentre.co.nz/events/x/'),'主办方官网');
  assert.equal(zh('https://www.eventfinda.co.nz/2026/x','Official organiser listing'),'活动详情');
  assert.equal(zh('https://example.co.nz/x'),'活动详情');
  assert.equal(zh('','') ,'活动详情');
  const events=JSON.parse(fs.readFileSync(path.join(root,'src/events-and-markets.json'),'utf8')).events_this_week;
  const html=fs.readFileSync(path.join(root,'dist/whatson/index.html'),'utf8');
  for(const e of events)assert.ok(html.includes('href="'+e.source_url.replace(/&/g,'&amp;')+'"'),e.id);
});

test('grocers, rents and the school zone lookup link to each other',()=>{
  const read=p=>fs.readFileSync(path.join(root,'dist',p,'index.html'),'utf8');
  const rent='/talk/hamilton-rent-by-suburb/',grocers='/living/grocers/',lookup='/tools/lookup/';
  for(const [page,links] of [[rent,[grocers,lookup]],[grocers,[rent,lookup]],[lookup,[rent,grocers]]])
    for(const link of links)assert.ok(read(page).split('<main>')[1].includes('href="'+link+'"'),page+' -> '+link);
  assert.match(read(grocers),/适合买：.*离怀卡托大学 [\d.]+ 公里/);
  assert.match(read(rent),/更新于 <time/);
});

test('SEO round 2: 5 /en/ pages, 3 new zh prerendered pages, FAQs and /talk/ tool links',()=>{
  const read=p=>fs.readFileSync(path.join(root,'dist',p,'index.html'),'utf8');
  const enPages=['en/living/grocers','en/tools/urgent','en/living/upick','en/living/dining','en/whatson'];
  for(const p of enPages){
    const html=read(p);
    assert.match(html,/<html lang="en-NZ">/,p+' lang');
    assert.match(html,/<div id="root"><div class="hl-static">/,p+' static body');
    assert.equal((html.match(/<h1>/g)||[]).length,1,p+' single h1');
    assert.match(html,/"@type":"BreadcrumbList"/,p+' breadcrumb');
    const title=html.match(/<title>(.*?)<\/title>/)[1];
    assert.doesNotMatch(title,/[\u4e00-\u9fff]/,p+' pure English title');
  }
  assert.match(read('en/living/grocers'),/New Save Asian Fresh Supermarket/);
  assert.match(read('en/tools/urgent'),/Anglesea Clinic Urgent Care/);
  assert.match(read('en/living/upick'),/Blueberry Country/);
  assert.match(read('en/living/dining'),/Where to Eat in Hamilton/);
  assert.match(read('en/whatson'),/What&#39;s On in Hamilton/);

  // 3 newly prerendered Chinese pages
  for(const [p,needle] of [['tools/urgent',/Anglesea/],['tools/bins',/红桶周/],['services/pets',/Pet Essentials Hamilton/]]){
    const html=read(p);
    assert.match(html,/<div id="root"><div class="hl-static">/,p+' static body');
    assert.equal((html.match(/<h1>/g)||[]).length,1,p+' single h1');
    assert.match(html,needle,p+' verified content');
  }

  // FAQPage JSON-LD + Q&As on 4 Chinese pages
  for(const p of ['living/grocers','tools/urgent','tools/bins','living/upick']){
    const html=read(p);
    assert.match(html,/"@type":"FAQPage"/,p+' FAQPage JSON-LD');
    assert.match(html,/<h2>常见问答<\/h2>/,p+' FAQ heading');
    assert.match(html,/哈密尔顿/,p+' alternate spelling');
  }

  // Internal links between /talk/ guides and tools
  assert.ok(read('talk/hamilton-primary-intermediate-guide').includes('href="/tools/lookup/"'));
  assert.ok(read('talk/hamilton-early-learning-guide').includes('href="/tools/benefits/"'));
  assert.ok(read('talk/convert-overseas-driver-licence-nz').includes('href="/tools/car/"'));
  assert.ok(read('talk/hamilton-rent-by-suburb').includes('href="/tools/bins/"'));

  // Sitemap includes all 5 /en/ pages with lastmod
  const sitemap=fs.readFileSync(path.join(root,'dist','sitemap.xml'),'utf8');
  for(const p of enPages){
    assert.match(sitemap,new RegExp('<loc>https://hamiltonlocal\\.nz/'+p+'/</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod>'),p+' sitemap lastmod');
  }
});
