import React, { useState } from 'react';
import { ChevronDown, Clock, Timer } from 'lucide-react';
import DEALS from './data/deals.json';
import { chainOf, chainsIn, saving, vsLabel, type Deal } from './deal-model';

type T = (zh: string, en: string) => string;
type Cat = { id: string; zh: string; en: string };

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
const day = (iso: string) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8))}`;
const enDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const money = (n: number) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));

// Two rows of four; phones show one column, so fewer to scroll past.
const firstCards = () => (typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches ? 6 : 8);

/** Homepage 屯里比价 (Frank's third design, 2026-12-25): pick a shop on the right, a category below, read rows of four cards.
 *  Data: data/deals.json, refreshed every Monday; `art` names a drawing in public/photos/deals/. Shops, categories, counts and
 *  savings all come from it. An optional `notice` ({ zh, en }) shows as a banner under the heading while the week is current.
 *  Once the week is over the section hides itself, unless the data carries a `pauseNotice` (zhTitle, zhBody, enTitle, enBody,
 *  updated): then the heading stays and one card says why this week is paused, with no prices. A group or "先别急" list with no
 *  current items is left out. An item without `vs` (no comparison price) shows "本周传单特价" instead of a second price. */

type Notice = { zh: string; en: string };
type PauseNotice = { zhTitle: string; zhBody: string; enTitle: string; enBody: string; updated?: string };

/** Which view the section shows on a New Zealand date: this week's cards, the pause notice, or nothing. */
export function dealsView(today: string, to: string, pause?: PauseNotice | null): 'cards' | 'paused' | 'hidden' {
  if (today <= to) return 'cards';
  return pause ? 'paused' : 'hidden';
}

/** The first group that still has current items, so an emptied group never opens as a blank tab. */
export function firstLiveGroup(counts: number[]) { const i = counts.findIndex(n => n > 0); return i < 0 ? 0 : i; }
export function HomeDeals({ t, lang }: { t: T; lang: 'zh' | 'en' }) {
  const today = nzToday();
  const [tab, setTab] = useState(() => firstLiveGroup(DEALS.groups.map(g => (g.buy as Deal[]).filter(d => (d.until ?? DEALS.to) >= today).length)));
  const [allWait, setAllWait] = useState(false);
  const [cat, setCat] = useState('');
  const [chain, setChain] = useState('');
  const [all, setAll] = useState(false);
  const [first] = useState(firstCards);
  const zh = lang === 'zh';
  const extra = DEALS as { notice?: Notice; pauseNotice?: PauseNotice };
  const pause = extra.pauseNotice;
  const view = dealsView(today, DEALS.to, pause);
  if (view === 'hidden') return null;
  if (view === 'paused' && pause) return <section className="hl-deals" aria-label={t('屯里比价', 'Tron Prices')} data-testid="home-deals"><div className="sb-container">
    <div className="hl-deals-head"><div><h2>{zh ? '屯里比价' : 'Tron Prices'}</h2>
      {pause.updated && <p><Clock aria-hidden="true" /><time dateTime={pause.updated}>{zh ? `${pause.updated} 更新` : `Updated ${enDay(pause.updated)} ${pause.updated.slice(0, 4)}`}</time></p>}</div></div>
    <div className="hl-deals-pause" data-testid="deals-pause">
      <strong>{zh ? pause.zhTitle : pause.enTitle}</strong>
      <p>{zh ? pause.zhBody : pause.enBody}</p>
    </div>
  </div></section>;
  const liveIn = (i: number) => (DEALS.groups[i].buy as Deal[]).filter(d => (d.until ?? DEALS.to) >= today);
  const group = DEALS.groups[tab];
  const live = liveIn(tab);
  const chains = chainsIn(live);
  const atChain = (d: Deal) => !chain || chainOf(d.store) === chain;
  const shown = live.filter(d => atChain(d) && (!cat || d.cat === cat));
  const cards = all ? shown : shown.slice(0, first);
  const more = shown.length - first;
  const branch = cards.some(d => d.store !== chainOf(d.store));
  const pick = (nextTab: number, nextCat = '') => {
    if (nextTab !== tab) { setChain(''); setAllWait(false); }
    setTab(nextTab); setCat(nextCat); setAll(false);
  };
  const hidden = group.wait.length - 2;
  const item = (d: Deal) => {
    const save = saving(d);
    const Box = d.url ? 'a' : 'div';
    return <li key={d.zh}><Box className="hl-deal" {...(d.url && { href: d.url, target: '_blank', rel: 'noopener noreferrer' })}>
      <img className={d.art.endsWith('.svg') ? 'is-drawn' : undefined} src={`/photos/deals/${d.art}`} alt="" width="80" height="80" loading="lazy" />
      <span className="hl-deal-text">
        <strong>{zh ? d.zh : d.en}</strong>
        <span className="hl-deal-row is-best"><span>{chainOf(d.store)}</span><b>{money(d.price)}{d.unit && <small>{d.unit}</small>}</b></span>
        {d.vs != null && d.vsZh ? <span className="hl-deal-row"><span>{vsLabel(d, zh)}</span><span>{money(d.vs)}</span></span>
          : <span className="hl-deal-row is-special"><span>{d.store === 'The Warehouse' ? t('门店日常价', 'Regular price') : t('本周传单特价', 'Mailer special')}</span></span>}
        {(save || d.until) && <span className="hl-deal-meta">{save && <em>{zh ? '省' : 'Save'} {money(save)}{d.unit}</em>}{d.until && <span>{zh ? `到 ${day(d.until)}` : `to ${enDay(d.until)}`}</span>}</span>}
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
      {chains.length > 1 && <div className="hl-deals-tabs" role="group" aria-label={t('哪家便宜', 'Cheapest at')}>{['', ...chains].map(name =>
        <button key={name} type="button" aria-pressed={name === chain} disabled={!!name && !live.some(d => chainOf(d.store) === name && (!cat || d.cat === cat))} onClick={() => { setChain(name); setAll(false); }}>{name || t('全部', 'All')}</button>)}</div>}
    </div>
    {extra.notice && <p className="hl-deals-notice" data-testid="deals-notice">{zh ? extra.notice.zh : extra.notice.en}</p>}
    <div className="hl-deals-cats" role="group" aria-label={t('分类', 'Category')}>
      {DEALS.groups.map((g, i) => liveIn(i).length > 0 && <button key={g.id} type="button" aria-pressed={i === tab && !cat} onClick={() => pick(i)}>{zh ? g.zh : g.en}</button>)}
      {DEALS.groups.map((g, i) => ((g as { cats?: Cat[] }).cats ?? []).map(c => {
        const inCat = liveIn(i).filter(d => d.cat === c.id);
        const count = i === tab ? inCat.filter(atChain).length : inCat.length;
        return inCat.length > 0 && <button key={g.id + c.id} type="button" aria-pressed={i === tab && c.id === cat} disabled={!count} onClick={() => pick(i, c.id)}>{zh ? c.zh : c.en}<small>{count}</small></button>;
      }))}
    </div>
    <ul className="hl-deals-cards">{cards.map(item)}</ul>
    {more > 0 && <button type="button" className="hl-deals-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? t('收起', 'Show less') : zh ? `还有 ${more} 样` : `${more} more`}<ChevronDown aria-hidden="true" /></button>}
    {branch && <p className="hl-deals-note">{t('New World 查的是 Rototuna 店，部分特价要刷 Club+ 会员卡。', 'New World prices are from Rototuna; some specials need a Club+ card.')}</p>}
    {group.wait.length > 0 && <div className="hl-deals-wait"><strong><Timer aria-hidden="true" />{t('先别急', 'Hold off')}</strong>
      <ul className={allWait ? 'is-all' : undefined}>{(allWait ? group.wait : group.wait.slice(0, 2)).map(waitItem)}</ul>
      {hidden > 0 && <button type="button" aria-expanded={allWait} aria-label={allWait ? t('收起', 'Show less') : zh ? `还有 ${hidden} 样` : `${hidden} more`} onClick={() => setAllWait(!allWait)}><ChevronDown aria-hidden="true" /></button>}</div>}
  </div></section>;
}
