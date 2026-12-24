import { href } from './site-routes.mjs';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Calculator, Check, CheckSquare, ChevronDown, Ruler, Fish, HeartPulse, ArrowRightLeft, ArrowRight, BookOpen, BedDouble } from 'lucide-react';
import { BilingualTitle } from './BilingualTitle';
import { BedSizeGuide } from './BedSizes';
import SOURCES from './tool-sources.json';
import { SHELLFISH } from './tool-content';
import STUDENT_ARRIVAL from './data/student-arrival.json';
import RIVER_TALK from './data/river-talk.json';
import { activeArticles, talkHref } from './river-talk.mjs';
import { Subscribe } from './Subscribe';
import { gsap, reducedMotion, useGSAP, useSmoothDetails } from './gsap-motion';
import { ABSOLUTE_ZERO, MAX_WEEKLY_HOURS, PAY_RULES, KIWISAVER_RATES, calculatePay, calculateGST, convertUnits, formatUnitResult, parseNumber, Unit, UnitKind } from './tool-calculators';
import { MERAS_NOTE, SCALE_DISCLAIMERS, conversionLabel, formatScaleDate, hourlyInput, offeredOccupations, pendingLine, quoteScale, scaleTitle, stepTitle, todayISO } from './pay-scales';

type T = (zh: string, en: string) => string;
const money = (value: number) => new Intl.NumberFormat('en-NZ', { style:'currency', currency:'NZD' }).format(value);
function useAnimatedNumber(value: number | null, format: (n: number) => string) {
  const formatRef = useRef(format);
  formatRef.current = format;
  const displayed = useRef(value);
  const [text, setText] = useState(() => value === null ? '—' : format(value));
  useEffect(() => {
    const paint = (n: number) => formatRef.current(n);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (value === null) { displayed.current = null; setText('—'); return; }
    const start = displayed.current;
    if (reduced || start === null || Object.is(start, value)) { displayed.current = value; setText(paint(value)); return; }
    let frame = 0;
    const began = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - began) / 360);
      const eased = 1 - (1 - progress) ** 3;
      if (progress >= 1) { displayed.current = value; setText(paint(value)); return; }
      const current = start + (value - start) * eased;
      displayed.current = current;
      setText(paint(current));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return text;
}
function CountValue({ value, format = money, testId, id }: { value: number | null; format?: (n: number) => string; testId?: string; id?: string }) {
  const motion = useAnimatedNumber(value, format);
  const exact = value === null ? '—' : format(value);
  const exactNode = testId || id ? <output id={id} data-testid={testId}>{exact}</output> : <span className="hl-figure-exact">{exact}</span>;
  return <span className="hl-figure">{exactNode}<span className="hl-figure-motion" aria-hidden="true">{motion}</span></span>;
}
const sourceById = new Map(SOURCES.map(s => [s.id, s]));
export function ToolSources({ ids, t, checked, links }: { ids: readonly string[]; t: T; checked?: string; links?: readonly { label: string; url: string }[] }) {
  return <footer className="v25g-sources"><span>{checked ? t('核对于 ' + checked, 'Checked ' + checked) : t('资料更新于 2026-11', 'Updated 2026-11')}</span><div>{(links || ids.map(id => sourceById.get(id)).filter(Boolean)).map((s, index) => {
    return s ? <a key={index} href={s.url} target="_blank" rel="noopener noreferrer">{t(s.label, (links ? new URL(s.url).hostname : s.label.split(' · ')[0]) + ' · Official source')}<ArrowUpRight aria-hidden="true" /></a> : null;
  })}</div></footer>;
}
function ToolHeading({ zh, en, introZh, introEn, t }: { eyebrow?:string; zh:string; en:string; introZh:string; introEn:string; t:T }) {
  return <div className="v25-directory-heading v25g-heading"><BilingualTitle as="h2" zh={zh} en={en} t={t} /><p className="v25g-intro">{t(introZh,introEn)}</p></div>;
}
const talkById = (id: string) => activeArticles(RIVER_TALK).find(article => article.id === id);
export function ArrivalChecklist({ t }: { t:T }) {
  const english = t('中','en') === 'en';
  const [done, setDone] = useState<string[]>([]);
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLProgressElement>(null);
  const shown = useRef(0);
  const ticked = useRef(false);
  const complete = done.length === STUDENT_ARRIVAL.length;
  useSmoothDetails(root);
  useGSAP(() => {
    const el = bar.current;
    if (!el) return;
    // React has already set the new value, so start again from what was on screen. Saved progress loads without motion.
    if (!ticked.current || reducedMotion()) { shown.current = done.length; return; }
    gsap.fromTo(el, { value: shown.current }, { value: done.length, duration: .4, ease: 'power2.out', overwrite: true, onUpdate: () => { shown.current = el.value; } });
    if (!complete) return;
    gsap.timeline({ delay: .3 })
      .from('.sa-done', { autoAlpha: 0, duration: .2 })
      .from('.sa-done-mark', { scale: 0, duration: .45, ease: 'back.out(2.2)' }, '<')
      .fromTo('.sa-done-dot', { x: 0, y: 0, scale: 1, autoAlpha: 1 }, { x: i => Math.cos(i * Math.PI / 4) * 24, y: i => Math.sin(i * Math.PI / 4) * 24, scale: .3, autoAlpha: 0, duration: .6, ease: 'power2.out', immediateRender: false }, '<.1');
  }, { dependencies: [done.length], scope: root });
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('hl-student-arrival-2026-12') || '[]');
      if (Array.isArray(saved)) setDone(STUDENT_ARRIVAL.filter(item => saved.includes(item.id)).map(item => item.id));
    } catch { /* Browser storage is optional. */ }
  }, []);
  function toggle(id: string) {
    ticked.current = true;
    setDone(previous => {
      const next = previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id];
      try { localStorage.setItem('hl-student-arrival-2026-12', JSON.stringify(next)); } catch { /* Keep in-memory progress usable. */ }
      return next;
    });
  }
  return <section ref={root} id="tool-checklist" className="v25g-tools sa-checklist">
    <ToolHeading zh="留学生到达清单" en="Student arrival checklist" introZh="刚到汉密尔顿上学，按时间顺序把这几件事办好，每一步都连到官方网站。" introEn="Settle into student life in Hamilton, with official links for each step." t={t} />
    <p className="sa-checked">{t('资料核对于 2026 年 12 月，开学前会再复查。','Checked in December 2026; we will review this again before term starts.')}</p>
    <div className="sa-progress">
    <p role="status"><span className="sr-only">{t('已完成','Completed')} </span>{done.length} / 14{complete && <span className="sa-done"><span className="sa-done-mark" aria-hidden="true"><Check />{Array.from({ length: 8 }, (_, i) => <i key={i} className="sa-done-dot" />)}</span><span className="sr-only">{t('全部办好了','All done')}</span></span>}</p>
    <progress ref={bar} className="sa-progress-bar" value={done.length} max={14} aria-label={t('清单进度','Checklist progress')} />
    </div>
    <p className="sa-note">{t('勾选进度只保存在这台设备的浏览器里，换手机或清除浏览器数据后会消失。','Your progress is saved only in the browser on this device. It will disappear if you change phones or clear your browser data.')}</p>
    {[['出发前','Before departure'],['到达第一周','First week'],['第一个月','First month']].map(([zh,en], group) => <div key={group}>
      <h3 className="sa-group-title">{t(zh,en)}</h3>
      <div className="v25g-checklist">{STUDENT_ARRIVAL.filter(item => item.group === group).map(item => <div key={item.id}>
        <details className="sb-card v25g-check-card sa-item" id={'arrival-'+item.id} open={item.number === '01' ? true : undefined}>
          <summary><input type="checkbox" aria-label={t('标记完成：','Mark complete: ') + item.number + ' ' + t(item.zh,item.en)} checked={done.includes(item.id)} onClick={event => event.stopPropagation()} onKeyDown={event => event.stopPropagation()} onChange={() => toggle(item.id)} /><span className="v25g-step-index">{item.number}</span><div><h3>{t(item.zh,item.en)}</h3><p>{t(item.noteZh,item.noteEn)}</p></div><ChevronDown aria-hidden="true" /></summary>
          <div className="v25g-check-body">
            {!english && <><h4>怎么办</h4><ol>{item.stepsZh.map(step => <li key={step}>{step}</li>)}</ol><dl className="v25g-facts" style={{gridTemplateColumns: '1fr'}}><div><dt>准备什么</dt><dd>{item.bringZh}</dd></div></dl><p className="v25g-warning"><strong>常见坑：</strong>{item.pitfallZh}</p></>}
            {!english && item.talk && talkById(item.talk) && <p><a href={talkHref(item.talk)}>{talkById(item.talk)!.titleZh}</a></p>}
            {!english && item.internal && <p><a href={href(item.internal.route, item.internal.tab)}>{item.internal.zh}</a></p>}
            <h4>{t('官方入口','Official links')}</h4><ToolSources ids={[]} links={item.sources} checked={item.checked} t={t} />
          </div>
        </details>
      </div>)}</div>
    </div>)}
    <aside className="sb-card v25g-healthline sa-emergency"><HeartPulse aria-hidden="true" /><div><BilingualTitle zh="紧急电话" en="Emergency numbers" t={t} /><div className="sa-phone-list"><a href="tel:111">111 <span>{t('（紧急）','(Emergency)')}</span></a><a href="tel:105">105 <span>{t('（非紧急报警）','(Non-emergency police)')}</span></a><a href="tel:0800611116">Healthline 0800 611 116</a></div></div></aside>
    <div className="sa-subscribe">
    <p>{t('每学期开学前我们会把这份清单重新核对一遍。订阅后，有更新时会发到你的邮箱。','We review this checklist before each term. Subscribe to receive updates by email.')}</p>
    <Subscribe t={t} variant="full" instance="student-arrival" />
    </div>
  </section>;
}
const PAY_FIELDS = [
  ['gross','税前收入','Gross pay'],['paye','PAYE（含 ACC）','PAYE (includes ACC)'],['incomeTax','其中：所得税','of which: Income tax'],['acc','其中：ACC 个人征费','of which: ACC levy'],['kiwisaver','KiwiSaver 员工供款','KiwiSaver employee contribution'],['studentLoan','学生贷款','Student loan'],['net','到手收入','Take-home pay'],
] as const;
export function PayCalculator({ t }: { t:T }) {
  const occupations = offeredOccupations();
  const [occupationId, setOccupationId] = useState('custom');
  const [scaleId, setScaleId] = useState('');
  const [stepId, setStepId] = useState('');
  const [hourly,setHourly] = useState(String(PAY_RULES.minimumWage)), [hours,setHours] = useState('40');
  const [kiwi,setKiwi] = useState<number>(PAY_RULES.defaultKiwiSaver), [student,setStudent] = useState(false);
  const english = t('中','en') === 'en';
  const occupation = occupations.find(item => item.id === occupationId);
  const scales = occupation?.scales ?? [];
  const scale = scales.find(item => item.id === scaleId) ?? scales[0];
  const quote = occupation && scale ? quoteScale(occupation.id, scale.id, stepId || scale.steps[0]?.step, todayISO()) : null;
  function applyOccupation(nextOccupationId: string) {
    if (nextOccupationId === 'custom') {
      setOccupationId('custom'); setScaleId(''); setStepId('');
      setHourly(String(PAY_RULES.minimumWage)); setHours('40');
      return;
    }
    const next = occupations.find(item => item.id === nextOccupationId);
    const nextScale = next?.scales[0];
    const nextStep = nextScale?.steps[0];
    if (!next || !nextScale || !nextStep) return;
    const nextQuote = quoteScale(next.id, nextScale.id, nextStep.step, todayISO());
    if (!nextQuote) return;
    setOccupationId(next.id); setScaleId(nextScale.id); setStepId(nextStep.step);
    setHourly(hourlyInput(nextQuote.hourly));
    if (nextQuote.hours) setHours(String(nextQuote.hours));
  }
  function applyScale(nextScaleId: string) {
    if (!occupation) return;
    const nextScale = occupation.scales.find(item => item.id === nextScaleId);
    const nextStep = nextScale?.steps[0];
    if (!nextScale || !nextStep) return;
    const nextQuote = quoteScale(occupation.id, nextScale.id, nextStep.step, todayISO());
    if (!nextQuote) return;
    setScaleId(nextScale.id); setStepId(nextStep.step);
    setHourly(hourlyInput(nextQuote.hourly));
    if (nextQuote.hours) setHours(String(nextQuote.hours));
  }
  function applyStep(nextStepId: string) {
    if (!occupation || !scale) return;
    const nextQuote = quoteScale(occupation.id, scale.id, nextStepId, todayISO());
    if (!nextQuote) return;
    setStepId(nextStepId);
    setHourly(hourlyInput(nextQuote.hourly));
    if (nextQuote.hours) setHours(String(nextQuote.hours));
  }
  function editHourly(value: string) { setHourly(value); if (occupationId !== 'custom') { setOccupationId('custom'); setScaleId(''); setStepId(''); } }
  function editHours(value: string) { setHours(value); if (occupationId !== 'custom') { setOccupationId('custom'); setScaleId(''); setStepId(''); } }
  const rate = parseNumber(hourly), weeklyHours = parseNumber(hours);
  const result = rate !== null && weeklyHours !== null ? calculatePay(rate,weeklyHours,kiwi,student) : null;
  const rateInvalid = rate === null || rate < 0;
  const hoursTooHigh = weeklyHours !== null && weeklyHours > MAX_WEEKLY_HOURS;
  const hoursNegative = weeklyHours !== null && weeklyHours < 0;
  const hoursInvalid = weeklyHours === null || hoursNegative || hoursTooHigh;
  const payError = hoursTooHigh
    ? t('每周工时不能超过 168 小时（一周共 168 小时）。', 'Weekly hours cannot exceed 168 (there are 168 hours in a week).')
    : (rate !== null && rate < 0) || hoursNegative
      ? t('时薪和每周工时不能为负数。', 'Hourly rate and weekly hours cannot be negative.')
      : t('请输入有效的非负时薪与每周工时（0–168 小时）。', 'Enter a valid non-negative hourly rate and weekly hours (0–168).');
  const conversion = quote?.basis === 'annual' ? conversionLabel(quote.amount) : null;
  return <section id="tool-pay" className="v25g-tools"><ToolHeading eyebrow="PAY & EVERYDAY MONEY" zh="最低工资与税后收入计算器" en="Pay Calculator" introZh="从时薪到到手收入，算清每一笔扣款。适用固定周薪的主要工作，税码 M / M SL。" introEn="See what stays in your pocket. Estimates for a main job with constant weekly pay, tax code M / M SL." t={t} />
    <div className="sb-card v25g-calculator"><div className="v25g-calc-top"><Calculator aria-hidden="true" /><span className="ia-kicker">2026–27 · NZD</span><span className="sb-tag">{t('仅供估算','Estimate only')}</span></div>
      <div className="v25g-scale"><BilingualTitle as="h3" zh="职业薪级" en="Occupation pay scale" t={t} />
        <div className="v25g-input-grid v25g-scale-grid">
          <label className="v25g-select-label" htmlFor="pay-occupation"><span>{t('职业','Occupation')}</span><select id="pay-occupation" data-testid="pay-occupation" value={occupationId} onChange={e => applyOccupation(e.target.value)}><option value="custom">{t('自定义','Custom')}</option>{occupations.map(item => <option key={item.id} value={item.id}>{t(item.name_zh, item.name_en)}</option>)}</select></label>
          {occupation && scales.length > 1 && <label className="v25g-select-label" htmlFor="pay-scale"><span>{t('薪级','Scale')}</span><select id="pay-scale" data-testid="pay-scale" value={scale?.id} onChange={e => applyScale(e.target.value)}>{scales.map(item => <option key={item.id} value={item.id}>{scaleTitle(item.name)}</option>)}</select></label>}
          {occupation && scale && <label className="v25g-select-label" htmlFor="pay-step"><span>{t('等级','Step')}</span><select id="pay-step" data-testid="pay-step" value={quote?.stepId ?? ''} onChange={e => applyStep(e.target.value)}>{scale.steps.map(item => <option key={item.step} value={item.step}>{stepTitle(item.label)}</option>)}</select></label>}
        </div>
        {quote && <div className="v25g-scale-notes">
          <p className="v25g-hint">{t('现行生效','Current from')} · {formatScaleDate(quote.effectiveFrom, english)}</p>
          {quote.pending && <p className="v25g-hint" data-testid="pay-pending">{pendingLine(quote, english)}</p>}
          {quote.meras && <p className="v25g-hint" data-testid="meras-note">{t(MERAS_NOTE.zh, MERAS_NOTE.en)}</p>}
          {SCALE_DISCLAIMERS.map(item => <p className="v25g-hint" key={item.en}>{t(item.zh, item.en)}</p>)}
          <p className="v25g-hint v25g-scale-source"><a href={quote.sourceUrl} target="_blank" rel="noopener noreferrer">{t('官方文本','Official document')}<ArrowUpRight aria-hidden="true" /></a></p>
        </div>}
      </div>
      <div className="v25g-pay-layout"><div><div className="v25g-input-grid"><label htmlFor="pay-hourly">{t('税前时薪（NZD）','Hourly rate (NZD)')}<input id="pay-hourly" data-testid="pay-hourly" type="number" min="0" step="any" inputMode="decimal" aria-invalid={rateInvalid} value={hourly} onChange={e=>editHourly(e.target.value)} /></label><label htmlFor="pay-hours">{t('每周工时','Weekly hours')}<input id="pay-hours" data-testid="pay-hours" type="number" min="0" max={MAX_WEEKLY_HOURS} step="any" inputMode="decimal" aria-invalid={hoursInvalid} value={hours} onChange={e=>editHours(e.target.value)} /></label></div>
        {!result && <p className="v25g-error" role="alert" data-testid="pay-error">{payError}</p>}
        {conversion && <p className="v25g-hint" data-testid="pay-conversion">{t(conversion.zh, conversion.en)}</p>}
        <p className="v25g-hint">{t('成人最低工资 $23.95/h，自 2026-04-01 生效；起薪与培训最低工资另有适用条件。','Adult minimum wage $23.95/h from 1 April 2026. Starting-out/training rules differ.')}</p>
        <label className="v25g-select-label" htmlFor="pay-kiwi">{t('KiwiSaver 员工供款率','KiwiSaver employee rate')}<select id="pay-kiwi" value={kiwi} onChange={e=>setKiwi(Number(e.target.value))}>{KIWISAVER_RATES.map(rate=><option key={rate} value={rate}>{rate===0 ? t('不扣款（未参加 / 符合暂停条件）','No deduction (not enrolled / eligible suspension)') : rate===.03 ? t('3%（须获批临时减率）','3% (approved temporary reduction only)') : `${Number((rate*100).toFixed(1))}%${rate===.035 ? t(' · 当前默认',' · current default') : ''}`}</option>)}</select></label>
        <div className="v25g-tax-code"><span>{t('税码','Tax code')}</span><strong>{student ? 'M SL' : 'M'}</strong></div><label className="v25g-checkbox"><input id="pay-student" type="checkbox" checked={student} onChange={e=>setStudent(e.target.checked)} /><span>{t('扣除学生贷款还款','Deduct student loan repayments')}</span></label>
      </div><div className="v25g-takehome" aria-live="polite" aria-atomic="true"><span className="ia-kicker">{t('每周预计到手','ESTIMATED WEEKLY TAKE-HOME')}</span><CountValue testId="pay-net" value={result ? result.weekly.net : null} /><span>{t('税前收入 − PAYE − KiwiSaver − 学生贷款','Gross − PAYE − KiwiSaver − student loan')}</span><p>{result ? t('ACC 已含在 PAYE 中，只扣一次。','ACC is included in PAYE and deducted once.') : payError}</p></div></div>
      {result && <div className="v25g-table-wrap" tabIndex={0} role="region" aria-label={t("数据表，可横向滚动","Data table, scroll horizontally")}><table className="v25g-pay-table"><caption className="sr-only">{t('工资扣款估算（新西兰元）','Pay deduction estimates in NZ dollars')}</caption><thead><tr><th scope="col">{t('收入与扣款','Pay and deductions')}</th><th scope="col">{t('每周','Weekly')}</th><th scope="col">{t('每两周','Fortnightly')}</th><th scope="col">{t('每年','Annual')}</th></tr></thead><tbody>{PAY_FIELDS.map(([key,zh,en])=><tr key={key} data-pay-row={key} className={key==='net' ? 'v25g-net-row' : key==='incomeTax'||key==='acc' ? 'v25g-breakdown' : ''}><th scope="row">{t(zh,en)}</th>{(['weekly','fortnightly','annual'] as const).map(period=><td key={period}><CountValue value={result[period][key]} /></td>)}</tr>)}</tbody></table></div>}
      <details className="v25g-method"><summary>{t('费率、税档与计算方式','Rates, brackets and method')}<ChevronDown aria-hidden="true" /></summary><p>{t('税年：2026-04-01 至 2027-03-31。年收入按每周收入 × 52 估算。','Tax year: 1 April 2026 to 31 March 2027. Annual income = weekly income × 52.')}</p><ul><li>{t('所得税分段：$0–15,600 为 10.5%；其后至 $53,500 为 17.5%；至 $78,100 为 30%；至 $180,000 为 33%；超出部分 39%。','Progressive income tax: 10.5% to $15,600; 17.5% to $53,500; 30% to $78,100; 33% to $180,000; then 39%.')}</li><li>{t('ACC 个人征费 1.75%（含 GST），年计费收入上限 $156,641，最高约 $2,741.22。','ACC earners’ levy: 1.75% including GST, capped at $156,641 annual earnings (about $2,741.22).')}</li><li>{t('学生贷款：主要工作超过 $464/周（$928/两周、$24,128/年）的部分扣 12%。','Main-job student loan: 12% above $464/week ($928/fortnight, $24,128/year).')}</li><li>{t('KiwiSaver 按税前工资计算；3% 仅限已获批的临时减率。未计雇主供款。','KiwiSaver uses gross pay; 3% requires an approved temporary reduction. Employer contributions excluded.')}</li></ul></details>
      <p className="v25g-hint">{t('仅供估算，不代替工资单或 IRD 计算。各周期独立四舍五入至分，年度数值可能与逐周相加有分差；未计 ME 税收抵免、奖金、副业、特殊税码与其他扣款。','Estimate only; does not replace payroll or IRD calculations. Each period rounds independently to cents; totals may differ from summed payslips. Excludes ME credits, bonuses, secondary jobs, special tax codes and other deductions.')}</p>
      <ToolSources ids={['minimum-wage','tax-rates','acc-levy','kiwisaver','kiwisaver-changes','student-loan','payroll-spec']} t={t} />
    </div></section>;
}
export function GSTCalculator({ t }: { t:T }) {
  const [amount,setAmount]=useState('115'), [direction,setDirection]=useState<'inclusive'|'exclusive'>('inclusive');
  const number=parseNumber(amount), result=number===null ? null : calculateGST(number,direction);
  const gstError = number !== null && number < 0
    ? t('金额不能为负数。', 'Amount cannot be negative.')
    : t('请输入有效的非负金额。', 'Enter a valid non-negative amount.');
  return <section id="tool-gst" className="v25g-tools"><ToolHeading eyebrow="QUICK CALCULATIONS" zh="消费税计算器" en="GST 15% Calculator" introZh="含税与不含税价格双向换算，单独显示 GST 金额。" introEn="Add or remove GST and see the tax component clearly." t={t} /><div className="sb-card v25g-calculator"><div className="v25g-calc-top"><Calculator aria-hidden="true" /><span className="ia-kicker">GST · 15%</span></div><div className="v25g-input-grid"><label htmlFor="gst-direction">{t('换算方向','Direction')}<select id="gst-direction" value={direction} onChange={e=>setDirection(e.target.value as typeof direction)}><option value="inclusive">{t('含税价 → 不含税价','Including GST → Excluding GST')}</option><option value="exclusive">{t('不含税价 → 含税价','Excluding GST → Including GST')}</option></select></label><label htmlFor="gst-amount">{t('金额（NZD）','Amount (NZD)')}<input id="gst-amount" type="number" min="0" step="any" inputMode="decimal" aria-invalid={result===null} value={amount} onChange={e=>setAmount(e.target.value)} /></label></div>
      <div className="v25g-gst-results" aria-live="polite">{[['exclusive','不含税','Excluding GST'],['gst','GST 金额','GST amount'],['inclusive','含税总额','Including GST']].map(([key,zh,en])=><div key={key}><span>{t(zh,en)}</span><CountValue testId={'gst-'+key} value={result ? result[key as keyof typeof result] : null} /></div>)}</div>
      {result ? <p className="v25g-hint">{t('加 GST：不含税价 × 1.15；去 GST：含税价 ÷ 1.15；含税价中的 GST = 含税价 × 3/23。适用于标准税率，特殊或免税交易另查。','Add GST: × 1.15; remove GST: ÷ 1.15; tax component = inclusive price × 3/23. Standard-rated supplies only.')}</p> : <p className="v25g-error" role="alert" data-testid="gst-error">{gstError}</p>}<ToolSources ids={['gst']} t={t} /></div></section>;
}
const unitLabels: Record<Unit,string>={c:'°C',f:'°F',k:'K',kg:'公斤 kg',jin:'市斤 jin',lb:'磅 lb',m2:'m²',ft2:'ft²'};
function ConversionRow({ id, kind, zh, en, units, initial, t }: { id:string; kind:UnitKind; zh:string; en:string; units:Unit[]; initial:string; t:T }) {
  const [input,setInput]=useState(initial), [from,setFrom]=useState<Unit>(units[0]), [to,setTo]=useState<Unit>(units[1]);
  const number=parseNumber(input), result=number===null ? null : convertUnits(number,from,to);
  const minAttr = kind === 'temperature'
    ? (from === 'c' ? ABSOLUTE_ZERO.c : from === 'f' ? ABSOLUTE_ZERO.f : ABSOLUTE_ZERO.k)
    : 0;
  const belowAbsZero = kind === 'temperature' && number !== null && (from === 'c' || from === 'f' || from === 'k') && number < ABSOLUTE_ZERO[from];
  const errorMessage = belowAbsZero
    ? t('温度不能低于绝对零度（-273.15 °C / -459.67 °F / 0 K）。', 'Temperature cannot be below absolute zero (-273.15 °C / -459.67 °F / 0 K).')
    : kind === 'weight' && number !== null && number < 0
      ? t('重量不能为负数。', 'Weight cannot be negative.')
      : kind === 'area' && number !== null && number < 0
        ? t('面积不能为负数。', 'Area cannot be negative.')
        : t('请输入有效数值。', 'Enter a valid number.');
  const format = (v: number) => formatUnitResult(v, kind);
  return <article className="v25g-unit-row"><BilingualTitle zh={zh} en={en} t={t} /><div className="v25g-conversion-fields"><label htmlFor={id+'-input'} className="sr-only">{t(zh+'数值',en+' value')}</label><input id={id+'-input'} type="number" min={minAttr} step="any" inputMode={kind==='temperature'?'text':'decimal'} aria-invalid={result===null} value={input} onChange={e=>setInput(e.target.value)} /><label htmlFor={id+'-from'} className="sr-only">{t(zh+'原单位',en+' from unit')}</label><select id={id+'-from'} value={from} onChange={e=>setFrom(e.target.value as Unit)}>{units.map(unit=><option key={unit} value={unit}>{t(unitLabels[unit],unitLabels[unit].replace(/[\u3400-\u9fff ]+/g,''))}</option>)}</select><button type="button" className="v25g-swap" aria-label={t('交换'+zh+'单位','Swap '+en+' units')} onClick={()=>{setFrom(to);setTo(from);}}><ArrowRightLeft aria-hidden="true" /></button><label htmlFor={id+'-to'} className="sr-only">{t(zh+'目标单位',en+' to unit')}</label><select id={id+'-to'} value={to} onChange={e=>setTo(e.target.value as Unit)}>{units.map(unit=><option key={unit} value={unit}>{t(unitLabels[unit],unitLabels[unit].replace(/[\u3400-\u9fff ]+/g,''))}</option>)}</select></div><div className="v25g-conversion-output" aria-live="polite"><CountValue id={id+'-result'} value={result} format={format} /><span>{t(unitLabels[to],unitLabels[to].replace(/[\u3400-\u9fff ]+/g,''))}</span></div>{result===null&&<p className="v25g-error" role="alert" data-testid={id+'-error'}>{errorMessage}</p>}</article>;
}
export function UnitConverter({ t }: {t:T}) {
  return <section id="tool-units" className="v25g-tools"><ToolHeading eyebrow="EVERYDAY MEASURES" zh="单位换算" en="Unit Converter" introZh="边输入边换算。做饭、看体重或比较房屋面积时，少算一步。" introEn="Convert as you type, from oven temperatures to weight and floor area." t={t} /><div className="sb-card v25g-calculator"><div className="v25g-unit-grid"><ConversionRow id="temperature" kind="temperature" zh="温度" en="Temperature" units={['f','c']} initial="350" t={t} /><ConversionRow id="weight" kind="weight" zh="重量" en="Weight" units={['jin','kg','lb']} initial="2" t={t} /><ConversionRow id="area" kind="area" zh="面积" en="Area" units={['m2','ft2']} initial="100" t={t} /></div><p className="v25g-hint">{t('°F = °C × 1.8 + 32；1 lb = 0.45359237 kg。市斤按中国大陆常用口径 1 斤 = 0.5 kg（本工具约定）。1 ft² = 0.09290304 m²，由 1 ft = 0.3048 m 平方推得。','°F = °C × 1.8 + 32; 1 lb = 0.45359237 kg. Jin uses the mainland-China convention of 0.5 kg. 1 ft² = 0.09290304 m², derived by squaring 0.3048 m/ft.')}</p><ToolSources ids={['conversion','measurement']} t={t} /></div></section>;
}

