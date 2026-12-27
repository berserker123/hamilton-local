const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const {DatabaseSync}=require('node:sqlite');
function load(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const dir='workers/car-reminders';
const logic=load(dir+'/src/logic.ts');
const email=load(dir+'/src/email.ts');
const worker=load(dir+'/src/index.ts');

// 用 node:sqlite 模拟 Cloudflare D1
function fakeD1(){
  const db=new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;'+fs.readFileSync(dir+'/schema.sql','utf8'));
  const stmt=(sql,args=[])=>({
    bind:(...a)=>stmt(sql,a),
    first:async()=>db.prepare(sql).get(...args)??null,
    all:async()=>({results:db.prepare(sql).all(...args)}),
    run:async()=>db.prepare(sql).run(...args),
  });
  return {db,prepare:sql=>stmt(sql),batch:async list=>{db.exec('BEGIN');try{for(const s of list)await s.run();db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}};
}
function setup(){
  const DB=fakeD1();
  const sent=[];
  global.fetch=async(url,init)=>{sent.push({url,body:JSON.parse(init.body)});return {ok:true,text:async()=>''};};
  const env={DB,RESEND_API_KEY:'k',SITE_URL:'https://hamiltonlocal.nz',API_URL:'https://api.example',FROM_EMAIL:'Hamilton Local <r@hamiltonlocal.nz>',LEAD_MONTHS:'1,0'};
  const call=(p,init={})=>worker.default.fetch(new Request('https://api.example'+p,{...init,headers:{'Content-Type':'application/json',Origin:'https://hamiltonlocal.nz',...(init.headers||{})}}),env);
  return {DB,env,sent,call};
}
const nz=(y,m,d)=>new Date(Date.UTC(y,m-1,d,0,0));// UTC 0 点 = 新西兰当天中午

test('nzDate uses Auckland time across midnight',()=>{
  assert.deepEqual(logic.nzDate(new Date('2026-12-31T11:30:00Z')),{year:2027,month:1,day:1});
  assert.deepEqual(logic.nzDate(new Date('2026-12-31T10:30:00Z')),{year:2026,month:12,day:31});
});

test('addMonths wraps years',()=>{
  assert.deepEqual(logic.addMonths({year:2026,month:12},1),{year:2027,month:1});
  assert.deepEqual(logic.addMonths({year:2027,month:1},-1),{year:2026,month:12});
});

test('cleanVehicles: needs at least one month, caps at 5 cars, strips markup from labels',()=>{
  const today={year:2026,month:12};
  assert.equal(logic.cleanVehicles([],today).error,'no_vehicle');
  assert.equal(logic.cleanVehicles([{}],today).error,'no_month');
  assert.equal(logic.cleanVehicles([{wofMonth:13}],today).error,'bad_date');
  assert.equal(logic.cleanVehicles([{wofMonth:3,wofYear:2040}],today).error,'bad_date');
  assert.equal(logic.cleanVehicles(Array(6).fill({wofMonth:1}),today).error,'too_many');
  const ok=logic.cleanVehicles([{label:'<b>白色</b>那辆',wofMonth:'3',regoMonth:'',regoYear:2027}],today);
  assert.ok(ok.ok);
  assert.deepEqual(ok.vehicles[0],{label:'b白色/b那辆',wof_month:3,wof_year:null,rego_month:null,rego_year:null});
});

test('dueReminders: one month before and in the due month; year-less items repeat every year',()=>{
  const v={id:1,label:null,wof_month:3,wof_year:null,rego_month:3,rego_year:2027};
  const leads=[1,0];
  const feb=logic.dueReminders([v],{year:2027,month:2},leads,new Set());
  assert.deepEqual(feb.map(i=>[i.kind,i.due,i.stage]),[['wof','2027-03',1],['rego','2027-03',1]]);
  const mar=logic.dueReminders([v],{year:2027,month:3},leads,new Set());
  assert.deepEqual(mar.map(i=>[i.kind,i.stage]),[['wof',0],['rego',0]]);
  // 填了年份的 rego 明年不再提醒，没填年份的 WOF 每年提醒
  const next=logic.dueReminders([v],{year:2028,month:2},leads,new Set());
  assert.deepEqual(next.map(i=>i.kind),['wof']);
  assert.equal(logic.dueReminders([v],{year:2027,month:1},leads,new Set()).length,0);
  const sentKeys=new Set([logic.sentKey(1,'wof','2027-03',1)]);
  assert.deepEqual(logic.dueReminders([v],{year:2027,month:2},leads,sentKeys).map(i=>i.kind),['rego']);
});

test('parseLeadMonths falls back to 1,0',()=>{
  assert.deepEqual(logic.parseLeadMonths(undefined),[1,0]);
  assert.deepEqual(logic.parseLeadMonths('0,2'),[2,0]);
  assert.deepEqual(logic.parseLeadMonths('x'),[1,0]);
});

test('reminder email is Chinese, names the car and links to manage and NZTA',()=>{
  const mail=email.reminderMail([{vehicleId:1,label:'<小白>',kind:'rego',due:'2027-03',stage:1}],'https://hamiltonlocal.nz/tools/car/?m=abc');
  assert.equal(mail.subject,'【车务提醒】Rego下个月到期');
  assert.ok(mail.text.includes('3 月'));
  assert.ok(mail.html.includes('&lt;小白&gt;'));
  assert.ok(!mail.html.includes('<小白>'));
  assert.ok(mail.html.includes(email.REGO_RENEW_URL));
  assert.ok(mail.text.includes('退订'));
});

test('subscribe → confirm → reminders end to end, no duplicates on rerun',async()=>{
  const {DB,env,sent,call}=setup();
  const res=await call('/subscribe',{method:'POST',body:JSON.stringify({email:'A@Example.com',vehicles:[{wofMonth:1,regoMonth:2}]})});
  assert.equal(res.status,200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),'https://hamiltonlocal.nz');
  assert.equal(sent.length,1);
  assert.match(sent[0].body.subject,/请确认/);
  const sub=DB.db.prepare('SELECT * FROM subscribers').get();
  assert.equal(sub.email,'a@example.com');
  // 没确认前不发提醒
  assert.equal((await worker.runReminders(env,nz(2026,12,20))).emails,0);
  const conf=await call('/confirm?t='+sub.token);
  assert.equal(conf.status,302);
  assert.equal(conf.headers.get('Location'),`https://hamiltonlocal.nz/tools/car/?m=${sub.token}&car=confirmed`);
  const r1=await worker.runReminders(env,nz(2026,12,20));
  assert.deepEqual(r1,{emails:1,items:1});// WOF 1 月到期，12 月提醒
  const mail=sent.at(-1).body;
  assert.match(mail.subject,/WOF下个月到期/);
  assert.equal(mail.headers['List-Unsubscribe-Post'],'List-Unsubscribe=One-Click');
  assert.equal((await worker.runReminders(env,nz(2026,12,21))).emails,0);
  const jan=await worker.runReminders(env,nz(2027,1,1));
  assert.deepEqual(jan,{emails:1,items:2});// WOF 当月 + rego 下个月，合成一封
});

test('a confirmed address is not overwritten by a new signup; it gets its manage link instead',async()=>{
  const {DB,sent,call}=setup();
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'b@example.com',vehicles:[{wofMonth:5}]})});
  const sub=DB.db.prepare('SELECT * FROM subscribers').get();
  await call('/confirm?t='+sub.token);
  DB.db.prepare('UPDATE subscribers SET confirm_sent_at = NULL').run();
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'b@example.com',vehicles:[{wofMonth:9}]})});
  assert.equal(DB.db.prepare('SELECT wof_month FROM vehicles').get().wof_month,5);
  assert.match(sent.at(-1).body.subject,/已经开通/);
  assert.ok(sent.at(-1).body.text.includes('/tools/car/?m='+sub.token));
});

