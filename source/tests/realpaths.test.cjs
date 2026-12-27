const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const routes=()=>import('../src/site-routes.mjs');

test('every current section and tab round-trips through a canonical trailing-slash URL',async()=>{
  const {PAGES,readRoute,href,legacyHashPath}=await routes();
  const tabs={tools:['bins','lookup','urgent','bus','pay','rent','checklist','benefits','car','gst','units','seasonal','other'],living:['grocers','dining','places','dogs','street-art','upick','stays','travel','festive','boxing-day'],weekend:['picks','markets'],kids:['map','places','parties'],services:['home','trades','daily','pets','advisors']};
  const sectionPages=PAGES.filter(p=>!p.path.startsWith('/talk/')&&!p.path.startsWith('/travel/')&&!p.path.startsWith('/en/'));
  assert.equal(sectionPages.length,42);
  assert.ok(!PAGES.some(p=>p.path.startsWith('/news/')));
  assert.deepEqual(readRoute('/news/'),{route:'talk',tab:'',q:'',at:''});
  assert.deepEqual(readRoute('/news/old-story/'),{route:'talk',tab:'',q:'',at:''});
  assert.equal(href('home'),'/');
  for(const [route,items] of Object.entries(tabs)){
    const section=route==='weekend'?'whatson':route;
    assert.ok(PAGES.some(p=>p.path===`/${section}/`));
    for(const tab of items){
      const path=`/${section}/${tab}/`;
      assert.equal(href(route,tab),path);
      assert.equal(legacyHashPath('#/'+route+'?tab='+tab),path);
      assert.ok(PAGES.some(p=>p.path===path));
      assert.deepEqual(readRoute(path),{route,tab,q:'',at:''});
    }
  }
  assert.equal(href('living','blackfriday'),'/living/blackfriday/');
  assert.equal(legacyHashPath('#/living?tab=blackfriday'),'/living/blackfriday/');
  assert.ok(PAGES.some(p=>p.path==='/living/blackfriday/'));
  assert.deepEqual(readRoute('/living/blackfriday/'),{route:'living',tab:'blackfriday',q:'',at:''});
  assert.ok(PAGES.some(p=>p.path==='/living/festive/'));
});

test('legacy hash aliases preserve search, anchors and display options while moving to real paths',async()=>{
  const {legacyHashPath}=await routes();
  for(const [old,want] of [
    ['#/','/'],['#/tools?tab=bins','/tools/bins/'],
    ['#/living?tab=blackfriday','/living/blackfriday/'],
    ['#/services?tab=advisors','/services/advisors/'],
    ['#/weekend?tab=festivals','/whatson/picks/'],
    ['#/whatson?tab=markets','/whatson/markets/'],
    ['#/tools?tab=transport&q=bus','/tools/bus/?q=bus&at=tool-transport'],
    ['#tool-school-terms','/tools/other/?at=tool-school-terms'],
    ['#pet-vets','/services/pets/?at=pet-vets'],
    ['#/living?tab=pets&q=cat&at=pet-vets','/services/pets/?q=cat&at=pet-vets'],
    ['#/living?tab=places&at=upick','/living/upick/?at=upick'],
    ['#/tools?tab=bins&at=tool-gst&cards=b&hero=window','/tools/gst/?at=tool-gst&cards=b&hero=window'],
    ['#/kids?tab=places&q=%E6%B9%96','/kids/places/?q=%E6%B9%96'],
  ])assert.equal(legacyHashPath(old),want,old);
  assert.equal(legacyHashPath('#overview'),null);
  assert.equal(legacyHashPath('#main'),null);
});

test('canonicalization handles slashless paths, section queries, old path aliases and invalid tabs safely',async()=>{
  const {normalizeLocation,readRoute}=await routes();
  for(const [pathname,search,hash,want] of [
    ['/tools/bins','','','/tools/bins/'],
    ['/living/','?tab=stays&q=lake','','/living/stays/?q=lake'],
    ['/weekend/markets/','','','/whatson/markets/'],
    ['/supermarkets/','','','/living/grocers/'],
    ['/tools/transport/','','','/tools/bus/?at=tool-transport'],
    ['/','?cards=a&hero=window','#/tools?tab=bins','/tools/bins/?cards=a&hero=window'],
    ['/tools/bins/','?q=x','#overview','/tools/bins/?q=x#overview'],
    ['/news','','','/talk/'],
    ['/news/abc','','','/talk/'],
  ])assert.equal(normalizeLocation({pathname,search,hash}),want);
  assert.deepEqual(readRoute('/tools/','?tab=unknown&at=bad'),{route:'tools',tab:'lookup',q:'',at:''});
  assert.deepEqual(readRoute('/missing/'),{route:'home',tab:'',q:'',at:''});
});

