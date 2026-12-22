const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('Waikato Hex Map is a standalone page with its credits, counter and a way back',()=>{
  const html=read('dist/play/waikato/index.html');
  assert.ok(html.includes('<link rel="canonical" href="https://hamiltonlocal.nz/play/waikato/">'));
  assert.ok(!/example\.com|waikatociv/.test(html));
  assert.equal(html.split('Cloudflare Web Analytics').length-1,1);
  assert.match(html,/id="site-link"[^>]*href="\/\?lang=en"/);
  assert.equal(html.split('onerror="mapBoot.failed()"').length-1,2,'a lost script or stylesheet reloads the page');
  assert.match(html,/class="site-cta" data-site-link href="\/\?lang=en"/);
  assert.ok(html.includes('OpenStreetMap')&&html.includes('Stats NZ')&&fs.existsSync(path.join(root,'dist/play/waikato/LICENSE.txt')));
  assert.equal(html,fs.readFileSync(path.resolve(root,'../play/waikato/index.html'),'utf8'),'deployed copy matches the build');
  for(const f of ['data/world.json','js/main.js','css/style.css','home.webp','og-image.jpg','hamilton-local.png'])assert.ok(fs.existsSync(path.resolve(root,'../play/waikato',f)),f);
  assert.ok(!fs.existsSync(path.join(root,'dist/play/waikato/dev')));
  assert.ok(fs.statSync(path.join(root,'dist/play/waikato/home.webp')).size<150*1024);
});
test('first language: link, then earlier choice, then robots get Chinese, then the browser',async()=>{
  const {pickLang}=await import('../src/site-lang.mjs');
  const p=o=>{const r=pickLang(o);return r.lang+(r.offer?'+offer':'');};
  assert.equal(p({languages:['en-NZ','en']}),'en+offer');
  assert.equal(p({languages:['en-NZ','zh-CN']}),'zh');
  assert.equal(p({languages:['zh-TW']}),'zh');
  assert.equal(p({languages:['en-NZ'],stored:'zh'}),'zh');
  assert.equal(p({languages:['zh-CN'],stored:'en'}),'en');
  assert.equal(p({languages:['zh-CN'],stored:'zh',search:'?lang=en'}),'en');
  assert.equal(p({languages:['en-US'],userAgent:'Mozilla/5.0 (compatible; Googlebot/2.1)'}),'zh');
  assert.equal(p({}),'zh');
});
