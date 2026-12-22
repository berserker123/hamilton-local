const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const esbuild=require('esbuild');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const {RentCheck,compareRent}=load('src/RentCheck.tsx');
const DATA=require('../src/data/rent-suburbs.json');
const render=initial=>renderToStaticMarkup(React.createElement(RentCheck,{t:zh=>zh,initial}));

test('compares a weekly rent with the median and ignores unusable input',()=>{
  assert.deepEqual(compareRent('600',560),{value:600,diff:40,pct:7});
  assert.equal(compareRent('520',560).diff,-40);
  assert.equal(compareRent('560',560).diff,0);
  for(const bad of ['','abc','5','1.2.3','99999'])assert.equal(compareRent(bad,560),null,bad);
  assert.equal(compareRent('600',undefined),null);
});

test('rent tool figures match the table in the rents article',()=>{
  const md=fs.readFileSync('src/data/talk-long/hamilton-rent-by-suburb.md','utf8');
  const rows=md.split(/\r?\n/).map(l=>l.replace(/^\||\|$/g,'').split('|').map(c=>c.trim())).filter(c=>c.length===6&&/^(\d+|—)$/.test(c[1]));
  assert.equal(rows.length,24);
  for(const [name,...cells] of rows){
    const area=DATA.areas.find(a=>a.name===name);
    assert.deepEqual(['house3','house4','house2','flat2','room'].map(k=>area.rent[k]??'—').map(String),cells,name);
  }
});

test('page shows the difference, and says so when there is no reliable median',()=>{
  const high=render({area:'Hillcrest',kind:'house3',rent:'600'});
  assert.ok(high.includes('高 ')&&high.includes('$40'));
  assert.ok(render({area:'Hillcrest',kind:'house3',rent:'520'}).includes('低 '));
  assert.ok(render({area:'Bader',kind:'house4',rent:'600'}).includes('登记太少'));
});

test('searching for rent opens the rent tool, but car rental does not',()=>{
  const {resolveSearch}=load('src/search.ts');
  assert.equal(resolveSearch('租金'),'/tools/rent/');
  assert.equal(resolveSearch('rent'),'/tools/rent/');
  assert.notEqual(resolveSearch('rental car'),'/tools/rent/');
});
