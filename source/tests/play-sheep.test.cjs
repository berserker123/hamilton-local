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
test('the homepage hero sheep opens the game and keeps the heavy loop out of first paint',()=>{
  const c=read('src/HomeSheep.tsx');
  assert.ok(c.includes('href="/play/sheep/"')&&c.includes("addEventListener('load'")&&c.includes('saveData')&&c.includes('prefers-reduced-motion'));
  const size=n=>fs.statSync(path.join(root,'dist/play/sheep',n)).size;
  assert.ok(size('still.webp')<60*1024,'still');assert.ok(size('loop.webp')<800*1024,'loop');
});
