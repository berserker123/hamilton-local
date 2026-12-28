// Renders 1200x630 Tron Talk covers in the same style as the school-guide covers.
// Every number on a cover comes from that article's own facts in src/data/river-talk.json.
// Run: node make-talk-covers.cjs
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const COVERS = [
  { id: 'hamilton-budget-rates-2027', bg: '#2f3d4f', lines: ['市长预算草案', 'rates 明年'], mark: '涨 4.8%',
    sub: '2027 年 3 月 5 日起征求意见',
    stats: [['第二年', '4%', '2028/29 年'], ['之后八年', '3.5%', '每年涨幅']] },
  { id: 'ai-storytelling-10-minutes', bg: '#2d3f5c', lines: ['每天 10 分钟', '陪孩子用 AI '], mark: '讲故事',
    sub: '家长拿手机 · 孩子开口讲 · AI 只提问',
    stats: [['每天', '10 分钟', '分 5 步走完'], ['最重要的一步', '复述', '不看提示讲一遍']] },
  { id: 'fairfield-wastewater-tanks', bg: '#3b4a2a', lines: ['Fairfield Park', '地下要修'], mark: '污水池',
    sub: 'IAWAI 计划 · 12 月 11 日前可提意见',
    stats: [['第一座', '4000 m³', '预计 2028 年开工'], ['第二座', '2000 m³', '至少 10 年后再装']] },
  { id: 'level-1-just-landed', bg: '#214b3a', lines: ['第一关', '刚落地先办'], mark: '5 件事',
    sub: '税号 · 银行 · 家庭医生 · 驾照 · 社区服务卡',
    stats: [['税号 IRD', '2 天', '获批后短信或邮件通知'], ['大陆驾照换照', '157.70', '纽币，翻译费另算']] },
  { id: 'festive-free-parking', bg: '#1f3a4d', lines: ['圣诞季', '市中心'], mark: '免费停车',
    sub: 'Garden Place 停车场 · 路边短时车位',
    stats: [['Garden Place', '5 天', '其中 2 天下午 3 点起'], ['路边短时车位', '12.21–24', '每天下午 3 点后']] },
  { id: 'hamilton-rent-by-suburb', bg: '#3d2f4f', lines: ['汉密尔顿', '24 个区'], mark: '租金一览',
    sub: '三房 · 四房 · 两房 · 两房 Flat · 合租单间',
    stats: [['全市中位周租', '570', '纽币，2026 年 10 月'], ['三房最高与最低', '差 150', 'Rototuna North · Bader']] },
  { id: 'nz-student-part-time-work', bg: '#1f4a4a', lines: ['留学生打工', '先看'], mark: '这几条',
    sub: '工时 · 最低工资 · IRD 和税码 · 危险信号',
    stats: [['上课期间每周最多', '25 小时', '以自己的 eVisa 为准'], ['成人最低工资', '23.95', '纽币/小时，税前']] },
  { id: 'convert-overseas-driver-licence-nz', bg: '#4a3a1f', lines: ['国外驾照', '换新西兰'], mark: '驾照',
    sub: '能开多久 · 要考什么 · 汉密尔顿在哪办',
    stats: [['国外驾照最多开', '12 个月', '2026.11.1 起入境'], ['中国驾照换照', '157.70', '纽币，两门一次过']] },
  { id: 'hamilton-swimming-pools', bg: '#1f4a5c', lines: ['汉密尔顿', '夏天去哪'], mark: '游泳',
    sub: '两个市立泳池 · 4 所学校泳池',
    stats: [['学生、65+、CSC', '5 纽币', '两个市立泳池都一样'], ['5 岁以下', '免费', '要有付费成人陪同']] },
  { id: 'hamilton-second-hand-shops', bg: '#4a2f2a', lines: ['留学生搬家', '先逛'], mark: '二手店',
    sub: '慈善二手店 · 网上买二手注意事项',
    stats: [['慈善二手店', '5 家', 'Hospice 和 St John'], ['私人卖家', '不受', '消费者保障法保护']] },
  { id: 'hamilton-student-discounts-2027', bg: '#2a3f5c', lines: ['汉密尔顿', '留学生'], mark: '省钱清单',
    sub: '公交 · 花园 · 电影 · 手机 · 软件',
    stats: [['怀卡托大学学生公交', '半价', 'Bee Card 登记后'], ['汉密尔顿花园', '25', '纽币，外地学生单次']] },
  { id: 'hamilton-student-transport', bg: '#2f4a2a', lines: ['没车', '怎么去'], mark: '上学',
    sub: '怀卡托大学 · Wintec · Bee Card',
    stats: [['市中心区每周封顶', '13.50', '纽币，注册 Bee Card'], ['免费换乘', '30 分钟内', '下车后再上车']] },
  { id: 'hamilton-libraries-free', bg: '#3f2f4a', lines: ['汉密尔顿', '图书馆'], mark: '免费用',
    sub: '借书卡 · 电子书 · 打印 · 太平绅士',
    stats: [['市立图书馆', '7 家', '住汉密尔顿办卡免费'], ['黑白打印', '0.20', '纽币，A4 每面']] },
  { id: 'hamilton-student-start-2027', bg: '#1f4d3a', lines: ['2 月来', '汉密尔顿'], mark: '读书',
    sub: '日期 · 住处 · 公交 · 打工 · 驾照 · 吃饭',
    stats: [['怀卡托大学开课', '3 月 1 日', '迎新周 2 月 22–26 日'], ['Wintec 国际生迎新', '1 月 29 日', '另有 2 月 5 日、19 日']] },
  { id: 'hamilton-student-dates-2027', bg: '#24466b', lines: ['2 月来读书', '先记下'], mark: '这几天',
    sub: '怀卡托大学 · Wintec · 接机 · 迎新 · 开课',
    stats: [['怀卡托大学开课', '3 月 1 日', '迎新周 2 月 22–26 日'], ['Wintec 国际生迎新', '1 月 29 日', '另有 2 月 5 日、19 日']] },
  { id: 'nz-rental-scams-students', bg: '#5a2a2a', lines: ['人还没到', '先别转'], mark: '押金',
    sub: '假房东怎么骗 · 转钱前 4 件事 · 收费上限',
    stats: [['押金最多', '4 周', '房租'], ['预付房租最多', '2 周', '收中介费违法']] },
  { id: 'hamilton-student-groceries', bg: '#2b4a3f', lines: ['留学生买菜', '去这'], mark: '8 家亚超',
    sub: '地址 · 营业时间 · 会员卡 · 农贸市场',
    stats: [['离怀卡托大学最近', '3.2 公里', 'Grey Street 绿盈超市'], ['周日农贸市场', '8–12 点', 'Claudelands，入场免费']] },
  { id: 'nz-student-first-job', bg: '#3a3556', lines: ['留学生去哪找', '第一份'], mark: '工作',
    sub: '现在有多难 · 去哪找 · 投之前准备什么',
    stats: [['新西兰失业率', '5.7%', '2026 年 9 月季度'], ['上课期间每周最多', '25 小时', '以自己的 eVisa 为准']] },
  { id: 'nz-student-buy-car-wof', bg: '#33414a', lines: ['留学生买车', '付钱前'], mark: '先查这些',
    sub: '欠款 · 车况 · 过户 · WOF 新规',
    stats: [['付钱前先查', '5 件事', '欠款、来历、车况等'], ['WOF 过期超 2 个月', '350', '纽币罚款，原来 200']] },
  { id: 'hamilton-hot-springs-lakes', bg: '#1f5550', lines: ['汉密尔顿周边', '去泡'], mark: '温泉',
    sub: '3 处温泉 · 6 个湖 · 票价和时间',
    stats: [['Opal 温泉学生票', '12', '纽币，成人 15'], ['散步野餐', '6 个湖', '下水前先查 LAWA']] },
  { id: 'hamilton-events-feb-mar-2027', bg: '#5a3a1f', lines: ['汉密尔顿', '2–3 月'], mark: '活动日历',
    sub: '艺术节 · 热气球节 · 音乐节',
    stats: [['艺术节', '2.19–28', '共 49 场'], ['热气球节', '3.13–19', '清晨放飞免费看']] },
];
// Optional: COVER_IDS=a,b renders only those covers; FONT_CSS_DIR=<@fontsource dir> uses @fontsource
// Noto fonts instead of the Windows font files (for machines without them).
const ONLY = process.env.COVER_IDS ? new Set(process.env.COVER_IDS.split(',')) : null;
const FONT_CSS_DIR = process.env.FONT_CSS_DIR || '';

