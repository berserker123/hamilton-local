const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const data=()=>JSON.parse(read('dist/play/today/data.json'));
test('今天去哪儿 is a standalone page, counted once, deployed as built',()=>{
  const html=read('dist/play/today/index.html');
  assert.ok(html.includes('<link rel="canonical" href="https://hamiltonlocal.nz/play/today/">'));
  assert.equal(html.split('Cloudflare Web Analytics').length-1,1);
  for(const f of ['index.html','today.js','today.css','birds.js','data.json','ticket-font.woff2','FONT-LICENSE.txt','og.jpg'])
    assert.ok(fs.readFileSync(path.join(root,'dist/play/today',f)).equals(fs.readFileSync(path.resolve(root,'../play/today',f))),f);
});
test('every ticket has a photo, whole sentences and both languages',()=>{
  const {places,food}=data();
  assert.ok(places.length>30&&food.length>50);
  for(const p of places){
    assert.ok(fs.existsSync(path.join(root,'dist/photos',p.photo)),p.id);
    assert.match(p.textZh,/。$/,p.id);assert.match(p.textEn,/\.$/,p.id);
    assert.doesNotMatch(p.textEn,/[一-鿿]/,p.id);assert.ok(p.textZh.length<=60,p.id);
  }
});
test('credited photos keep their credit, and places with safety warnings are not drawn',()=>{
  const {places}=data(),source=JSON.parse(read('src/places.json'));
  for(const p of places)assert.equal(!!p.credit,!!source.find(s=>s.id===p.id).photoCredit,p.id);
  for(const id of ['mangakara','nikau-kaniwhaniwha'])assert.ok(!places.some(p=>p.id===id),id);
});
test('closed days only name records that exist, and every weekday still has plenty to draw',async()=>{
  const {CLOSED}=await import('../src/today-ticket.mjs'),{places,food}=data(),ids=new Set([...places,...food].map(x=>x.id));
  for(const id of Object.keys(CLOSED))assert.ok(ids.has(id),id);
  for(let d=0;d<7;d++)assert.ok(food.filter(f=>!f.closed.includes(d)).length>25);
});
test('nothing printed on the ticket is a web address',()=>{
  const {places,food}=data();
  const printed=[...places.flatMap(p=>[p.zh,p.en,p.textZh,p.textEn,p.credit]),...food.flatMap(f=>[f.zh,f.en,f.kindZh,f.kindEn,f.suburb]),read('public/play/today/birds.js')].join('\n');
  assert.doesNotMatch(printed,/https?:|www\.|\.(?:co\.)?nz\b|\.com\b/i);
});
