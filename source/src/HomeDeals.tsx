import React, { useState } from 'react';
import { ChevronDown, Clock, Timer } from 'lucide-react';
import DEALS from './data/deals.json';

type T = (zh: string, en: string) => string;
type Buy = { art: string; zh: string; en: string; store: string; price: number; unit?: string; vsZh: string; vsEn: string; vs: number; until?: string };

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const day = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const enDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const money = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

/** Homepage 屯里比价: this week's checked prices as product cards (Frank's design, 2026-12-22).
 *  Data: data/deals.json, refreshed every Monday; `art` names a drawing in public/photos/deals/. The whole section hides itself once the week is over. */
export function HomeDeals({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  const [tab, setTab] = useState(0);
  const [all, setAll] = useState(false);
  const today = nzToday();
  if (today > DEALS.to) return null;
  const zh = lang === 'zh';
  const group = DEALS.groups[tab];
  const live = (group.buy as Buy[]).filter(d => (d.until ?? DEALS.to) >= today);
  const more = live.length > 4 || group.wait.length > 2;
  return <section className="hl-deals" aria-label={t('屯里比价', 'Tron Prices')} data-testid="home-deals"><div className="sb-container">
    <div className="hl-deals-head">
      <div><h2>{zh ? '屯里比价' : 'Tron Prices'}</h2>
        <p><Clock aria-hidden="true" />{zh ? `${day(DEALS.checked)} 查的价，每周一更新` : `Checked ${enDay(DEALS.checked)}, updated every Monday`}</p></div>
      <div className="hl-deals-tabs" role="group" aria-label={t('分类', 'Category')}>{DEALS.groups.map((g, i) =>
        <button key={g.id} type="button" aria-pressed={i === tab} onClick={() => setTab(i)}>{zh ? g.zh : g.en}</button>)}</div>
    </div>
    <ul className="hl-deals-shelf">{(all ? live : live.slice(0, 4)).map(d => {
      const [whole, cents] = d.price.toFixed(2).split('.');
      return <li key={d.zh} className="hl-deal">
        <strong>{zh ? d.zh : d.en}</strong>
        <img src={`/photos/deals/${d.art}.svg`} alt="" width="68" height="68" loading="lazy" />
        <span className="hl-deal-store">{d.store}</span>
        <span className="hl-deal-price"><i>$</i><b>{whole}</b><span>{cents !== '00' && <em>{cents}</em>}{d.unit && <small>{d.unit}</small>}</span></span>
        <span className="hl-deal-vs"><span>{zh ? d.vsZh : d.vsEn} {money(d.vs)}</span>{d.until && <span>{zh ? `到 ${day(d.until)}` : `to ${enDay(d.until)}`}</span>}</span>
      </li>;
    })}</ul>
    <div className="hl-deals-wait"><strong><Timer aria-hidden="true" />{t('先别急', 'Hold off')}</strong><ul>{(all ? group.wait : group.wait.slice(0, 2)).map(w =>
      <li key={w.zh}><span>{zh ? w.zh : w.en}</span><b>{zh ? w.tipZh : w.tipEn}</b></li>)}</ul></div>
    {more && <button type="button" className="hl-deals-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('收起', 'Show less') : zh ? `看全部：${live.length} 样值得买，${group.wait.length} 样先别急` : `See all: ${live.length} good buys, ${group.wait.length} to hold off on`}<ChevronDown aria-hidden="true" /></button>}
  </div></section>;
}
