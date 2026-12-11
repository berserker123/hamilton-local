const {test}=require('node:test');
const assert=require('node:assert/strict');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const esbuild=require('esbuild');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react']});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const zh=(zh,en)=>zh;
test('shared sources remain official and preserve seasonal GP source',()=>{
 const sources=require('../src/tool-sources.json');assert.equal(new Set(sources.map(s=>s.id)).size,sources.length);
 for(const source of sources)assert.match(new URL(source.url).hostname,/(?:\.govt\.nz|\.health\.nz|\.anz\.co\.nz)$/);
 assert.ok(sources.some(s=>s.id==='gp'));
 for(const id of ['ird-arrival','myir-register','bank','bank-id','licence','licence-nonexempt','licence-fees','csc','csc-documents'])assert.ok(!sources.some(s=>s.id===id));
 assert.equal(load('src/tool-content.ts').ARRIVAL_STEPS,undefined);
});
test('SSR student checklist renders fourteen dated cards and two-digit numbers',()=>{
 const {ArrivalChecklist}=load('src/PracticalTools.tsx');
 const html=renderToStaticMarkup(React.createElement(ArrivalChecklist,{t:zh}));
 assert.equal((html.match(/<summary>/g)||[]).length,14);assert.equal((html.match(/<ol>/g)||[]).length,14);
 assert.equal((html.match(/核对于 2026-12/g)||[]).length,14);assert.match(html,/留学生到达清单/);
 assert.deepEqual([...html.matchAll(/v25g-step-index">(\d+)</g)].map(m=>m[1]),Array.from({length:14},(_,i)=>String(i+1).padStart(2,'0')));
 for(const path of ['/travel/auckland/','/tools/bus/','/tools/urgent/','/tools/lookup/'])assert.ok(html.includes(path),path);
 assert.equal((html.match(/type="checkbox"/g)||[]).length,14);
 assert.match(html,/勾选进度只保存在这台设备的浏览器里，换手机或清除浏览器数据后会消失。/);assert.match(html,/0800 611 116/);assert.match(html,/subscribe-student-arrival/);
 const en=renderToStaticMarkup(React.createElement(ArrivalChecklist,{t:(_zh,en)=>en}));
 assert.match(en,/Student arrival checklist/);assert.equal((en.match(/<ol>/g)||[]).length,0);assert.doesNotMatch(en,/怎么办|准备什么|常见坑/);
});
test('seasonal rules preserve key species, closure override and November restrictions',()=>{
 const {SeasonalReminders}=load('src/PracticalTools.tsx');
 const html=renderToStaticMarkup(React.createElement(SeasonalReminders,{t:zh}));
 assert.match(html,/2026-11-01/);assert.match(html,/SCA CS 全面关闭/);assert.match(html,/2 米/);
 assert.match(html,/2026-09-01/);assert.match(html,/0800 611 116/);
 assert.equal((html.match(/data-shellfish=/g)||[]).length,10);
 assert.equal((html.match(/资料更新于 2026-11/g)||[]).length,6);
});