const logo = 'data:image/webp;base64,' + fs.readFileSync(path.join(__dirname, 'public/brand/logo-80.webp')).toString('base64');
const fontUrl = f => 'file:///' + path.join('C:/Windows/Fonts', f).replace(/\\/g, '/');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function html(c) {
  return `<!doctype html><html><head><meta charset="utf-8">${FONT_CSS_DIR ? ['noto-serif-sc/900.css', 'noto-sans/700.css', 'noto-sans-sc/700.css'].map(f => `<link rel="stylesheet" href="file://${path.join(FONT_CSS_DIR, f)}">`).join('') : ''}<style>
@font-face{font-family:S;src:url('${fontUrl('NotoSerifSC-VF.ttf')}')}
@font-face{font-family:N;src:url('${fontUrl('NotoSansSC-VF.ttf')}')}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:${c.bg};color:#fbf3e4;font-family:N,'Noto Sans','Noto Sans SC';position:relative;overflow:hidden}
.brand{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:18px;font-weight:700;font-size:26px}
.brand img{width:56px;height:56px;border-radius:50%}
h1{position:absolute;left:64px;top:150px;font-family:'Noto Serif SC',S;font-weight:900;font-size:84px;line-height:1.22;letter-spacing:1px}
h1 em{font-style:normal;background:#a3461e;padding:0 4px}
.sub{position:absolute;left:64px;top:376px;font-weight:700;font-size:30px}
.stats{position:absolute;right:64px;bottom:36px;display:flex;gap:20px}
.box{width:252px;height:166px;background:#fdf6e8;border:3px solid #1d1d1b;color:#1d1d1b;padding:22px 24px}
.box b{display:block;color:#a3461e;font-size:20px;font-weight:700}
.box strong{display:block;font-family:'Noto Serif SC',S;font-weight:900;font-size:46px;line-height:1.25;white-space:nowrap}
.box small{display:block;font-size:16px;font-weight:700}
</style></head><body>
<div class="brand"><img src="${logo}">Hamilton Local 屯里二三事</div>
<h1>${esc(c.lines[0])}<br>${esc(c.lines[1])}<em>${esc(c.mark)}</em></h1>
<p class="sub">${esc(c.sub)}</p>
<div class="stats">${c.stats.map(([a, b, d]) => `<div class="box"><b>${esc(a)}</b><strong>${esc(b)}</strong><small>${esc(d)}</small></div>`).join('')}</div>
</body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const c of COVERS.filter(c => !ONLY || ONLY.has(c.id))) {
    await page.setContent(html(c), { waitUntil: 'load' });
    if (FONT_CSS_DIR) await page.waitForTimeout(1500);
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(__dirname, 'public/covers', c.id + '.png');
    await page.screenshot({ path: out });
    console.log('wrote', out);
  }
  await browser.close();
})();
