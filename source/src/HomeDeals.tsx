import React, { useState } from 'react';
import { ChevronDown, Clock, Timer } from 'lucide-react';
import DEALS from './data/deals.json';

type T = (zh: string, en: string) => string;
type Buy = { art: string; zh: string; en: string; store: string; price: number; unit?: string; vsZh: string; vsEn: string; vs: number; until?: string };

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const day = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const enDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const money = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

/** Homepage 屯里比价: this week's checked prices (Frank's second design, 2026-12-22): full rows of four small cards, the rest as a two-column list.
 *  Data: data/deals.json, refreshed every Monday; `art` names a drawing in public/photos/deals/. The whole section hides itself once the week is over. */
export function HomeDeals({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  const [tab, setTab] = useState(0);
  const [allWait, setAllWait] = useState(false);
  const today = nzToday();
  if (today > DEALS.to) return null;
  const zh = lang === 'zh';
  const group = DEALS.groups[tab];
  const live = (group.buy as Buy[]).filter(d => (d.until ?? DEALS.to) >= today);
  const cards = live.length >= 8 ? 8 : 4;
  const hidden = group.wait.length - 2;
  const item = (d: Buy) => <li key={d.zh} className="hl-deal">
    <img src={`/photos/deals/${d.art}.svg`} alt="" width="64" height="64" loading="lazy" />
    <strong>{zh ? d.zh : d.en}</strong>
    <span className="hl-deal-store">{d.store}</span>
    <span className="hl-deal-price">{money(d.price)}{d.unit && <small>{d.unit}</small>}</span>
    <span className="hl-deal-vs"><span>{zh ? d.vsZh : d.vsEn} {money(d.vs)}</span>{d.until && <span>{zh ? `到 ${day(d.until)}` : `to ${enDay(d.until)}`}</span>}</span>
  </li>;
  return <section className="hl-deals" aria-label={t('屯里比价', 'Tron Prices')} data-testid="home-deals"><div className="sb-container">
    <div className="hl-deals-head">
      <div><h2>{zh ? '屯里比价' : 'Tron Prices'}</h2>
        <p><Clock aria-hidden="true" />{zh ? `${day(DEALS.checked)} 查的价，每周一更新` : `Checked ${enDay(DEALS.checked)}, updated every Monday`}</p></div>
      <div className="hl-deals-tabs" role="group" aria-label={t('分类', 'Category')}>{DEALS.groups.map((g, i) =>
        <button key={g.id} type="button" aria-pressed={i === tab} onClick={() => { setTab(i); setAllWait(false); }}>{zh ? g.zh : g.en}</button>)}</div>
    </div>
    <ul className="hl-deals-cards">{live.slice(0, cards).map(item)}</ul>
    {live.length > cards && <ul className="hl-deals-list">{live.slice(cards).map(item)}</ul>}
    <div className="hl-deals-wait"><strong><Timer aria-hidden="true" />{t('先别急', 'Hold off')}</strong>
      <ul>{(allWait ? group.wait : group.wait.slice(0, 2)).map(w =>
        <li key={w.zh}><span>{zh ? w.zh : w.en}</span><b>{zh ? w.tipZh : w.tipEn}</b></li>)}</ul>
      {hidden > 0 && <button type="button" aria-expanded={allWait} onClick={() => setAllWait(!allWait)}>{allWait ? t('收起', 'Less') : zh ? `还有 ${hidden} 样` : `${hidden} more`}<ChevronDown aria-hidden="true" /></button>}</div>
  </div></section>;
}
