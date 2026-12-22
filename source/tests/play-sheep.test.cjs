const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
test('剪羊毛 is a standalone page with its own share image, counter and a way back',()=>{
  const html=read('dist/play/sheep/index.html');
  assert.ok(html.includes('<link rel="canonical" href="https://hamiltonlocal.nz/play/sheep/">'));
  assert.ok(html.includes('https://hamiltonlocal.nz/play/sheep/og.jpg')&&fs.existsSync(path.join(root,'dist/play/sheep/og.jpg')));
  assert.equal(html.split('Cloudflare Web Analytics').length-1,1);
  assert.match(html,/id="back" href="\/tools\/other\/"/);
  assert.equal(html,fs.readFileSync(path.resolve(root,'../play/sheep/index.html'),'utf8'),'deployed copy matches the build');
});
test('其他工具 links to 剪羊毛 in both languages',()=>{
  const app=read('src/App.tsx');
  assert.ok(app.includes('href="/play/sheep/"')&&app.includes('剪羊毛 · 解压小游戏')&&app.includes('Shear the sheep'));
});
test('the homepage no longer shows the sheep; the game stays under other tools',()=>{
  assert.ok(!read('src/App.tsx').includes('HomeSheep'));
});
