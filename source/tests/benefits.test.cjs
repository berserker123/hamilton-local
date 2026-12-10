const {test}=require('node:test');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const M=load('src/benefits-model.ts');
const base={visa:'citizen',stay:'gt12',ages:['under3','3to5','school'],care:['ece','oscar'],working:true,income:'lt79'};
const status=(over)=>Object.fromEntries(M.evaluate({...base,...over}).map(r=>[r.id,r.status]));

test('a resident low-income working family with children of every age may qualify for everything',()=>{
  assert.deepEqual(status({}),{ece20:'likely',familyboost:'likely',beststart:'likely',childcare:'likely',oscar:'likely'});
});
test('temporary visa: Best Start, Childcare Subsidy and OSCAR say may-not-qualify; 20 Hours ECE and FamilyBoost do not depend on visa',()=>{
  const s=status({visa:'temporary'});
  assert.equal(s.beststart,'unlikely');assert.equal(s.childcare,'unlikely');assert.equal(s.oscar,'unlikely');
  assert.equal(s.ece20,'likely');assert.equal(s.familyboost,'likely');
});
test('resident visa (not permanent) and unsure status ask the family to check, never decide for them',()=>{
  for(const visa of ['resident','unsure']){const s=status({visa});assert.equal(s.beststart,'check');assert.equal(s.childcare,'check');assert.equal(s.oscar,'check');}
});
test('FamilyBoost: under 6 months needs a tax-residency check; income bands follow the quarterly limits',()=>{
  assert.equal(status({stay:'lt6'}).familyboost,'check');
  assert.equal(status({income:'79to125'}).familyboost,'likely');
  assert.equal(status({income:'125to160'}).familyboost,'reduced');
  assert.equal(status({income:'160to229'}).familyboost,'reduced');
  assert.equal(status({income:'gt229'}).familyboost,'unlikely');
  assert.equal(status({income:'unsure'}).familyboost,'check');
});
test('Best Start reduces above $79,000 but is never declared stopped (the cut-off is not published)',()=>{
  for(const income of ['79to125','125to160','160to229','gt229'])assert.equal(status({income}).beststart,'reduced');
  assert.equal(status({stay:'6to12'}).beststart,'check');
});
test('Childcare Subsidy and OSCAR income: fine up to $125k, depends on children at $125–160k, out above',()=>{
  assert.equal(status({income:'79to125'}).childcare,'likely');
  assert.equal(status({income:'125to160'}).childcare,'check');
  assert.equal(status({income:'160to229'}).oscar,'unlikely');
});
test('not working: OSCAR may not qualify; Childcare Subsidy still may, with the 9-hour note',()=>{
  const r=M.evaluate({...base,working:false});
  assert.equal(r.find(x=>x.id==='oscar').status,'unlikely');
  const cs=r.find(x=>x.id==='childcare');
  assert.equal(cs.status,'likely');
  assert.ok(cs.reasons.some(t=>t.zh.includes('9 小时')));
});
test('age and attendance gate each benefit',()=>{
  const s=status({ages:['school'],care:['oscar']});
  assert.deepEqual(s,{ece20:'unlikely',familyboost:'unlikely',beststart:'unlikely',childcare:'unlikely',oscar:'likely'});
  assert.equal(status({ages:['3to5'],care:['none']}).ece20,'unlikely');
});
test('every result carries at least one reason when it is not a plain likely, and 20 Hours ECE always notes the visa question',()=>{
  for(const visa of ['citizen','temporary','unsure'])for(const income of ['lt79','unsure','gt229'])for(const r of M.evaluate({...base,visa,income})){
    if(r.status!=='likely')assert.ok(r.reasons.length>0,r.id+' '+visa+' '+income);
  }
  assert.ok(M.evaluate(base).find(r=>r.id==='ece20').reasons.some(t=>t.zh.includes('签证')));
});
test('isComplete needs all six answers',()=>{
  assert.equal(M.isComplete(base),true);
  for(const k of ['visa','stay','working','income'])assert.equal(M.isComplete({...base,[k]:undefined}),false);
  assert.equal(M.isComplete({...base,ages:[]}),false);
  assert.equal(M.isComplete({...base,care:[]}),false);
});
test('benefit cards: every one has official https sources, steps and both languages; no amounts promised per family',()=>{
  assert.deepEqual(M.BENEFITS.map(b=>b.id),['ece20','familyboost','beststart','childcare','oscar']);
  for(const b of M.BENEFITS){
    assert.ok(b.sources.length>0&&b.steps.length>0&&b.points.length>0,b.id);
    for(const s of b.sources)assert.match(s.url,/^https:\/\/(www\.|map\.)?(education|ird|workandincome)\.govt\.nz\//);
    for(const t of [...b.points,...b.steps,...b.watch])assert.ok(t.zh&&t.en,b.id);
  }
  const all=JSON.stringify(M.BENEFITS)+JSON.stringify(M.STATUS_LABEL);
  assert.ok(!/你能领\s*\$|你可以领\s*\$/.test(all));
  assert.equal(M.CHECKED_ON,'2026-12-08');
});

test('a may-not-qualify result lists only the reasons that rule it out',()=>{
  const bs=M.evaluate({...base,visa:'temporary',ages:['3to5'],income:'79to125'}).find(r=>r.id==='beststart');
  assert.equal(bs.status,'unlikely');
  assert.equal(bs.reasons.length,2);
  assert.ok(bs.reasons.every(r=>!r.en.includes('reduces')));
});