test('confirmation email is not resent within 10 minutes; honeypot sends nothing',async()=>{
  const {sent,call}=setup();
  const body=JSON.stringify({email:'c@example.com',vehicles:[{regoMonth:4}]});
  await call('/subscribe',{method:'POST',body});
  await call('/subscribe',{method:'POST',body});
  assert.equal(sent.length,1);
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'d@example.com',vehicles:[{regoMonth:4}],website:'x'})});
  assert.equal(sent.length,1);
});

test('manage: read masked email, change months, one-click unsubscribe deletes everything',async()=>{
  const {DB,call}=setup();
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'frankly@example.com',vehicles:[{label:'车一',wofMonth:5},{regoMonth:7,regoYear:2027}]})});
  const {token}=DB.db.prepare('SELECT token FROM subscribers').get();
  const got=await (await call('/manage?t='+token)).json();
  assert.equal(got.email,'fr*****@example.com');
  assert.equal(got.vehicles.length,2);
  assert.equal(got.vehicles[0].label,'车一');
  const upd=await call('/manage',{method:'POST',body:JSON.stringify({t:token,vehicles:[{wofMonth:6}]})});
  assert.equal(upd.status,200);
  assert.deepEqual(DB.db.prepare('SELECT wof_month FROM vehicles').all().map(r=>r.wof_month),[6]);
  assert.ok(DB.db.prepare('SELECT confirmed_at FROM subscribers').get().confirmed_at);
  assert.equal((await call('/manage?t='+'0'.repeat(48))).status,404);
  await call('/unsubscribe?t='+token,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'List-Unsubscribe=One-Click'});
  assert.equal(DB.db.prepare('SELECT COUNT(*) n FROM subscribers').get().n,0);
  assert.equal(DB.db.prepare('SELECT COUNT(*) n FROM vehicles').get().n,0);
});

