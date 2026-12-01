const {test}=require('node:test');
const assert=require('node:assert/strict');
const model=()=>import('../src/table-model.mjs');
const head=['学校','类型','2025','EQI','学区','阅读 / 写作 / 数学'];
const rows=[
  ['Beta High','公立','58.0%','429','有','大部分'],
  ['Alpha College *','公立','29.0%','527','有','过半'],
  ['Gamma School','整合','90.5%','391','无','大部分'],
  ['Delta Private','私立','85.3%','—','无','—'],
];

test('only the name and numeric columns sort; ERO wording neither sorts nor filters',async()=>{
  const {sortableColumns,filterColumns}=await model();
  assert.deepEqual(sortableColumns(head,rows),[true,false,true,true,false,false]);
  const f=filterColumns(head,rows);
  assert.deepEqual(f[1],['公立','整合','私立']);
  assert.deepEqual(f[4],['有','无']);
  assert.equal(f[5],null,'ERO wording is never a filter');
  assert.equal(f[0],null);
});

test('default keeps the article order; filters and search narrow it',async()=>{
  const {applyTable}=await model();
  assert.deepEqual(applyTable(rows).map(r=>r[0]),rows.map(r=>r[0]));
  assert.deepEqual(applyTable(rows,{filters:{1:'公立'}}).map(r=>r[0]),['Beta High','Alpha College *']);
  assert.deepEqual(applyTable(rows,{query:'alpha'}).map(r=>r[0]),['Alpha College *']);
});

test('numeric sort puts blanks last both ways; header clicks cycle back to the article order',async()=>{
  const {applyTable,nextSort}=await model();
  assert.deepEqual(applyTable(rows,{sortCol:3,sortDir:'desc'}).map(r=>r[3]),['527','429','391','—']);
  assert.deepEqual(applyTable(rows,{sortCol:3,sortDir:'asc'}).map(r=>r[3]),['391','429','527','—']);
  let s={sortCol:null,sortDir:'desc'};
  s=nextSort(s,2);assert.deepEqual(s,{sortCol:2,sortDir:'desc'});
  s=nextSort(s,2);assert.deepEqual(s,{sortCol:2,sortDir:'asc'});
  s=nextSort(s,2);assert.equal(s.sortCol,null);
  assert.deepEqual(nextSort({sortCol:null,sortDir:'desc'},0),{sortCol:0,sortDir:'asc'});
});

test('long-read school tables have no rank-number column',()=>{
  const bodies=require('../src/data/talk-long.json');
  for(const [id,body] of Object.entries(bodies)){
    for(const line of body.split('\n').filter(l=>/^\|\s*学校/.test(l)))
      assert.doesNotMatch(line,/排名|名次|Rank/i,id);
  }
});
