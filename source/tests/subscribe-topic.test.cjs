const {test}=require('node:test');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const {Subscribe}=load('src/Subscribe.tsx');
const model=load('src/subscribe-model.ts');
const t=zh=>zh;

test('topic form: Monday email only when ticked, and nothing is sent while the topic has no MailerLite group',async()=>{
  let seen,calls=0;
  const ok=async(url,init)=>{calls++;seen=init.body;return {ok:true};};
  const cfg={provider:'mailerlite',formAction:'https://example.test/subscribe',groups:{benefits:'44'},baseGroups:['99']};
  assert.equal(await model.submitSubscription(cfg,'a@b.co',['benefits'],ok,{includeBase:false}),'ok');
  assert.deepEqual(seen.getAll('groups[]'),['44']);
  assert.equal(await model.submitSubscription(cfg,'a@b.co',['benefits'],ok,{includeBase:true}),'ok');
  assert.deepEqual(seen.getAll('groups[]'),['44','99']);
  calls=0;
  assert.equal(await model.submitSubscription({...cfg,groups:{}},'a@b.co',['benefits'],ok,{includeBase:true}),'soon');
  assert.equal(calls,0);
});
test('topic form renders its own title, plan and an unticked Monday-email checkbox with unique ids',()=>{
  const topic={id:'benefits',titleZh:'补贴规则变了，邮件提醒我',titleEn:'Email me when the rules change',planZh:'每年 4 月 1 日前后',planEn:'Around 1 April'};
  const html=renderToStaticMarkup(React.createElement(Subscribe,{t,variant:'compact',topic,instance:'benefits-top'}));
  assert.ok(html.includes('补贴规则变了，邮件提醒我'));
  assert.ok(html.includes('每年 4 月 1 日前后'));
  assert.ok(!html.includes('每周一：本周活动 · 每周五：屯里二三事'));
  const box=html.match(/<input[^>]*type="checkbox"[^>]*>/g)||[];
  assert.equal(box.length,1);
  assert.ok(!/checked=""/.test(box[0]),'Monday email is opt-in');
  assert.ok(html.includes('也想收每周一的本周活动'));
  assert.match(html,/id="subscribe-benefits-top-email"/);
  assert.match(html,/for="subscribe-benefits-top-weekly"/);
});
