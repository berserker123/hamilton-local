// 打包成一个独立的 html。dist/index.html 是单独版，site/index.html 是 Hamilton Local 网站版
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const r = await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const page = readFileSync('src/page.html', 'utf8');
const url = 'https://hamiltonlocal.nz/play/sheep/', desc = '给一只胖绵羊剪毛：推一推、转一转，还能换装拍照。手机和电脑都能玩。';
const head = `<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="剪羊毛 · Hamilton Local">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hamilton Local">
<meta property="og:image" content="${url}og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#E6DFD5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1e1d1a" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hamilton Local">`;
const back = '<a id="back" href="/tools/other/" data-en="Back to Hamilton Local">返回 Hamilton Local</a>';
for (const [dir, h, b] of [['dist', '', ''], ['site', head, back]]) {
  let s = page.replace('<!--HEAD-->', () => h).replace('<!--BACK-->', () => b);
  if (h) s = s.replace('<title>剪羊毛</title>', '<title>剪羊毛 · Hamilton Local</title>').replace(/<meta name="claude:search"[^>]*>\n/, '');
  s = s.replace('/*BUNDLE*/', () => js);
  mkdirSync(dir, { recursive: true }); writeFileSync(dir + '/index.html', s);
  console.log(dir + '/index.html', Math.round(s.length / 1024) + ' KB');
}