export function SeasonalReminders({ t }: {t:T}) {
  return <div className="v25g-tools"><section id="tool-fishing"><ToolHeading eyebrow="SEASONAL · BEFORE YOU GO" zh="钓鱼与采集规则" en="Fishing & Shellfish Rules" introZh="先确认海区、物种和关闭区，再查看限量。以下为一般休闲捕捞摘要，现场禁采与临时规则优先。" introEn="Check the area, species and closures first. Local closures and temporary rules override these recreational limits." t={t} />
    <div className="sb-card v25g-season-card"><div className="v25g-season-title"><Fish aria-hidden="true" /><BilingualTitle zh="怀卡托河鳗鱼" en="Waikato River tuna / freshwater eels" t={t} /></div><p>{t('淡水鳗鱼每人每天最多 6 条，长鳍与短鳍合计。受保护水域可能禁止捕捞；渔具、网具及具体地点限制须另查 MPI。','Freshwater eels: 6 per person per day, longfin and shortfin combined. Protected waters may prohibit fishing; check MPI for gear and local restrictions.')}</p><p className="v25g-hint">{t('不把商业捕捞的规格当作休闲规则。所引鳗鱼页面未列休闲最小体长，具体规格待确认。','The cited eel page does not state a recreational minimum length; confirm location-specific requirements.')}</p><ToolSources ids={['mpi-eel','mpi-region']} t={t} /></div>
    <div className="sb-card v25g-season-card"><BilingualTitle zh="东西海岸贝类限额" en="West & east coast shellfish limits" t={t} /><div className="v25g-warning"><strong>{t('2026-11-01 起：潮间带新限制','New intertidal restrictions from 1 November 2026')}</strong><p>{t('指定 Auckland–Coromandel 潮间带（平均高潮线至当时水深 2 米处）禁止采集贻贝等多数无脊椎动物，只有列明物种例外。东岸指定段为 Cape Rodney 至 Houmanga Point（Waihi Beach 以北），西岸指定段为 Muriwai 的 Ōkiritoto Stream 至 Port Waikato，另含 Waiheke 岸线。海区限额范围与潮间带关闭范围并不相同。','The defined Auckland–Coromandel intertidal zone, from mean high water to the point where water is 2 m deep, closes mussel and most invertebrate harvesting except listed species. Defined mainland stretches: Cape Rodney to Houmanga Point on the east; Ōkiritoto Stream, Muriwai, to Port Waikato on the west; plus Waiheke. Bag-limit and intertidal boundaries differ.')}</p></div>
      <p>{t('Waikato 西岸（如 Raglan、Kāwhia）先在 MPI 地图确认 Auckland / Kermadec 海区及是否落入限额子区；Coromandel 东西岸均须核对 Auckland–Coromandel 子区与当地关闭区。表中所有数量均为每人每天，只适用于开放水域。','For Waikato west-coast sites such as Raglan and Kāwhia, confirm the Auckland/Kermadec area and any sub-area in the MPI map. Both Coromandel coasts need sub-area and closure checks. All amounts below are per person per day in open waters only.')}</p>
      <div className="v25g-table-wrap" tabIndex={0} role="region" aria-label={t("数据表，可横向滚动","Data table, scroll horizontally")}><table className="v25g-fish-table"><caption>{t('一般限额摘要 · 关闭区不可按表采集','General summary · no harvesting in closed areas')}</caption><thead><tr><th scope="col">{t('物种','Species')}</th><th scope="col">{t('较大海区一般限额','Wider area limit')}</th><th scope="col">Auckland–Coromandel</th><th scope="col">{t('最小尺寸','Minimum size')}</th></tr></thead><tbody>{SHELLFISH.map(item=><tr key={item.id} data-shellfish={item.id}><th scope="row"><span>{t(item.zh,item.en)}</span>{t('中','en')!=='en'&&<small>{item.en}</small>}</th><td>{item.general}</td><td>{item.coromandel==='关闭 / Closed'?t('关闭 · 禁采','Closed · no take'):item.coromandel}</td><td>{item.size}</td></tr>)}</tbody></table></div>
      <p className="v25g-hint">{t('—：MPI 通用表未设最小尺寸，并不代表没有地点限制。* 蓝／马贻贝一般海区属于混合限额；Auckland–Coromandel 贻贝合计最多 50，只可含最多 10 只绿唇贻贝，且指定潮间带内均禁采。','—: no general minimum in the MPI table; local restrictions still apply. * Blue/horse mussels are under a combined limit in the wider area. Auckland–Coromandel: up to 50 mussels combined, including at most 10 green-lipped; all mussels prohibited in the defined intertidal zone.')}</p>
      <p className="v25g-warning">{t('Coromandel 扇贝渔场 SCA CS 全面关闭。不要把通用表的 20 只／100 mm 当作开放许可。其他开放海区通用扇贝季为 9 月 1 日至次年 3 月 31 日，仍须查具体地点。Toheroa 禁采、禁止扰动。','All of Coromandel scallop fishery SCA CS is closed. The general 20 / 100 mm entry is not permission to harvest. Where open, the general scallop season is 1 September–31 March, subject to local rules. Toheroa cannot be taken or disturbed.')}</p><ToolSources ids={['mpi-region','mpi-2026','mpi-scallop']} t={t} /></div>
    <div className="sb-card v25g-season-card"><BilingualTitle zh="出发前最后核对" en="Check before collecting" t={t} /><ol><li>{t('用 NZ Fishing Rules App 按位置核对当天规则、海洋保护区、临时关闭与 rāhui；尊重当地告示。','Use the NZ Fishing Rules App for location-specific rules, marine reserves, temporary closures and rāhui; follow local notices.')}</li><li>{t('采贝前查看 MPI 生物毒素警报；没有捕捞禁令，不等于可安全食用。','Check MPI shellfish biotoxin alerts; legal harvesting does not guarantee safe eating.')}</li><li>{t('超量、尺寸不符或在关闭区捕捞可能被罚款及没收渔获／设备。具体罚额依违法情形，不在此估算。','Excess, undersized or closed-area catches can lead to fines and forfeiture of catch/equipment. Penalties depend on the offence.')}</li></ol><ToolSources ids={['mpi-app','mpi-toxin','mpi-fines']} t={t} /></div></section>
    <section id="tool-pollen-flu" className="v25g-health-section"><ToolHeading eyebrow="SEASONAL · HEALTH" zh="花粉季与流感提醒" en="Pollen & Flu" introZh="按季节提前准备；疫苗资格与当季情况以 Health NZ 最新资料为准。" introEn="Prepare for the season. Check Health NZ for current vaccine eligibility and seasonal updates." t={t} />
      <div className="v25g-health-grid"><article className="sb-card v25g-season-card"><BilingualTitle zh="花粉过敏" en="Pollen & hay fever" t={t} /><p>{t('新西兰花粉季起止月份：待确认。所引 Health NZ 页面未提供统一月历，请从其官方页面进入每日花粉预报，按当地植物与天气判断。','NZ pollen-season start/end months: unconfirmed. The cited Health NZ page does not publish one national calendar; follow its daily pollen forecast link for local conditions.')}</p><p>{t('高花粉、风大或雷雨后可减少户外接触；症状影响生活或合并哮喘时，向 GP 或药师咨询。','Reduce exposure when pollen is high, on windy days or after thunderstorms. Ask a GP or pharmacist about troublesome symptoms, especially with asthma.')}</p><ToolSources ids={['hayfever']} t={t} /></article>
      <article className="sb-card v25g-season-card"><BilingualTitle zh="流感与疫苗" en="Flu & vaccination" t={t} /><p>{t('流感冬季最常见；2026 年流感季开始较晚，可能延长。疫苗每年 4 月 1 日起提供，Health NZ 建议每年接种。','Flu is most common in winter. The 2026 season began later and may last longer. Vaccines are available from 1 April each year; Health NZ recommends annual immunisation.')}</p><p>{t('2026 免费资格包括：65 岁及以上、孕妇、符合条件的长期病患者、列明的精神健康状况或使用二／三级精神健康与成瘾服务者。自 2026-09-01 起，6 个月至未满 5 岁儿童亦获资助。具体资格请由接种机构核对。','2026 free eligibility includes age 65+, pregnancy, qualifying long-term conditions, specified mental health conditions or secondary/tertiary mental health and addiction services. From 1 September 2026, children aged 6 months to under 5 are also funded. Confirm exact eligibility with the vaccinator.')}</p><ToolSources ids={['flu']} t={t} /></article></div>
      <article className="sb-card v25g-healthline"><HeartPulse aria-hidden="true" /><div><BilingualTitle zh="健康热线" en="Healthline" t={t} /><a href="tel:0800611116">0800 611 116</a><p>{t('不确定如何处理不适，可拨打 Healthline 获取建议。','Call Healthline for advice when you are unsure what to do.')}</p></div><ToolSources ids={['gp','mpi-toxin']} t={t} /></article>
    </section></div>;
}
const SHORTCUTS = [
  {tab:'pay',at:'tool-pay',zh:'税后收入计算',en:'Take-home pay',noteZh:'工资与扣款，一眼看清',noteEn:'See your pay after deductions',Icon:Calculator},
  {tab:'checklist',at:'tool-checklist',zh:'留学生到达清单',en:'Student arrival checklist',noteZh:'从签证、保险到开户报到',noteEn:'From visas and insurance to banking and enrolment',Icon:CheckSquare},
  {tab:'urgent',at:'urgent-clinics',zh:'急诊与健康热线',en:'Urgent care',noteZh:'需要时，快速找到帮助',noteEn:'Find help when you need it',Icon:HeartPulse},
  {tab:'other',at:'tool-find-school',zh:'学区查询',en:'Find a school',noteZh:'输入地址，查学校和学区',noteEn:'Check schools and zones',Icon:BookOpen},
] as const;
/** `children` sit between the heading and the shortcut tiles (homepage: the address lookup bar). */
export function CommonTools({t,children}:{t:T;children?:React.ReactNode}) {
  return <section className="v25g-common" id="common-tools"><div className="sb-container"><div className="v25g-common-heading"><div><BilingualTitle as="h2" zh="常用工具" en="Everyday tools" t={t} /></div><a href="/tools/pay/" className="sb-action">{t('全部工具','All tools')}<ArrowRight aria-hidden="true" /></a></div>{children}<div className="v25g-shortcuts">{SHORTCUTS.map(item=><a className="sb-card v25g-shortcut" href={href('tools', item.tab, undefined, item.at)} key={item.at}><item.Icon aria-hidden="true" /><BilingualTitle zh={item.zh} en={item.en} t={t} /></a>)}</div></div></section>;
}
export function PracticalTools({tab,t}:{tab:string;t:T}) {
  if(tab==='checklist')return <ArrivalChecklist t={t} />;
  if(tab==='pay')return <PayCalculator t={t} />;
  if(tab==='gst')return <><GSTCalculator t={t} /><UnitConverter t={t} /></>;
  if(tab==='units')return <><UnitConverter t={t} /><BedSizeGuide t={t} /></>;
  if(tab==='seasonal')return <SeasonalReminders t={t} />;
  return null;
}
