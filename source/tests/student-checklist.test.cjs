const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
test('student checklist has fourteen sourced records in groups of 4/5/5',()=>{
 const path='src/data/student-arrival.json';assert.ok(fs.existsSync(path),'student arrival data must exist');
 const data=JSON.parse(fs.readFileSync(path,'utf8'));assert.equal(data.length,14);
 assert.deepEqual([0,1,2].map(group=>data.filter(x=>x.group===group).length),[4,5,5]);
 for(const item of data){assert.equal(item.checked,'2026-12');assert.ok(item.sources.length);for(const s of item.sources)assert.ok(s.url.startsWith('https://'));assert.ok(item.stepsZh.length>=2&&item.stepsZh.length<=4);assert.ok(item.bringZh&&item.pitfallZh&&item.en&&item.noteEn);}
 const text=JSON.stringify(data);assert.doesNotMatch(text,/StudentSafe|Uni-Care|\$|NZD/i);assert.match(text,/157\.70 纽币/);
 assert.deepEqual(data.map(x=>x.number),Array.from({length:14},(_,i)=>String(i+1).padStart(2,'0')));
});
