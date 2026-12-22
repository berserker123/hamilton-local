import {APP_CAMPAIGNS,APP_PATH,androidLink,iosLink} from './app-links.mjs';

// /app/ (2026-12-16): where the footer QR code points. A small standalone page, not an SPA route.
// - iPhone/iPad in a normal browser: goes straight to the App Store (campaign web-qr).
// - Inside WeChat: the App Store link is blocked there, so it says to open the page in the browser first.
// - Android and computers: shows the buttons (Android says "coming soon" until there is a link).
// The green theme-color stays first: browsers use the first match, so the site-wide pair after it does not change the toolbar.
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

export const APP_LANDING_FILES=['app/index.html'];

export function renderAppLanding(counter){
  const ios=iosLink(APP_CAMPAIGNS.landing),android=androidLink();
  const btn=(href,label)=>`<a class="btn" href="${esc(href)}">${label}</a>`;
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>下载 Hamilton Local 手机 app</title>
<meta name="description" content="Hamilton Local 汉密尔顿生活指南手机 app：本周活动、屯里食堂、屯里二三事。">
<link rel="canonical" href="https://hamiltonlocal.nz${APP_PATH}">
${ios?`<meta name="apple-itunes-app" content="app-id=6844825787">`:''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="theme-color" content="#1F3A2E">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="theme-color" content="#E6DFD5" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1e1d1a" media="(prefers-color-scheme: dark)">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hamilton Local">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;background:#1F3A2E;color:#F5F1E8;font:16px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif}
main{width:100%;max-width:380px;text-align:center}
.icon{width:88px;height:88px;border-radius:20px;background:#F5F1E8}
h1{margin:16px 0 4px;font-size:24px;line-height:1.3}
.sub{margin:0 0 24px;color:#C9D3CB}
.btn{display:block;margin:10px 0;padding:14px;border-radius:999px;background:#C8693F;color:#fff;font-weight:600;text-decoration:none}
.soon{display:block;margin:10px 0;padding:12px;border-radius:999px;border:1px solid rgba(255,255,255,.2);color:#C9D3CB;font-size:14px}
.wx{display:none;margin:0 0 20px;padding:16px;border-radius:14px;background:#F5F1E8;color:#1F3A2E;text-align:left}
.wx b{display:block;font-size:17px;margin-bottom:4px}
.is-wx .wx{display:block}.is-wx .arrow{display:block}
.arrow{display:none;position:fixed;top:6px;right:18px;font-size:34px;line-height:1;color:#F5F1E8}
.home{display:inline-block;margin-top:20px;color:#C9D3CB;font-size:14px}
</style></head>
<body><div class="arrow" aria-hidden="true">↗</div><main>
<img class="icon" src="/icon-192.png" width="88" height="88" alt="">
<h1>Hamilton Local</h1>
<p class="sub">汉密尔顿生活指南 · 本周活动、屯里食堂、屯里二三事</p>
<div class="wx" role="note"><b>微信里不能直接下载</b>点右上角「···」，选「在浏览器打开」，再点下面的按钮。</div>
${ios?btn(ios,'App Store 下载（iPhone / iPad）'):'<span class="soon">iPhone 版即将推出</span>'}
${android?btn(android,'安卓下载'):'<span class="soon">安卓版测试中，即将上架</span>'}
<a class="home" href="/">先逛逛网站 →</a>
</main>
<script>(function(){var ua=navigator.userAgent,wx=/MicroMessenger/i.test(ua),ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
if(wx){document.documentElement.className='is-wx';return;}
var to=${JSON.stringify(ios)};if(ios&&to)location.replace(to);})();</script>
${counter}
</body></html>
`;
}
