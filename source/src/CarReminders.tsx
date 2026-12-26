import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { BilingualTitle } from './BilingualTitle';
import { href } from './site-routes.mjs';
import { CAR_CONFIG, CarConfig, CarResult, CarRow, MAX_CARS, emptyRow, leadText, loadManage, saveManage, subscribeCars, unsubscribeCars, yearOptions } from './car-model';

type T = (zh: string, en: string) => string;
type State = CarResult | 'idle' | 'sending' | 'loading' | 'saved' | 'removed' | 'expired';

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const WOF_RULES_URL = 'https://www.aa.co.nz/membership/aa-directions/driver/what-you-need-to-know-about-changing-wof-rules/';

function DueField({ idPrefix, kind, month, year, onChange, t }: { idPrefix: string; kind: 'wof' | 'rego'; month: string; year: string; onChange: (m: string, y: string) => void; t: T }) {
  const name = kind === 'wof' ? 'WOF' : 'Rego';
  return <fieldset className="hl-car-due">
    <legend>{t(`${name} 下次到期`, `${name} next due`)}</legend>
    <label htmlFor={`${idPrefix}-${kind}-m`} className="hl-sr-only">{t(`${name} 到期月份`, `${name} month`)}</label>
    <select id={`${idPrefix}-${kind}-m`} value={month} onChange={e => onChange(e.target.value, e.target.value ? year : '')}>
      <option value="">{t('不用提醒', 'No reminder')}</option>
      {MONTHS.map(m => <option key={m} value={m}>{t(`${m} 月`, new Date(2000, m - 1).toLocaleString('en-NZ', { month: 'long' }))}</option>)}
    </select>
    <label htmlFor={`${idPrefix}-${kind}-y`} className="hl-sr-only">{t(`${name} 到期年份（选填）`, `${name} year (optional)`)}</label>
    <select id={`${idPrefix}-${kind}-y`} value={year} disabled={!month} onChange={e => onChange(month, e.target.value)}>
      <option value="">{t('年份（选填）', 'Year (optional)')}</option>
      {yearOptions().map(y => <option key={y} value={y}>{y}</option>)}
    </select>
  </fieldset>;
}

