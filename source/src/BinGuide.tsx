import React, { useState } from 'react';
import { BilingualTitle } from './BilingualTitle';
import { nzToday } from './cord-picks';
import { BinColour, BinSetting, HOLIDAY_NOTICE_UNTIL, addDays, loadSetting, nextCollections, nextDates, saveSetting, settingFrom } from './bin-model';

type T = (zh: string, en: string) => string;

const COUNCIL = 'https://hamilton.govt.nz/fight-the-landfill/';
const LOOKUP_URL = COUNCIL + 'kerbside-collection';
const HOLIDAY_URL = 'https://hamilton.govt.nz/your-council/news/holiday-reminder-changes-to-hamiltons-kerbside-collections';
const DAYS: [string, string][] = [['周一', 'Mon'], ['周二', 'Tue'], ['周三', 'Wed'], ['周四', 'Thu'], ['周五', 'Fri']];
const SETS: Record<BinColour, { zh: string; en: string; items: [string, string, string][] }> = {
  red: { zh: '红桶周', en: 'Red week', items: [['red', '红盖桶', 'Red rubbish bin'], ['food', '绿色厨余桶', 'Green food scraps bin']] },
  yellow: { zh: '黄桶周', en: 'Yellow week', items: [['yellow', '黄盖桶', 'Yellow recycling bin'], ['glass', '玻璃箱', 'Glass crate'], ['food', '绿色厨余桶', 'Green food scraps bin']] },
};

// Sorting rules checked against the council's kerbside page and FAQ on 24 December 2026.
const SORT: { dot: string; zh: string; en: string; yes: [string, string]; no: [string, string] }[] = [
  { dot: 'yellow', zh: '黄盖桶', en: 'Yellow recycling bin',
    yes: ['1、2、5 号塑料瓶和塑料盒，罐头和易拉罐，纸和纸板，去掉剩菜的披萨盒。洗干净，不套袋。', 'Plastics 1, 2 and 5, tins and cans, paper and cardboard, pizza boxes with food removed. Rinsed and loose.'],
    no: ['瓶盖、软塑料袋、外卖咖啡杯、牛奶和果汁纸盒、喷雾罐、锡纸、纸巾、可降解包装、衣服。', 'Lids, soft plastics, takeaway coffee cups, drink cartons, aerosols, foil, tissues, compostable packaging, clothing.'] },
  { dot: 'glass', zh: '玻璃箱', en: 'Glass crate',
    yes: ['玻璃瓶和玻璃罐，什么颜色都行。冲干净，去掉盖子。', 'Glass bottles and jars of any colour, rinsed, lids off.'],
    no: ['碎玻璃包好放红桶；玻璃锅和烤盘能用的捐掉，不能用的放红桶；窗玻璃送 Lincoln Street 回收中心。', 'Wrap broken glass and use the red bin. Donate usable glass cookware, otherwise red bin. Take window glass to the Lincoln Street centre.'] },
  { dot: 'food', zh: '绿色厨余桶', en: 'Green food scraps bin',
    yes: ['生熟蔬果、剩饭剩菜、面包、奶制品、肉骨头和鱼骨头、蛋壳、海鲜壳、咖啡渣。', 'Fruit and vegetables, cooked food, bread, dairy, meat and fish bones, egg shells, seafood shells, coffee grounds.'],
    no: ['每周都收，不用等红周或黄周。', 'Collected every week, red or yellow.'] },
  { dot: 'red', zh: '红盖桶', en: 'Red rubbish bin',
    yes: ['上面几样都放不了的，比如 3、4、6、7 号塑料、尿布、用过的纸巾、瓶盖。', 'What the others cannot take, such as plastics 3, 4, 6 and 7, nappies, used tissues and lids.'],
    no: ['锂电池和电子烟、化学品、没凉透的炭灰、液体、医疗垃圾。', 'Lithium batteries and vapes, chemicals, hot ashes, liquids, medical waste.'] },
];

