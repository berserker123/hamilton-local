const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const esbuild=require('esbuild');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}

test('/tools/benefits/ is a real page with its own Chinese search title and one sitemap entry',async()=>{
  const {PAGES,href,renderSitemap,renderDocument}=await import('../src/site-routes.mjs');
  assert.equal(href('tools','benefits'),'/tools/benefits/');
  const page=PAGES.find(p=>p.path==='/tools/benefits/');
  assert.ok(page);
  assert.equal(page.noindex,false);
  assert.ok(page.zh.title.includes('我家能领哪些补贴'));
  assert.ok(page.zh.description.includes('FamilyBoost'));
  const html=renderDocument(fs.readFileSync('index.html','utf8'),page);
  assert.ok(html.includes('<link rel="canonical" href="https://hamiltonlocal.nz/tools/benefits/">'));
  assert.equal((renderSitemap().match(/<loc>https:\/\/hamiltonlocal\.nz\/tools\/benefits\/<\/loc>/g)||[]).length,1);
});
test('site search sends benefit questions to the benefits page and leaves other queries alone',()=>{
  const search=load('src/search.ts');
  for(const q of ['补贴','FamilyBoost 怎么申请','best start','20小时免费','OSCAR','Working for Families'])assert.equal(search.resolveSearch(q),'/tools/benefits/',q);
  assert.notEqual(search.resolveSearch('垃圾'),'/tools/benefits/');
});
test('benefits page renders the six questions, a privacy line, five cards and two reminder forms with unique ids; no results until answered',()=>{
  const {BenefitsTool}=load('src/BenefitsTool.tsx');
  const html=renderToStaticMarkup(React.createElement(BenefitsTool,{t:zh=>zh}));
  assert.equal((html.match(/<fieldset/g)||[]).length,6);
  assert.ok(html.includes('不上传，也不保存'));
  assert.equal((html.match(/<details/g)||[]).length,5);
  assert.ok(html.includes('id="subscribe-benefits-top-email"'));
  assert.ok(html.includes('id="subscribe-benefits-bottom-email"'));
  assert.ok(!html.includes('你的结果'));
  assert.ok(html.includes('已答 0 / 6 题'));
  for(const id of ['ece20','familyboost','beststart','childcare','oscar'])assert.ok(html.includes('id="benefit-'+id+'"'),id);
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length,'element ids are unique');
  assert.ok(!/href="#/.test(html),'no bare hash links (the router rewrites them)');
});
test('the early learning guide links to the benefits page; privacy explains the questionnaire',()=>{
  const md=fs.readFileSync('src/data/talk-long/hamilton-early-learning-guide.md','utf8');
  assert.ok(md.includes('](/tools/benefits/)'));
  const p=fs.readFileSync('src/Privacy.tsx','utf8');
  assert.ok(p.includes('家庭补贴自测问卷'));
  assert.ok(p.includes('Family benefits questionnaire'));
});