test('each static document has distinct title, description, canonical and matching social metadata',async()=>{
  const {PAGES,renderDocument,renderSitemap,renderNotFound}=await routes();
  const template=fs.readFileSync('index.html','utf8');
  const titles=new Set(),descriptions=new Set();
  // The retired Black Friday URL deliberately reuses the festive page's title and canonical (Frank 2026-12-02).
  const retired=PAGES.find(p=>p.path==='/living/blackfriday/');
  assert.ok(retired.noindex&&retired.canonical==='/living/festive/','old Black Friday URL points at festive deals');
  for(const page of PAGES.filter(p=>p!==retired)){
    const html=renderDocument(template,page);
    const url='https://hamiltonlocal.nz'+page.path;
    const title=html.match(/<title>(.*?)<\/title>/)[1];
    const description=html.match(/<meta name="description" content="([^"]+)"/)[1];
    titles.add(title);descriptions.add(description);
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`),page.path);
    assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
    assert.ok(html.includes(`<meta property="og:title" content="${title}">`));
    assert.ok(html.includes(`<meta property="og:description" content="${description}">`));
    assert.match(html,/<base href="\/">/);
    assert.match(html,/<div id="root"><\/div>/); // no added visible copy
  }
  assert.equal(titles.size,PAGES.length-1);assert.equal(descriptions.size,PAGES.length-1);
  const retiredHtml=renderDocument(template,retired);
  assert.ok(retiredHtml.includes('<link rel="canonical" href="https://hamiltonlocal.nz/living/festive/">'));
  assert.match(retiredHtml,/<meta name="robots" content="noindex">/);
  assert.doesNotMatch(retiredHtml,/黑五/);
  const sitemap=renderSitemap();
  const excluded=['/services/home/','/services/trades/','/services/daily/','/services/advisors/','/search/'];
  assert.equal((sitemap.match(/<loc>/g)||[]).length,PAGES.filter(p=>!p.noindex).length+3,'the pages, the Waikato Hex Map, the ticket machine and the wallpapers');
  for(const path of ['/play/waikato/','/wallpapers/','/tools/bus/','/living/festive/','/services/pets/','/whatson/picks/','/living/dining/'])assert.ok(sitemap.includes('https://hamiltonlocal.nz'+path),path);
  assert.ok(!sitemap.includes('/living/blackfriday/'),'retired Black Friday URL is out of the sitemap');
  for(const path of excluded){
    assert.ok(!sitemap.includes('<loc>https://hamiltonlocal.nz'+path+'</loc>'),path+' must be excluded from sitemap');
    const page=PAGES.find(p=>p.path===path);
    assert.ok(page&&page.noindex,path+' marked noindex');
    assert.match(renderDocument(template,page),/<meta name="robots" content="noindex">/,path+' HTML has noindex');
  }
  for(const page of PAGES.filter(p=>!p.noindex)){
    assert.doesNotMatch(renderDocument(template,page),/<meta name="robots" content="noindex">/,page.path+' should be indexable');
  }
  for(const [,url] of sitemap.matchAll(/<loc>(.*?)<\/loc>/g))assert.doesNotMatch(url,/#|\?/);
  const dated=renderSitemap({'/living/upick/':'2026-12-13'});
  assert.ok(dated.includes('<loc>https://hamiltonlocal.nz/living/upick/</loc><lastmod>2026-12-13</lastmod>'));
  assert.ok(!sitemap.includes('<lastmod>'),'no lastmod unless the build passes dates');
  assert.match(renderNotFound(template),/<meta name="robots" content="noindex">/);
});

test('SEO round 2: independent /en/... routes canonicalize, pair with hreflang, and join sitemap',async()=>{
  const {PAGES,EN_PATHS,enPathFor,zhPathFor,isEnPath,readRoute,normalizeLocation,renderDocument,renderSitemap}=await routes();
  const {pickLang}=await import('../src/site-lang.mjs');
  const template=fs.readFileSync('index.html','utf8');
  assert.equal(EN_PATHS.length,5);
  const sitemap=renderSitemap();
  for(const zhPath of EN_PATHS){
    const enPath='/en'+zhPath;
    assert.equal(enPathFor(zhPath),enPath);
    assert.equal(zhPathFor(enPath),zhPath);
    assert.equal(isEnPath(enPath),true);
    assert.equal(isEnPath(zhPath),false);
    assert.equal(normalizeLocation({pathname:enPath.slice(0,-1),search:'',hash:''}),enPath);
    assert.deepEqual(readRoute(enPath),readRoute(zhPath));
    assert.deepEqual(pickLang({pathname:enPath,stored:'zh',languages:['zh-CN']}),{lang:'en',offer:false});
    const zhPage=PAGES.find(p=>p.path===zhPath);
    const enPage=PAGES.find(p=>p.path===enPath);
    assert.ok(zhPage&&enPage,enPath);
    assert.equal(enPage.lang,'en');
    const enHtml=renderDocument(template,enPage);
    const zhHtml=renderDocument(template,zhPage);
    assert.match(enHtml,/<html lang="en-NZ">/);
    assert.match(enHtml,/<meta property="og:locale" content="en_NZ">/);
    assert.match(zhHtml,/<html lang="zh-CN">/);
    for(const html of [enHtml,zhHtml]){
      assert.ok(html.includes('<link rel="alternate" hreflang="zh-Hans" href="https://hamiltonlocal.nz'+zhPath+'">'),enPath+' zh-Hans');
      assert.ok(html.includes('<link rel="alternate" hreflang="en-NZ" href="https://hamiltonlocal.nz'+enPath+'">'),enPath+' en-NZ');
      assert.ok(html.includes('<link rel="alternate" hreflang="x-default" href="https://hamiltonlocal.nz'+zhPath+'">'),enPath+' x-default');
    }
    assert.ok(sitemap.includes('<loc>https://hamiltonlocal.nz'+enPath+'</loc>'),enPath+' in sitemap');
  }
});