test('unconfirmed signups are deleted after 7 days',async()=>{
  const {DB,env,call}=setup();
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'e@example.com',vehicles:[{wofMonth:5}]})});
  DB.db.prepare("UPDATE subscribers SET created_at = '2026-01-01T00:00:00Z'").run();
  await worker.runReminders(env,nz(2026,12,20));
  assert.equal(DB.db.prepare('SELECT COUNT(*) n FROM subscribers').get().n,0);
});

test('other origins get no CORS header',async()=>{
  const {call}=setup();
  const res=await call('/manage?t=x',{headers:{Origin:'https://evil.example'}});
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),null);
});

// 页面部分
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
function loadUi(entry){const r=esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,external:['react','react-dom','lucide-react'],loader:{'.json':'json'}});const m={exports:{}};new Function('module','exports','require',r.outputFiles[0].text)(m,m.exports,require);return m.exports;}
const model=loadUi('src/car-model.ts');
const {CarReminders}=loadUi('src/CarReminders.tsx');

test('page renders the form with privacy promise and lead time from config',()=>{
  const html=renderToStaticMarkup(React.createElement(CarReminders,{t:zh=>zh}));
  assert.ok(html.includes('WOF / Rego 中文到期提醒'));
  assert.ok(html.includes('到期前一个月和到期当月的 1 号各发一封邮件'));
  assert.ok(html.includes('不收车牌、姓名、地址'));
  assert.match(html,/<input[^>]*id="car-email"[^>]*type="email"/);
  assert.match(html,/href="\/privacy\/"/);
  assert.ok(!/Frank/i.test(html));
});

test('no API yet: nothing is sent and the form says it is coming soon',async()=>{
  let called=false;
  const f=async()=>{called=true;return {ok:true,status:200,json:async()=>({})};};
  const rows=[{...model.emptyRow(),wofMonth:'3'}];
  assert.equal(await model.subscribeCars({apiBase:'',leadMonths:[1,0]},'a@b.co',rows,'',f),'soon');
  assert.equal(called,false);
  assert.equal(await model.subscribeCars({apiBase:'https://x',leadMonths:[1,0]},'bad',rows,'',f),'invalid');
  assert.equal(await model.subscribeCars({apiBase:'https://x',leadMonths:[1,0]},'a@b.co',[model.emptyRow()],'',f),'no_month');
});

test('payload drops a year when its month is cleared and round-trips server rows',async()=>{
  let body;
  const f=async(url,init)=>{body={url,...JSON.parse(init.body)};return {ok:true,status:200,json:async()=>({})};};
  const rows=[{label:' 小白 ',wofMonth:'3',wofYear:'2027',regoMonth:'',regoYear:'2028'}];
  assert.equal(await model.subscribeCars({apiBase:'https://x',leadMonths:[1,0]},'a@b.co',rows,'',f),'ok');
  assert.equal(body.url,'https://x/subscribe');
  assert.deepEqual(body.vehicles,[{label:'小白',wofMonth:3,wofYear:2027,regoMonth:null,regoYear:null}]);
  assert.equal(body.lang,'zh');
  assert.deepEqual(model.fromServer([{label:null,wof_month:3,wof_year:null,rego_month:7,rego_year:2027}]),[{label:'',wofMonth:'3',wofYear:'',regoMonth:'7',regoYear:'2027'}]);
});

test('/tools/car/ is a tool tab with its own Chinese title',async()=>{
  const {PAGES}=await import(require('node:url').pathToFileURL(path.resolve('src/site-routes.mjs')).href);
  const page=PAGES.find(p=>p.path==='/tools/car/');
  assert.ok(page);
  assert.match(page.zh.title,/WOF 和 Rego 到期中文邮件提醒/);
});

test('English sign-ups get English emails and English manage links',async()=>{
  const {DB,env,sent,call}=setup();
  await call('/subscribe',{method:'POST',body:JSON.stringify({email:'kiwi@example.com',lang:'en',vehicles:[{label:'Ute',regoMonth:1}]})});
  assert.equal(sent[0].body.subject,'Please confirm your WOF & rego reminders');
  const sub=DB.db.prepare('SELECT * FROM subscribers').get();
  assert.equal(sub.lang,'en');
  const conf=await call('/confirm?t='+sub.token);
  assert.equal(conf.headers.get('Location'),`https://hamiltonlocal.nz/tools/car/?m=${sub.token}&lang=en&car=confirmed`);
  await worker.runReminders(env,nz(2026,12,20));
  const mail=sent.at(-1).body;
  assert.equal(mail.subject,'Reminder: Rego due next month');
  assert.ok(mail.text.includes('“Ute”: Rego is due next month (January)'));
  assert.ok(mail.text.includes('&lang=en'));
  assert.ok(!/[\u4e00-\u9fff]/.test(mail.text));
});