export function CarReminders({ t, config = CAR_CONFIG, initialToken }: { t: T; config?: CarConfig; initialToken?: string }) {
  const [rows, setRows] = useState<CarRow[]>([emptyRow()]);
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<State>('idle');
  const [token, setToken] = useState(initialToken || '');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [lead] = useState(() => leadText(config.leadMonths));

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const m = q.get('m') || '';
    if (q.get('car') === 'expired') setState('expired');
    if (!m) return;
    setToken(m);
    setState('loading');
    loadManage(config, m).then(data => {
      if (!data) { setState('expired'); return; }
      setRows(data.rows); setMaskedEmail(data.email);
      setState(q.get('car') === 'confirmed' ? 'saved' : 'idle');
    });
  }, [config]);

  const manage = !!token && !!maskedEmail;
  const update = (i: number, patch: Partial<CarRow>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const r = manage ? await saveManage(config, token, rows) : await subscribeCars(config, email, rows, honeypot, undefined, t('zh', 'en') === 'en' ? 'en' : 'zh');
    setState(manage && r === 'ok' ? 'saved' : r);
  }
  async function onRemove() {
    setState('sending');
    const r = await unsubscribeCars(config, token);
    if (r === 'ok') { setRows([emptyRow()]); setMaskedEmail(''); setToken(''); setState('removed'); } else setState(r);
  }

  const messages: Partial<Record<State, [string, string]>> = {
    sending: ['正在提交……', 'Sending…'],
    loading: ['正在读取你的提醒……', 'Loading your reminders…'],
    ok: ['差一步：请到邮箱点确认链接，确认后才开始提醒。没收到的话看看垃圾邮件。', 'One more step: click the link in the email we just sent. Check your spam folder if it is not there.'],
    saved: ['已保存。到时候按这些月份提醒你。', 'Saved. We will remind you for these months.'],
    removed: ['已退订，你的记录已经删除。', 'Unsubscribed. Your details have been deleted.'],
    soon: ['提醒服务还在准备中，开通后这里就能登记。', 'Reminders are not open yet. You will be able to sign up here soon.'],
    invalid: ['请输入有效的邮箱地址。', 'Please enter a valid email address.'],
    no_month: ['每辆车至少选一个到期月份。', 'Choose at least one due month for each vehicle.'],
    busy: ['今天登记的人太多了，请明天再试。', 'Too many sign-ups today. Please try again tomorrow.'],
    error: ['没提交成功，请稍后再试。', 'Something went wrong. Please try again later.'],
    expired: ['这个链接已失效。重新登记一次就好。', 'This link has expired. Please sign up again.'],
  };
  const msg = messages[state];
  const isError = ['invalid', 'no_month', 'busy', 'error', 'expired'].includes(state);

  return <section id="tool-car" className="v25g-tools hl-car">
    <div className="v25-directory-heading v25g-heading">
      <BilingualTitle as="h2" zh="WOF / Rego 中文到期提醒" en="WOF & rego reminders" t={t} />
      <p className="v25g-intro">{t(`填好到期月份，${lead[0]}提醒你。不要车牌，不要姓名。`, `Enter the months they are due and we send ${lead[1]}. No plate number or name needed.`)}</p>
    </div>

    <form className="sb-card hl-car-form" onSubmit={onSubmit} noValidate>
      {manage && <p className="hl-car-who">{t('正在修改这个邮箱的提醒：', 'Editing reminders for ')}<strong>{maskedEmail}</strong></p>}
      {rows.map((row, i) => <div className="hl-car-row" key={i}>
        <div className="hl-car-row-head">
          <label htmlFor={`car-${i}-label`}>{rows.length > 1 ? t(`第 ${i + 1} 辆车`, `Vehicle ${i + 1}`) : t('车辆', 'Vehicle')}</label>
          <input id={`car-${i}-label`} type="text" maxLength={20} value={row.label} placeholder={t('称呼（选填），如「白色那辆」', 'Nickname (optional)')} onChange={e => update(i, { label: e.target.value })} />
          {rows.length > 1 && <button type="button" className="hl-car-remove" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={t(`删除第 ${i + 1} 辆车`, `Remove vehicle ${i + 1}`)}><Trash2 aria-hidden="true" /></button>}
        </div>
        <div className="hl-car-dues">
          <DueField idPrefix={`car-${i}`} kind="wof" month={row.wofMonth} year={row.wofYear} onChange={(m, y) => update(i, { wofMonth: m, wofYear: y })} t={t} />
          <DueField idPrefix={`car-${i}`} kind="rego" month={row.regoMonth} year={row.regoYear} onChange={(m, y) => update(i, { regoMonth: m, regoYear: y })} t={t} />
        </div>
      </div>)}
      {rows.length < MAX_CARS && <button type="button" className="hl-car-add" onClick={() => setRows([...rows, emptyRow()])}><Plus aria-hidden="true" />{t('再加一辆车', 'Add another vehicle')}</button>}

      {!manage && <div className="hl-sub-row hl-car-email">
        <label className="hl-sub-label" htmlFor="car-email">{t('邮箱', 'Email')}</label>
        <input id="car-email" className="hl-sub-input" type="email" required autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} aria-invalid={state === 'invalid'} aria-describedby="car-status" placeholder="name@example.com" />
      </div>}
      <div className="hl-car-hp" aria-hidden="true"><label htmlFor="car-website">Website</label><input id="car-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={e => setHoneypot(e.target.value)} /></div>
      <div className="hl-car-actions">
        <button type="submit" className="hl-sub-btn" disabled={state === 'sending' || state === 'loading'}>{manage ? t('保存修改', 'Save changes') : t('开通提醒', 'Start reminders')}</button>
        {manage && <button type="button" className="hl-car-unsub" onClick={onRemove} disabled={state === 'sending'}>{t('退订并删除记录', 'Unsubscribe and delete')}</button>}
      </div>
      <p id="car-status" className={'hl-sub-status' + (isError ? ' is-error' : '')} role={isError ? 'alert' : 'status'} aria-live="polite">{msg ? t(msg[0], msg[1]) : ''}</p>
      <p className="hl-ben-privacy"><ShieldCheck aria-hidden="true" /><span>{t('我们只保存邮箱、到期月份和你起的称呼，不收车牌、姓名、地址。每封邮件里都能改月份或退订，退订后记录直接删除。', 'We keep only your email, the due months and any nickname you add. No plate, name or address. Every email lets you change the months or unsubscribe, which deletes your details.')} <a href={href('privacy')}>{t('隐私政策', 'Privacy')}</a></span></p>
    </form>

    <div className="sb-card hl-car-help">
      <BilingualTitle as="h3" zh="到期月份在哪看？" en="Where to find the dates" t={t} />
      <ul>
        <li>{t('WOF：挡风玻璃上的 WOF 标签写着下次到期日。', 'WOF: the label on your windscreen shows the next due date.')}</li>
        <li>{t('Rego：NZTA 寄来的续费通知里有到期日。', 'Rego: the renewal notice from NZTA shows the expiry date.')}</li>
        <li>{t('2026 年 11 月 1 日起 WOF 规则改了，不少车改成两年查一次，2000 年以前的老车改成一年一次。不用自己算周期，照标签填下次到期月份就行，查完车再改。', 'WOF rules changed on 1 November 2026: many vehicles now need one every two years, and pre-2000 vehicles yearly. Just enter the month on your label and update it after each inspection.')} <a href={WOF_RULES_URL} target="_blank" rel="noopener noreferrer">{t('新规说明（AA）', 'About the new rules (AA)')}</a></li>
        <li>{t('年份可以不填：不填就每年同一个月提醒；填了只提醒那一次，到时候邮件里会请你改成下次的月份。', 'Year is optional: without it we remind you every year in that month; with it we remind you once and ask you to update it.')}</li>
      </ul>
      <p className="v25g-hint">{t('这是 Hamilton Local 的提醒服务，不是官方通知，请以 NZTA 和检测站的信息为准。', 'This is a Hamilton Local reminder service, not an official notice. NZTA and your inspector have the final word.')}</p>
    </div>
  </section>;
}
