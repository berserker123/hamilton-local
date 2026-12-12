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
  // noindex pages and the 404 page stay empty
  assert.match(read('search'),/<div id="root"><\/div>/);
  assert.match(fs.readFileSync(path.join(root,'dist','404.html'),'utf8'),/<div id="root"><\/div>/);
});
