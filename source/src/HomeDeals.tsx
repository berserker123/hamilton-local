import React, { useState } from 'react';
import DEALS from './data/deals.json';

type T = (zh: string, en: string) => string;
type Buy = { zh: string; en: string; store: string; price: number; unit?: string; vsZh: string; vsEn: string; vs: number; until?: string };

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const day = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const enDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const money = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

/** Homepage 屯里比价: this week's checked prices as shelf labels on a rail.
 *  Data: data/deals.json, refreshed every Monday; the whole section hides itself once the week is over. */
export function HomeDeals({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  const [tab, setTab] = useState(0);
  const today = nzToday();
  if (today > DEALS.to) return null;
  const zh = lang === 'zh';
  const group = DEALS.groups[tab];
  const live = (group.buy as Buy[]).filter(d => (d.until ?? DEALS.to) >= today).slice(0, 4);
  return <section className="hl-deals" aria-label={t('屯里比价', 'Tron Prices')} data-testid="home-deals"><div className="sb-container">
    <div className="hl-deals-head">
      <div><h2>{zh ? '屯里比价' : 'Tron Prices'}</h2>
        <p>{zh ? `${day(DEALS.checked)} 查的价，每周一更新` : `Checked ${enDay(DEALS.checked)}, updated every Monday`}</p></div>
      <div className="hl-deals-tabs" role="group" aria-label={t('分类', 'Category')}>{DEALS.groups.map((g, i) =>
        <button key={g.id} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}>{zh ? g.zh : g.en}</button>)}</div>
    </div>
    <ul className="hl-deals-shelf">{live.map(d => {
      const [whole, cents] = d.price.toFixed(2).split('.');
      return <li key={d.zh} className="hl-tag">
        <strong>{zh ? d.zh : d.en}</strong>
        <span className="hl-tag-store">{d.store}</span>
        <span className="hl-tag-price"><i>$</i><b>{whole}</b><span>{cents !== '00' && <em>{cents}</em>}{d.unit && <small>{d.unit}</small>}</span></span>
        <span className="hl-tag-vs"><span>{zh ? d.vsZh.replace(/([A-Za-z])$/, "$1 ") + "卖 " : d.vsEn + " "}{money(d.vs)}</span>{d.until && <span>{zh ? `到 ${day(d.until)}` : `to ${enDay(d.until)}`}</span>}</span>
      </li>;
    })}</ul>
    <div className="hl-deals-wait"><strong>{t('先别急', 'Hold off')}</strong><ul>{group.wait.map(w =>
      <li key={w.zh}><span>{zh ? w.zh : w.en}</span><b>{zh ? w.tipZh : w.tipEn}</b></li>)}</ul></div>
  </div></section>;
}