export function dateText(iso: string, lang: 'zh' | 'en', short = false) {
  const d = new Date(iso + 'T00:00:00Z');
  return lang === 'zh'
    ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'UTC', month: 'long', day: 'numeric' }).format(d) + (short ? ' ' : '，') + '周' + '日一二三四五六'[d.getUTCDay()]
    : new Intl.DateTimeFormat('en-NZ', { timeZone: 'UTC', weekday: short ? 'short' : 'long', day: 'numeric', month: short ? 'short' : 'long' }).format(d);
}

const External = ({ url, children }: { url: string; children: React.ReactNode }) => <a href={url} target="_blank" rel="noopener noreferrer">{children}</a>;

/** "Which bins next?" Asks for the collection day and colour once, then keeps them in this browser only. */
export function BinWeek({ t, today = nzToday(), initial }: { t: T; today?: string; initial?: BinSetting | null }) {
  const [setting, setSetting] = useState<BinSetting | null>(() => (initial === undefined ? loadSetting() : initial));
  const [day, setDay] = useState(setting?.day || 0);
  const lang = t('zh', 'en') as 'zh' | 'en';
  const pick = (s: BinSetting | null) => { setSetting(s); saveSetting(s); };
  const upcoming = setting ? nextCollections(today, setting) : [];
  const first = upcoming[0];
  const ask = day ? nextDates(today, day, 1)[0] : null;

  return <section className="sb-card hl-bin-card" aria-labelledby="bin-week-title">
    <h2 id="bin-week-title">{t('下次放哪个桶？', 'Which bins go out next?')}</h2>
    {first ? <>
      <div className="hl-bin-next" data-colour={first.colour} role="status">
        <p className="hl-bin-when">{first.date === today ? t('今天', 'Today') : first.date === addDays(today, 1) ? t('明天', 'Tomorrow') : dateText(first.date, lang)}</p>
        <p className="hl-bin-colour">{t(SETS[first.colour].zh, SETS[first.colour].en)}</p>
        <ul>{SETS[first.colour].items.map(([dot, zh, en]) => <li key={dot}><span className={'sb-bin-dot sb-dot-' + dot} aria-hidden="true" />{t(zh, en)}</li>)}</ul>
        <p>{t(`${dateText(addDays(first.date, -1), 'zh', true)} 下午 5 点后可以放，最晚 ${dateText(first.date, 'zh', true)} 早上 7 点。`, `Put them out after 5pm on ${dateText(addDays(first.date, -1), 'en', true)}, and by 7am on ${dateText(first.date, 'en', true)}.`)}</p>
        {first.date !== first.usual && <p><strong>{t('假期改期：这次比平时晚一天。', 'Holiday change: one day later than usual.')}</strong></p>}
      </div>
      <p className="hl-bin-later">{t('再往后：', 'After that: ')}{upcoming.slice(1).map(c => `${dateText(c.date, lang, true)} ${t(SETS[c.colour].zh, SETS[c.colour].en.toLowerCase())}`).join(t('；', '; '))}</p>
      <button type="button" className="hl-bin-reset" onClick={() => { setDay(0); pick(null); }}>{t('搬家了或选错了，重新选', 'Moved or picked wrong? Start again')}</button>
    </> : <>
      <p>{t('选一次就行，下次打开直接告诉你。不知道的话，先', 'Set this once and it will be here next time. Not sure? ')}<External url={LOOKUP_URL}>{t('去市议会官网输入地址查', 'Enter your address on the council site')}</External>{t('。', '.')}</p>
      <fieldset className="hl-bin-field"><legend>{t('1. 平时周几收桶？', '1. What is your usual collection day?')}</legend>
        <div className="hl-bin-choices">{DAYS.map(([zh, en], i) => <button key={en} type="button" aria-pressed={day === i + 1} onClick={() => setDay(i + 1)}>{t(zh, en)}</button>)}</div>
      </fieldset>
      {ask && <fieldset className="hl-bin-field"><legend>{t(`2. ${dateText(ask.date, 'zh', true)} 收哪个桶？`, `2. Which bin is collected on ${dateText(ask.date, 'en', true)}?`)}</legend>
        <div className="hl-bin-choices">{(['red', 'yellow'] as BinColour[]).map(c => <button key={c} type="button" onClick={() => pick(settingFrom(day, ask.usual, c))}><span className={'sb-bin-dot sb-dot-' + c} aria-hidden="true" />{c === 'red' ? t('红桶', 'Red bin') : t('黄桶', 'Yellow bin')}</button>)}</div>
      </fieldset>}
    </>}
    <p className="hl-bin-note">{t('你的选择只存在这个浏览器里，我们看不到。日期是按隔周推算的，和市议会通知不一样时，以市议会为准。', 'Your choice stays in this browser and is not sent to us. Dates are worked out from the two-week cycle; if the council says otherwise, follow the council.')}</p>
  </section>;
}

