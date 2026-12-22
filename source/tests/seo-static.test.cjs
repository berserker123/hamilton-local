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
