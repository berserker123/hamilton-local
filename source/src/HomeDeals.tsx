import React, { useState } from 'react';
import { ChevronDown, Clock, Timer } from 'lucide-react';
import DEALS from './data/deals.json';

type T = (zh: string, en: string) => string;
type Buy = { art: string; zh: string; en: string; store: string; price: number; unit?: string; vsZh: string; vsEn: string; vs: number; until?: string; long?: boolean; url?: string; cat?: string };
type Cat = { id: string; zh: string; en: string };

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const day = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const enDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const money = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

/** Homepage 屯里比价: this week's checked prices (Frank's second design, 2026-12-22): full rows of four small cards, the rest as a two-column list.
 *  Data: data/deals.json, refreshed every Monday; `art` names a drawing in public/photos/deals/. The whole section hides itself once the week is over. */
export function HomeDeals({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  const [tab, setTab] = useState(0);
  const [allWait, setAllWait] = useState(false);
  const [cat, setCat] = useState('');
  const today = nzToday();
  if (today > DEALS.to) return null;
  const zh = lang === 'zh';
  const group = DEALS.groups[tab];
  const live = (group.buy as Buy[]).filter(d => (d.until ?? DEALS.to) >= today);
  const cards = live.length >= 8 ? 8 : 4;
  // Groceries: the cards are the week's picks, everything else is listed by category. Other tabs show the first 14; the rest move up when an offer ends.
  const rest = live.slice(cards);
  const cats = ((group as { cats?: Cat[] }).cats ?? []).filter(c => rest.some(d => d.cat === c.id));
  const open = cats.find(c => c.id === cat) ?? cats[0];
  const list = open ? rest.filter(d => d.cat === open.id) : rest.slice(0, 14 - cards);
  const nwEnd = open && rest.find(d => d.store.startsWith('New World') && d.until)?.until; // list rows leave the date to the note below them
  const hidden = group.wait.length - 2;
  // A short comparison leaves room for the end date on its own line; otherwise the date sits by the price.
  const item = (d: Buy, row = false) => {
    const until = !(row && open) && d.until && (zh ? `到 ${day(d.until)}` : `to ${enDay(d.until)}`);
    const vs = zh ? (row ? d.vsZh.replace(/ 卖$/, '') : d.vsZh) : d.vsEn;
    const inline = vs.length < 5;
    const Box = d.url ? 'a' : 'div';
    return <li key={d.zh}><Box className={'hl-deal' + (d.long ? ' is-long' : '')} {...(d.url && { href: d.url, target: '_blank', rel: 'noopener noreferrer' })}>
    <img className={d.art.endsWith('.svg') ? 'is-drawn' : undefined} src={`/photos/deals/${d.art}`} alt="" width="72" height="72" loading="lazy" />
    <span className="hl-deal-text">
      <strong>{zh ? d.zh : d.en}</strong>
      <span className="hl-deal-store">{row ? d.store.replace(' Rototuna', '') : d.store}</span>
      <span className="hl-deal-price">{money(d.price)}{d.unit && <small>{d.unit}</small>}{until && !inline && <small className="hl-deal-until">{until}</small>}</span>
      <span className="hl-deal-vs">{vs} {money(d.vs)}{until && inline && ` · ${until}`}</span>
    </span>
  </Box></li>;
  };
  const waitItem = (w: typeof group.wait[number]) => {
    const [name, rest] = (zh ? w.zh.replace('：', ': ') : w.en).split(': ');
    return <li key={w.zh}><span><em>{name}:</em> {rest}</span><b>{zh ? w.tipZh : w.tipEn}</b></li>;
  };
  return <section className="hl-deals" aria-label={t('屯里比价', 'Tron Prices')} data-testid="home-deals"><div className="sb-container">
    <div className="hl-deals-head">
      <div><h2>{zh ? '屯里比价' : 'Tron Prices'}</h2>
        <p><Clock aria-hidden="true" />{zh ? `${day(DEALS.checked)} 查价格 · 每周一更新` : `Checked ${enDay(DEALS.checked)} · updated every Monday`}</p></div>
      <div className="hl-deals-tabs" role="group" aria-label={t('分类', 'Category')}>{DEALS.groups.map((g, i) =>
        <button key={g.id} type="button" aria-pressed={i === tab} onClick={() => { setTab(i); setAllWait(false); }}>{zh ? g.zh : g.en}</button>)}</div>
    </div>
    <ul className="hl-deals-cards">{live.slice(0, cards).map(d => item(d))}</ul>
    {open && <div className="hl-deals-cats" role="group" aria-label={t('按类别看', 'By category')}>{cats.map(c =>
      <button key={c.id} type="button" aria-pressed={c === open} onClick={() => setCat(c.id)}>{zh ? c.zh : c.en}<small>{rest.filter(d => d.cat === c.id).length}</small></button>)}</div>}
    {list.length > 0 && <ul className="hl-deals-list">{list.map(d => item(d, true))}</ul>}
    {nwEnd && <p className="hl-deals-note">{t(`New World 查的是 Rototuna 店，特价到 ${day(nwEnd)}，部分要刷 Club+ 会员卡。`, `New World prices are from Rototuna. Its specials end ${enDay(nwEnd)}; some need a Club+ card.`)}</p>}
    <div className="hl-deals-wait"><strong><Timer aria-hidden="true" />{t('先别急', 'Hold off')}</strong>
      <ul className={allWait ? 'is-all' : undefined}>{(allWait ? group.wait : group.wait.slice(0, 2)).map(waitItem)}</ul>
      {hidden > 0 && <button type="button" aria-expanded={allWait} aria-label={allWait ? t('收起', 'Show less') : zh ? `还有 ${hidden} 样` : `${hidden} more`} onClick={() => setAllWait(!allWait)}><ChevronDown aria-hidden="true" /></button>}</div>
  </div></section>;
}
