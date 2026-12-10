const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const routes=()=>import('../src/site-routes.mjs');
const gosplit=()=>import('../src/gosplit-config.mjs');
const src=name=>fs.readFileSync(path.join(__dirname,'..','src',name),'utf8');
const template=()=>fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');

test('travel guide has a canonical page, share image and its own route',async()=>{
  const {PAGES,readRoute,href,normalizeLocation,renderDocument}=await routes();
  const page=PAGES.find(p=>p.path==='/travel/auckland/');
  assert.ok(page&&!page.noindex);
  assert.equal(href('travel'),'/travel/auckland/');
  assert.equal(readRoute('/travel/auckland/').route,'travel');
  assert.equal(normalizeLocation({pathname:'/travel/'}),'/travel/auckland/');
  const html=renderDocument(template(),page);
  assert.match(html,/<title>汉密尔顿去奥克兰怎么走？/);
  assert.match(html,/property="og:title" content="汉密尔顿去奥克兰怎么走？/);
  assert.match(html,/property="og:description" content="汉密尔顿去奥克兰：/);
  assert.match(html,/property="og:image" content="https:\/\/hamiltonlocal\.nz\/og-travel-auckland\.jpg"/);
  assert.match(html,/name="twitter:image" content="https:\/\/hamiltonlocal\.nz\/og-travel-auckland\.jpg"/);
  assert.ok(fs.existsSync(path.join(__dirname,'..','public','og-travel-auckland.jpg')));
  // Other pages keep the site-wide image.
  assert.match(renderDocument(template(),PAGES[0]),/og-image\.jpg/);
});

test('the GoSplit counter page is outside the SPA and sitemap, loads analytics, then redirects with ref',async()=>{
  const {PAGES,renderSitemap}=await routes();
  const {renderGoPage,gosplitTarget,GOSPLIT_GO_PATH,hasInviteCode}=await gosplit();
  assert.equal(GOSPLIT_GO_PATH,'/go/gosplit/');
  assert.ok(!PAGES.some(p=>p.path===GOSPLIT_GO_PATH),'must be a full page load so the view is counted');
  assert.ok(!renderSitemap().includes('/go/'));
  const target=new URL(gosplitTarget());
  assert.equal(target.searchParams.get('ref'),'hamiltonlocal');
  if(!hasInviteCode())assert.ok(!target.href.includes('GOSPLIT_INVITE_CODE'),'placeholder never leaks into the link');
  // Invite code from GoSplit's QR (2026-12-01): everyone goes to their web app with the code.
  assert.equal(target.origin+target.pathname,'https://app.gosplit.co.nz/h5/');
  assert.equal(target.searchParams.get('inviteCode'),'Dq2mhT');
  const html=renderGoPage(template());
  assert.match(html,/static\.cloudflareinsights\.com\/beacon\.min\.js/);
  assert.match(html,/noindex/);
  assert.match(html,/正在跳转到 GoSplit/);
  assert.match(html,/没反应？<a id="go-link" href="https:\/\/app\.gosplit\.co\.nz\/h5\/\?ref=hamiltonlocal&amp;inviteCode=Dq2mhT"/);
  assert.match(html,/android=""/,'no separate Android store link once the invite code is in use');
  assert.match(html,/location\.replace/);
});

test('official site and app store links are counted on their own pages, without the invite code',async()=>{
  const {renderGoPage,GOSPLIT_EXTRA}=await gosplit();
  const want={site:['/go/gosplit/site/','https://gosplit.co.nz/?ref=hamiltonlocal'],ios:['/go/gosplit/ios/','https://apps.apple.com/app/id6748665451?ref=hamiltonlocal'],android:['/go/gosplit/android/','https://play.google.com/store/apps/details?id=com.rykj.xxlsfc&ref=hamiltonlocal']};
  for(const [key,[p,dest]] of Object.entries(want)){
    assert.equal(GOSPLIT_EXTRA[key].path,p);
    const html=renderGoPage(template(),key);
    assert.ok(html.includes('var ios='+JSON.stringify(dest)+',android="";'),key+' goes to '+dest);
    assert.match(html,/static\.cloudflareinsights\.com\/beacon\.min\.js/);
    assert.ok(!html.includes('inviteCode'),key+' carries no invite code');
    assert.ok(fs.existsSync(path.join(__dirname,'..','..',p.slice(1),'index.html')),p+' is built');
  }
  const travel=src('TravelAuckland.tsx');
  for(const key of ['site','ios','android'])assert.match(travel,new RegExp('href=\\{GOSPLIT_EXTRA\\.'+key+'\\.path\\}'));
});

test('every GoSplit link on the site goes through /go/gosplit/ and the card is labelled as a partner pick',()=>{
  const files=fs.readdirSync(path.join(__dirname,'..','src')).filter(n=>/\.(tsx?|mjs)$/.test(n)&&n!=='gosplit-config.mjs');
  for(const name of files)assert.ok(!/apps\.apple\.com\/app\/id6748665451|gosplit\.co\.nz/.test(src(name)),name+' links to GoSplit directly');
  const travel=src('TravelAuckland.tsx');
  assert.match(travel,/href=\{GOSPLIT_GO_PATH\}/);
  assert.match(travel,/合作推荐/);
  assert.ok(!/最便宜|绝对安全/.test(travel));
});

test('entries to the guide sit on the homepage, 本地生活 and 周末活动',()=>{
  const app=src('App.tsx');
  // Frank 2026-12-10: the homepage 常用工具 band (with this link) is gone; the guide stays on 周末活动 and its own page.
  assert.doesNotMatch(app,/<CommonTools/);
  // 本地生活 has its own 出行 tab now (Frank 2026-12-01), so no extra link above the other tabs.
  assert.doesNotMatch(app,/state\.route === 'living'[^}]*<TravelLink/);
  assert.match(app,/if \(tab === 'travel'\) return <TravelHub t=\{t\} \/>/);
  assert.match(src('TravelAuckland.tsx'),/data-testid="travel-hub-auckland"/);
  const travel=src('TravelAuckland.tsx');
  const order=['交通方式对比','拼车','拼车小贴士','常见出行场景'].map(h=>travel.indexOf("<h2>{t('"+h+"'"));
  assert.ok(order.every((at,i)=>at>0&&(i===0||at>order[i-1])),'table, GoSplit, tips, then common trips last');
  assert.match(app,/state\.route === 'weekend' && <TravelLink t=\{t\} variant="events"/);
  const linkFn=travel.slice(travel.indexOf('export function TravelLink'),travel.indexOf('export function TravelHub'));
  assert.match(linkFn,/className="sb-card hl-travel-home"/);
  assert.match(linkFn,/去奥克兰怎么走？/);
  assert.match(linkFn,/大巴、火车、拼车怎么选/);
  assert.match(linkFn,/Getting to Auckland\?/);
  assert.doesNotMatch(linkFn,/GoSplit/);
  assert.match(linkFn,/variant === 'events'/);
  assert.match(linkFn,/hl-travel-link/);
});
