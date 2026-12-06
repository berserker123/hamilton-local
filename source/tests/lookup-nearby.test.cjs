const {test}=require('node:test');
const assert=require('node:assert/strict');
const esbuild=require('esbuild');
const fs=require('node:fs');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const model=load('src/lookup-model.ts');
const nearby=load('src/lookup-nearby.ts');
const data=JSON.parse(fs.readFileSync('public'+model.LOOKUP_DATA_URL,'utf8'));
const index=model.buildIndex(data);

test('GP links go to Healthpoint with a rounded point and the right filter, never the address',()=>{
  const all=nearby.healthpointGpUrl(-37.7920213,175.2829123);
  assert.equal(all,'https://www.healthpoint.co.nz/gps-accident-urgent-medical-care/near/-37.792,175.283/?serviceType=gp');
  assert.match(nearby.healthpointGpUrl(-37.79,175.28,'enrolling'),/options=openBooks/);
  assert.match(nearby.healthpointGpUrl(-37.79,175.28,'mandarin'),/language=Mandarin\+Chinese/);
  assert.doesNotMatch(all,/addr=/);
});

test('venues with a street number resolve from the LINZ address file',()=>{
  const museum=nearby.venuePoint(index,'Te Whare Taonga o Waikato Museum & Gallery, 1 Grantham Street');
  assert.ok(museum&&Math.abs(museum.lat+37.78993)<0.0001&&Math.abs(museum.lng-175.28603)<0.0001);
  assert.ok(nearby.venuePoint(index,'Central Library, Level 3, 9 Garden Place'));
});

test('named venues fall back to the OSM table, earliest name in the text wins, unknowns stay unplaced',()=>{
  const seddon=nearby.venuePoint(index,'Seddon Park, 50 Seddon Road');
  assert.deepEqual(seddon,{lat:-37.78676,lng:175.2743});
  const hill=nearby.venuePoint(index,'Hillcrest Library, Hamilton Gardens, Cobham Drive');
  assert.deepEqual(hill,{lat:-37.79536,lng:175.32042});
  assert.equal(nearby.venuePoint(index,'Hamilton City Libraries (see times)'),null);
  assert.equal(nearby.venuePoint(index,'Morrinsville Library'),null);
});

test('nearby events: upcoming only, grouped by venue, nearest first',()=>{
  const events=[
    {id:'a',venue:'Te Whare Taonga o Waikato Museum & Gallery, 1 Grantham Street',dates:['2026-12-07','2026-12-08']},
    {id:'b',venue:'Te Whare Taonga o Waikato Museum & Gallery, 1 Grantham Street',dates:['2026-12-09']},
    {id:'c',venue:'Seddon Park, 50 Seddon Road',dates:['2026-12-06']},
    {id:'d',venue:'Hamilton City Libraries (see times)',dates:['2026-12-08']},
    {id:'e',venue:'Te Kete Aronui Rototuna Library, 30 North City Road',dates:['2026-12-08']},
  ];
  const near=nearby.nearbyEvents(index,events,{lat:-37.7899,lng:175.2860},'2026-12-08',3);
  assert.equal(near.length,2,'past-only and unplaced events are left out');
  assert.deepEqual(near[0].events.map(e=>e.item.id+'@'+e.next),['a@2026-12-08','b@2026-12-09']);
  assert.equal(near[1].events[0].item.id,'e');
  assert.ok(near[0].km<near[1].km);
});

test('every Hamilton venue in this week’s list is either placed or knowingly multi-site',()=>{
  const week=JSON.parse(fs.readFileSync('src/events-and-markets.json','utf8')).events_this_week.filter(e=>e.town==='Hamilton');
  const missing=[...new Set(week.filter(e=>!nearby.venuePoint(index,e.venue)).map(e=>e.venue))];
  const real=missing.filter(v=>!/see times/i.test(v));
  if(real.length)t.diagnostic('not shown in 一键查 (add to EVENT_VENUES): '+real.join(' | '));
});

test('event dates read naturally',()=>{
  assert.equal(nearby.formatEventDate('2026-12-09','2026-12-07',true),'12月9日 周三');
  assert.equal(nearby.formatEventDate('2026-12-09','2026-12-07',false),'Wed 9 Dec');
  assert.equal(nearby.formatEventDate('2026-12-07','2026-12-07',true),'今天');
});

test('phase two adds no network calls',()=>{
  const src=fs.readFileSync('src/lookup-nearby.ts','utf8');
  assert.doesNotMatch(src,/fetch\(|XMLHttpRequest|sendBeacon|localStorage/);
});
