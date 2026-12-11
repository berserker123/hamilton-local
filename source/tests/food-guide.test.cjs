const {test}=require('node:test');
const assert=require('node:assert/strict');
const data=require('../src/data/food-guide.json');
const model=()=>import('../src/food-guide.mjs');

test('the section keeps its approved name and ten occasions',async()=>{
  const {FOOD_OCCASIONS}=await model();
  assert.deepEqual(FOOD_OCCASIONS.map(o=>o.zh),['带爸妈吃饭','过生日','带娃吃饭','约会和纪念日','十人以上聚餐','请客户吃饭','一个人吃','素食','日常好吃','网红打卡']);
  const tabs=(await import('../src/site-routes.mjs')).TABS.living;
  assert.deepEqual(tabs.find(t=>t[0]==='dining'),['dining','屯里食堂','Tron Eats']);
});

test('every occasion has at least five places',async()=>{
  const {FOOD_OCCASIONS,placesFor}=await model();
  for(const o of FOOD_OCCASIONS)assert.ok(placesFor(data.places,o.id).length>=5,o.id);
});

test('every fact, hour, price and perk cites an https source',()=>{
  for(const p of data.places){
    assert.ok(p.facts.length>0,p.id);
    for(const item of [...p.facts,...p.hours,...(p.price?[p.price]:[])])assert.ok(item.url.startsWith('https://'),p.id);
    for(const f of p.facts)assert.ok(f.zh&&f.en,p.id);
  }
  for(const perk of data.perks)assert.ok(perk.url.startsWith('https://')&&perk.perkZh&&perk.conditionsZh,perk.name);
});

test('places are unique and every tag has a reason in both languages',async()=>{
  const {FOOD_OCCASIONS}=await model();
  const ids=new Set(FOOD_OCCASIONS.map(o=>o.id));
  assert.equal(new Set(data.places.map(p=>p.id)).size,data.places.length);
  assert.equal(new Set(data.places.map(p=>p.name.toLowerCase())).size,data.places.length);
  for(const p of data.places)for(const o of p.occasions){assert.ok(ids.has(o.id),p.id+' '+o.id);assert.ok(o.whyZh&&o.whyEn,p.id+' '+o.id);}
});

test('no scores or ratings, and no Sunday-evening occasion',()=>{
  const text=JSON.stringify(data);
  assert.doesNotMatch(text,/[★☆]|\b\d(\.\d)?\s*\/\s*5\b|评分|星级|\brating\b/i);
  assert.ok(!data.places.some(p=>p.id==='regal-chinese'));
  assert.ok(!data.places.some(p=>p.occasions.some(o=>o.id==='sunday-late')));
});

test('places sort by name and birthday locations drop source URLs',async()=>{
  const {placesFor,cleanWhere}=await model();
  const names=placesFor(data.places,'parents').map(p=>p.name);
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
  assert.equal(cleanWhere('Starbucks Chartwell, Hamilton (branch: https://example.com/x)'),'Starbucks Chartwell, Hamilton');
});

test('dice pick never repeats the last place and covers every place',async()=>{
  const {pickRandom}=await model();
  const seen=new Set();
  for(let i=0;i<data.places.length;i++){const p=pickRandom(data.places,null,()=>(i+0.5)/data.places.length);seen.add(p.id);}
  assert.equal(seen.size,data.places.length);
  for(let i=0;i<50;i++)assert.notEqual(pickRandom(data.places,data.places[0].id).id,data.places[0].id);
  assert.equal(pickRandom([],null),null);
});

test('Chinese names sit in nameZh, not inside the English name',()=>{
  for(const p of data.places){
    assert.doesNotMatch(p.name,/[一-鿿]/,p.id);
    if(p.nameZh!=null)assert.match(p.nameZh,/^[一-鿿]{2,}$/,p.id);
  }
  assert.equal(data.places.find(p=>p.id==='ducky-chinese').nameZh,'有鸭餐馆');
});

test('the guide never names or links media outlets',()=>{
  const text=JSON.stringify(data);
  assert.doesNotMatch(text,/spinoff/i);
});

test('the cuisine row has six groups in both languages and keeps the occasion row untouched',async()=>{
  const {FOOD_CUISINES,FOOD_OCCASIONS,DEFAULT_CUISINE,isCuisine}=await model();
  assert.deepEqual(FOOD_CUISINES.map(c=>c.zh),['中餐','东南亚','日料和韩餐','咖啡馆、早午餐和甜品','汉堡、披萨和酒馆','西餐和牛排']);
  for(const c of FOOD_CUISINES)assert.ok(c.id&&c.zh&&c.en,c.id);
  assert.equal(new Set(FOOD_CUISINES.map(c=>c.id)).size,FOOD_CUISINES.length);
  assert.equal(DEFAULT_CUISINE,'all');
  assert.ok(isCuisine('all')&&isCuisine('chinese')&&!isCuisine('hotpot')&&!isCuisine(''));
  assert.equal(FOOD_OCCASIONS.length,10);
});