test('migration adds the language column to a database made with the first schema',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(dir+'/schema.sql','utf8').replace(/\r\n/g,'\n').replace("  lang TEXT NOT NULL DEFAULT 'zh',     -- 邮件语言：zh / en，跟登记时的网页语言\n",''));
  db.exec(fs.readFileSync(dir+'/migrations/0002_lang.sql','utf8'));
  assert.ok(db.prepare('PRAGMA table_info(subscribers)').all().some(c=>c.name==='lang'));
});

// 限流（2026-12-26）
const sub=(call,email,ip)=>call('/subscribe',{method:'POST',headers:ip?{'CF-Connecting-IP':ip}:{},body:JSON.stringify({email,vehicles:[{wofMonth:5}]})});

test('one IP can sign up at most 5 times an hour; other IPs are not affected; no raw IP is stored',async()=>{
  const {DB,sent,call}=setup();
  for(let i=0;i<5;i++)assert.equal((await sub(call,`u${i}@example.com`,'203.0.113.7')).status,200);
  const blocked=await sub(call,'u5@example.com','203.0.113.7');
  assert.equal(blocked.status,429);
  assert.equal((await blocked.json()).error,'rate_limited');
  assert.equal(DB.db.prepare("SELECT COUNT(*) n FROM subscribers WHERE email='u5@example.com'").get().n,0);
  assert.equal(sent.length,5);
  assert.equal((await sub(call,'v@example.com','198.51.100.2')).status,200);
  const dump=JSON.stringify(DB.db.prepare('SELECT * FROM rate_hits').all());
  assert.ok(!dump.includes('203.0.113.7')&&!dump.includes('198.51.100.2'));
});

test('confirmation emails stop at 30 a day across all IPs, and nothing is saved once the cap is hit',async()=>{
  const {DB,sent,call}=setup();
  for(let i=0;i<30;i++)assert.equal((await sub(call,`c${i}@example.com`,`10.0.${i}.1`)).status,200);
  const busy=await sub(call,'late@example.com','10.9.9.9');
  assert.equal(busy.status,429);
  assert.equal((await busy.json()).error,'busy');
  assert.equal(sent.length,30);
  assert.equal(DB.db.prepare("SELECT COUNT(*) n FROM subscribers WHERE email='late@example.com'").get().n,0);
});

test('reminders use what is left of the 95-a-day budget after confirmation emails',async()=>{
  const {DB,env,sent}=setup();
  const now=nz(2026,12,20), day='2026-12-20';
  DB.db.prepare("INSERT INTO send_log (day, kind, count) VALUES (?, 'confirm', 93)").run(day);
  for(let i=0;i<4;i++){
    DB.db.prepare("INSERT INTO subscribers (email, token, lang, confirmed_at, created_at) VALUES (?, ?, 'zh', ?, ?)").run(`r${i}@example.com`,String(i).padStart(48,'a'),day,day);
    DB.db.prepare('INSERT INTO vehicles (subscriber_id, wof_month) VALUES (?, 1)').run(i+1);
  }
  const r=await worker.runReminders(env,now);
  assert.equal(r.emails,2);
  assert.equal(sent.length,2);
  assert.equal(DB.db.prepare("SELECT count FROM send_log WHERE kind='reminder'").get().count,2);
  // 第二天额度恢复，剩下两位补发
  assert.equal((await worker.runReminders(env,nz(2026,12,21))).emails,2);
});

test('the page says to try tomorrow when the API answers 429',async()=>{
  const f=async()=>({ok:false,status:429,json:async()=>({error:'busy'})});
  assert.equal(await model.subscribeCars({apiBase:'https://x',leadMonths:[1,0]},'a@b.co',[{...model.emptyRow(),wofMonth:'3'}],'',f),'busy');
});

test('rate-limit migration creates its tables on a database made before it',()=>{
  const db=new DatabaseSync(':memory:');
  const full=fs.readFileSync(dir+'/schema.sql','utf8');
  db.exec(full.slice(0,full.indexOf('-- 限流')));
  db.exec(fs.readFileSync(dir+'/migrations/0003_rate_limit.sql','utf8'));
  const names=db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r=>r.name);
  assert.ok(names.includes('rate_hits')&&names.includes('send_log'));
});
