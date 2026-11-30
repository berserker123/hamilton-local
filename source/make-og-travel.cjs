// Generates public/og-travel-auckland.jpg (1200x630), the share image for /travel/auckland/.
// Plain text on the site's cream colour: no photo behind text (design rule).
const path = require('node:path');
const { chromium } = require('playwright');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:1200px;height:630px;background:#E6DFD5;font-family:"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif;color:#2A211B}
.wrap{box-sizing:border-box;height:630px;padding:72px 84px;display:flex;flex-direction:column;justify-content:space-between;border-left:24px solid #4E5C26}
.kicker{font-size:30px;color:#66574A;font-weight:700;letter-spacing:2px}
h1{margin:18px 0 0;font-size:82px;line-height:1.2;font-weight:800}
.modes{display:flex;gap:16px;flex-wrap:wrap}
.modes span{padding:10px 26px;border:2px solid #C9BBA9;border-radius:999px;font-size:32px;font-weight:700;background:#EFEAE2}
.brand{font-size:30px;font-weight:700;color:#A3461E}
</style></head><body><div class="wrap">
<div><div class="kicker">汉密尔顿 ⇄ 奥克兰 · 出行全攻略</div><h1>汉密尔顿去奥克兰<br>怎么走？</h1></div>
<div class="modes"><span>开车</span><span>拼车</span><span>大巴</span><span>火车</span><span>机场接送</span></div>
<div class="brand">Hamilton Local · 汉密尔顿生活指南</div>
</div></body></html>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html);
  const out = path.join(__dirname, 'public', 'og-travel-auckland.jpg');
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  await browser.close();
  console.log('OG_OK ' + out);
})();