test('hot pot and malatang sit under Chinese, and the four places Frank reassigned are classified',async()=>{
  const {FOOD_CUISINES,inCuisine}=await model();
  const ids=new Set(FOOD_CUISINES.map(c=>c.id));
  for(const p of data.places)for(const c of p.cuisines)assert.ok(ids.has(c),p.id+' '+c);
  const chinese=inCuisine(data.places,'chinese').map(p=>p.id);
  for(const id of ['king-of-skewers-hamilton','mala-one-hamilton','mini-hotpot-hamilton','nan-hotpot-hamilton'])assert.ok(chinese.includes(id),id);
  assert.ok(!FOOD_CUISINES.some(c=>/火锅|hot ?pot/i.test(c.zh+c.en)));
  for(const id of ['iguana','regatta','thyme-square'])assert.deepEqual(data.places.find(p=>p.id===id).cuisines,['western-steak'],id);
  assert.deepEqual(data.places.find(p=>p.id==='valentines-hamilton').cuisines,['southeast-asian']);
  assert.deepEqual(data.places.filter(p=>p.cuisines.length===0).map(p=>p.id),[]);
});

test('cuisine filter keeps "all" complete and counts follow the occasion',async()=>{
  const {FOOD_CUISINES,DEFAULT_CUISINE,inCuisine,cuisineCounts,placesFor}=await model();
  assert.equal(inCuisine(data.places,DEFAULT_CUISINE).length,data.places.length);
  const grouped=cuisineCounts(data.places);
  assert.deepEqual(grouped,{all:58,chinese:21,'southeast-asian':8,'japanese-korean':4,'cafe-dessert':9,'burgers-pizza-pub':8,'western-steak':9});
  const parents=placesFor(data.places,'parents');
  const counts=cuisineCounts(parents);
  assert.equal(counts.all,parents.length);
  for(const c of FOOD_CUISINES){
    const hit=inCuisine(parents,c.id);
    assert.equal(counts[c.id],hit.length,c.id);
    assert.ok(hit.every(p=>p.occasions.some(o=>o.id==='parents')&&p.cuisines.includes(c.id)),c.id);
  }
  assert.equal(inCuisine([],'chinese').length,0);
});

test('"全部餐厅" is the first occasion-row button, shows all 58 by name, and leaves the default and other lists alone',async()=>{
  const {ALL_RESTAURANTS_ID,DEFAULT_OCCASION,FOOD_OCCASIONS,PERKS_ID,isOccasion,placesFor,cuisineCounts,inCuisine,FOOD_CUISINES}=await model();
  assert.equal(ALL_RESTAURANTS_ID,'all');
  assert.ok(isOccasion(ALL_RESTAURANTS_ID));
  assert.equal(DEFAULT_OCCASION,'parents');
  assert.equal(FOOD_OCCASIONS.length,10);
  assert.ok(!FOOD_OCCASIONS.some(o=>o.id===ALL_RESTAURANTS_ID));
  const all=placesFor(data.places,ALL_RESTAURANTS_ID);
  assert.equal(all.length,58);
  assert.equal(all.length,data.places.length);
  const names=all.map(p=>p.name);
  assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b)));
  const counts=cuisineCounts(all);
  assert.equal(counts.all,58);
  for(const c of FOOD_CUISINES)assert.equal(counts[c.id],inCuisine(data.places,c.id).length,c.id);
  const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../src/FoodGuide.tsx'),'utf8');
  assert.match(src,/const options = \[\{ id: ALL_RESTAURANTS_ID, zh: '全部餐厅', en: 'All restaurants' \}, \.\.\.FOOD_OCCASIONS, \{ id: PERKS_ID, zh: '生日福利', en: 'Birthday perks' \}\]/);
  assert.ok(PERKS_ID==='perks');
});

test('the Local Living overview "全部餐厅" link opens Tron Eats with ?o=all; other dining links unchanged',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const hub=fs.readFileSync(path.join(__dirname,'../src/LivingHub.tsx'),'utf8');
  assert.match(hub,/<a className="hl-hub-chip-all" href=\{href\('living', 'dining'\) \+ '\?o=' \+ ALL_RESTAURANTS_ID\}>\{t\('全部餐厅', 'All places'\)\}/);
  const fg=fs.readFileSync(path.join(__dirname,'../src/food-guide.mjs'),'utf8');
  assert.match(fg,/export const ALL_RESTAURANTS_ID = 'all';/);
  assert.match(fg,/export const DEFAULT_OCCASION = 'parents';/);
});
