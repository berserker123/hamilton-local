const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),site=path.resolve(root,'..');
test('wallpaper page is deployed with its counter and every file it links to',()=>{
  const html=fs.readFileSync(path.join(root,'dist/wallpapers/index.html'),'utf8');
  assert.equal(html,fs.readFileSync(path.join(site,'wallpapers/index.html'),'utf8'),'deployed copy matches the build');
  assert.equal(html.split('Cloudflare Web Analytics').length-1,1);
  const files=new Set([...html.matchAll(/(?:href|src)="(img\/[^"]+)"/g)].map(m=>m[1]));
  assert.equal(files.size,25,'12 originals, 12 thumbnails and the zip');
  for(const f of files)assert.ok(fs.existsSync(path.join(site,'wallpapers',f)),f);
});
