// 录首页横幅用的循环动图（透明背景）：推一道 → 毛卷掉下 → 毛长回来
// 用法：node record-home.cjs，生成 home/sheep.webp（动图）和 home/sheep-still.webp（静态图）
const { chromium } = require('F:/Bo/hamilton-local-preview/source/node_modules/playwright-core');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const tmp = path.join(__dirname, 'home', 'frames');
fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
(async () => {
  const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(fs.existsSync);
  const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 600, height: 500 }, deviceScaleFactor: 2, reducedMotion: 'reduce' }); // 不呼吸不晃，没动的毛不占体积
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; }); // 时间由脚本推进
  await p.goto('file:///' + path.join(__dirname, 'dist/index.html').replace(/\\/g, '/'));
  const frames = await p.evaluate(async () => {
    const c = document.getElementById('c'), S = __shear, out = [], YAW = Math.PI + .62, PITCH = .14;
    const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, bubbles: true }));
    const tick = () => { for (let i = 0; i < 4; i++) { S.turn(YAW, PITCH); S.aim(-1, .04, 0); S.step(.025); } };
    const shot = () => { tick(); S.render(); out.push(c.toDataURL('image/png')); };
    const X0 = 452, X1 = 250, Y = 268, ease = (t) => t * t * (3 - 2 * t);
    S.turn(YAW, PITCH); S.hat(true);
    // 先暗中推一小段，让推子朝左
    for (let i = 0; i <= 20; i++) { ev('pointermove', 560 - i * 5.4, Y); tick(); }
    for (let i = 0; i < 25; i++) tick();
    for (let i = 0; i < 4; i++) shot();
    ev('pointerdown', X0, Y); for (let i = 1; i <= 17; i++) { ev('pointermove', X0 + (X1 - X0) * ease(i / 17), Y + 6 * Math.sin(i / 17 * 3)); shot(); }
    ev('pointerup', X1, Y); for (let i = 0; i < 10; i++) { ev('pointermove', X1 + (X0 - X1) * ease(i / 9), Y); shot(); }
    document.getElementById('grow').click();
    for (let i = 0; i < 14; i++) { shot(); }
    for (let i = 0; i < 22; i++) out.push(out[out.length - 1]); // 歇两秒再剪，不一直晃眼
    return out;
  });
  frames.forEach((f, i) => fs.writeFileSync(path.join(tmp, String(i).padStart(3, '0') + '.png'), Buffer.from(f.split(',')[1], 'base64')));
  await b.close();
  const seq = path.join(tmp, '%03d.png'), home = path.join(__dirname, 'home');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '10', '-i', seq, '-vf', 'crop=1044:860:156:66,scale=380:-2:flags=lanczos', '-c:v', 'libwebp_anim', '-pix_fmt', 'yuva420p', '-q:v', '38', '-compression_level', '6', '-loop', '0', path.join(home, 'sheep.webp')]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(tmp, '014.png'), '-vf', 'crop=1044:860:156:66,scale=420:-2:flags=lanczos', '-c:v', 'libwebp', '-pix_fmt', 'yuva420p', '-q:v', '80', path.join(home, 'sheep-still.webp')]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '12.5', '-i', seq, '-vf', "select='not(mod(n,6))',scale=360:-1,tile=5x2", '-frames:v', '1', path.join(home, 'sheet.png')]);
  for (const f of ['sheep.webp', 'sheep-still.webp']) console.log(f, Math.round(fs.statSync(path.join(home, f)).size / 1024) + ' KB', frames.length + ' 帧');
})().catch((e) => { console.error(e); process.exit(1); });