export function BinDetails({ t, today = nzToday() }: { t: T; today?: string }) {
  return <>
    {today <= HOLIDAY_NOTICE_UNTIL && <section className="sb-card hl-bin-card">
      <BilingualTitle as="h2" zh="圣诞和元旦改期" en="Christmas and New Year changes" t={t} />
      <p>{t('平时周五收桶的：12 月 25 日改到 12 月 26 日周六，1 月 1 日改到 1 月 2 日周六，都是早上 7 点前放好。其他日子不变。', 'If your usual day is Friday: 25 December moves to Saturday 26 December, and 1 January moves to Saturday 2 January. Bins out by 7am. All other days stay the same.')} <External url={HOLIDAY_URL}>{t('市议会通知', 'Council notice')}</External></p>
    </section>}

    <section className="sb-card hl-bin-card">
      <BilingualTitle as="h2" zh="什么东西放哪个桶" en="What goes where" t={t} />
      <div className="hl-bin-sort">{SORT.map(s => <div key={s.dot}>
        <h3><span className={'sb-bin-dot sb-dot-' + s.dot} aria-hidden="true" />{t(s.zh, s.en)}</h3>
        <p><strong>{t('放：', 'Yes: ')}</strong>{t(...s.yes)}</p>
        <p>{s.dot !== 'food' && <strong>{t('别放：', 'No: ')}</strong>}{t(...s.no)}</p>
      </div>)}</div>
      <p>{t('瓶盖太小，回收机器处理不了。可以攒起来送 Lincoln Street 回收中心，免费；也可以放红桶。拿不准的，用', 'Lids are too small for the recycling machinery. Drop them at the Lincoln Street centre for free, or use the red bin. Not sure about an item? Try the ')}<External url={LOOKUP_URL}>{t('市议会的分类查询', 'council’s bin sorter')}</External>{t('。', '.')}</p>
    </section>

    <section className="sb-card hl-bin-card">
      <BilingualTitle as="h2" zh="桶没收走、丢了或坏了" en="Missed, missing or damaged bins" t={t} />
      <p>{t('收桶车可能傍晚才到，等到当天结束再报。桶上如果挂了标签，先看标签写的原因。', 'Trucks can be out until early evening, so wait until the end of the day before reporting. If there is a tag on the bin, read it first.')}</p>
      <ul className="hl-bin-links">
        <li><External url={COUNCIL + 'help/report-missed-collection'}>{t('桶没收走', 'Missed collection')}</External></li>
        <li><External url={COUNCIL + 'help/report-a-missing-bin'}>{t('桶丢了', 'Missing bin')}</External></li>
        <li><External url={COUNCIL + 'help/report-a-damaged-bin'}>{t('桶坏了', 'Damaged bin')}</External></li>
        <li><External url={COUNCIL + 'help/order-a-bin-for-a-new-property'}>{t('新房子申请桶', 'Bins for a new property')}</External></li>
        <li><a href="tel:+6478386699">{t('打电话 07 838 6699', 'Call 07 838 6699')}</a></li>
      </ul>
      <p className="hl-bin-note">{t('规则核对于 2026 年 12 月 24 日，来源：Hamilton City Council。只适用于汉密尔顿市，周边的区规则不同。', 'Checked 24 December 2026 against Hamilton City Council. Applies to Hamilton city only; neighbouring districts have their own rules.')}</p>
    </section>
  </>;
}
