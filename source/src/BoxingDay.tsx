import React, { useState } from 'react';
import { ArrowUpRight, Ban, Footprints, Gamepad2, House, ShoppingBag, Smartphone } from 'lucide-react';
import DATA from './data/boxing-day.json';
import { BOXING_END, isBoxingDay, isFestivePeriod, nzDateString } from './festive-window.mjs';
import { href } from './site-routes.mjs';

type T = (zh: string, en: string) => string;
type Verdict = 'go' | 'home' | 'skip' | 'virtual';
type Item = { id: string; v: Verdict; cat: string; plat?: string; zh: string; en: string; store: string; price: number; was: number; wasKind: string; wasStore?: string; url: string; whyZh: string; whyEn: string; until?: string };
type Start = { at: string; day?: boolean; end?: string; store: string; zh: string; en: string; url: string };

const money = (n: number) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-NZ') : n.toFixed(2));
const out = { target: '_blank', rel: 'noopener noreferrer' } as const;
const nzPart = (iso: string, opts: Intl.DateTimeFormatOptions, lang = 'en-NZ') => new Intl.DateTimeFormat(lang, { timeZone: 'Pacific/Auckland', ...opts }).format(new Date(iso));

/** Boxing Day special (Frank, 2026-12-24): not another discount list. Every item answers one question: is it worth leaving home for?
 *  Data: data/boxing-day.json. Offers drop off after their `until` date. */
export function BoxingDay({ t, now = Date.now() }: { t: T; now?: number }) {
  const [cat, setCat] = useState('all');
  const zh = t('中', 'en') === '中';
  const today = nzDateString(now);
  if (today > BOXING_END) return <section className="bd-page"><h2>{t('Boxing Day 特辑已经结束', 'The Boxing Day guide has ended')}</h2></section>;
  const live = (DATA.items as Item[]).filter(i => !i.until || i.until >= today);
  const plans = DATA.plans.filter(p => p.until >= today);
  const shown = live.filter(i => cat === 'all' || i.cat === cat);
  const of = (v: Verdict) => shown.filter(i => i.v === v);
  const showPlans = plans.length > 0 && (cat === 'all' || cat === 'digital');
  const starts = (DATA.starts as Start[]).filter(s => (s.end ?? '2026-12-26') >= today);
  const total = (v: Verdict) => live.filter(i => i.v === v).length + (v === 'virtual' ? plans.length : 0);
  const jumps = ([['go', t('值得跑一趟', 'Worth the trip')], ['home', t('在家下单', 'Order from home')], ['virtual', t('不用等快递', 'Nothing to ship')], ['skip', t('这次别买', 'Skip it')]] as [Verdict, string][]).filter(([v]) => total(v) > 0);

  const platforms: [string, string][] = [['ps5', 'PS5'], ['switch', 'Switch'], ['xbox', 'Xbox'], ['pc', t('电脑 PC', 'PC')]];
  const platName = (i: Item) => platforms.find(([id]) => id === i.plat)?.[1];

  const card = (i: Item) => <li key={i.id}><a className="bd-item" href={i.url} {...out}>
    <img src={`/photos/boxing-day/${i.id}.webp`} alt="" width="150" height="150" loading="lazy" />
    <span className="bd-item-text">
      <span className="bd-store">{i.store}{i.plat && ` · ${i.store === platName(i) ? '' : platName(i) + ' '}${i.v === 'virtual' ? t('下载版', 'download') : t('实体版', 'boxed')}`}</span>
      <strong>{zh ? i.zh : i.en}</strong>
      <span className="bd-price">{money(i.price)}<small>{i.wasKind === 'typical'
        ? (i.v === 'skip' ? t(`${i.wasStore} 平时 ${money(i.was)}`, `usually ${money(i.was)} at ${i.wasStore}`) : <>{t(`${i.wasStore} 平时 `, `${i.wasStore} usually `)}<s>{money(i.was)}</s></>)
        : i.wasKind === 'eshop' ? t(`${i.wasStore} 卖 ${money(i.was)}`, `${money(i.was)} on ${i.wasStore}`)
        : <>{t('标价 ', 'listed ')}<s>{money(i.was)}</s></>}</small></span>
      <span className="bd-why">{zh ? i.whyZh : i.whyEn}</span>
    </span>
  </a></li>;
  const head = (v: Verdict, icon: React.ReactNode, title: string, sub: string) => <div className="bd-head"><span className={'bd-mark bd-mark-' + v} aria-hidden="true">{icon}</span><div><h3 id={'bd-' + v}>{title}</h3><p>{sub}</p></div></div>;

  return <section className="bd-page" data-testid="boxing-day" aria-labelledby="bd-title">
    <header className="bd-hero">
      <h2 id="bd-title">{t('Boxing Day，哪些值得出门？', 'Boxing Day: what’s worth leaving home for?')}</h2>
      <p>{t('大部分不用出门。便宜的小件去店里买，省下运费；贵的在家下单；还有几样现在买并不划算。', 'Most of it isn’t. Buy small, cheap things in store to save the shipping, order the expensive ones from home, and skip a few that aren’t good value now.')}</p>
      <nav className="bd-jumps" aria-label={t('按结论看', 'By verdict')}>{jumps.map(([v, label]) => <a key={v} className={'bd-jump bd-jump-' + v} href={'#bd-' + v} onClick={e => { e.preventDefault(); setCat('all'); requestAnimationFrame(() => document.getElementById('bd-' + v)?.scrollIntoView({ block: 'start' })); }}><b>{total(v)}</b>{label}</a>)}</nav>
      <p className="bd-checked">{t(`${DATA.checkedZh}查的价，随时会变，也可能卖完。“平时”是写明的那家大店近 3 个月的中间价，来自 PriceSpy 的历史记录；几家大店不一样时，取较低的。`, `Prices checked on ${DATA.checkedEn}. They can change or sell out. “Usually” is the named chain’s median price over about 3 months, from PriceSpy’s price history; where chains differ, we use a lower one.`)}</p>
    </header>

    {starts.length > 0 && <div className="bd-block">
      <h3>{t('这几家什么时候开始', 'When these stores start')}</h3>
      <ol className="bd-starts">{starts.map(s => { const on = Date.parse(s.at) <= now; return <li key={s.store}><a href={s.url} {...out}>
        <time dateTime={s.at}>{on ? t('已开始', 'On now') : zh ? `${nzPart(s.at, { month: 'numeric' }, 'en-US')}/${nzPart(s.at, { day: 'numeric' }, 'en-US')}` : nzPart(s.at, { day: 'numeric', month: 'short' })}{!on && !s.day && <small>{nzPart(s.at, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}</small>}</time>
        <strong>{s.store}</strong><span>{zh ? s.zh : s.en}</span></a></li>; })}</ol>
    </div>}

    <div className="bd-cats" role="group" aria-label={t('按品类看', 'By category')}>{[['all', '全部', 'All'], ...DATA.cats.filter(([id]) => live.some(i => i.cat === id) || (id === 'digital' && plans.length > 0))].map(([id, z, e]) =>
      <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}>{zh ? z : e}</button>)}</div>

    {cat === 'games' ? <section aria-labelledby="bd-games">
      <div className="bd-head"><span className="bd-mark bd-mark-virtual" aria-hidden="true"><Gamepad2 /></span><div><h3 id="bd-games">{t('游戏，按你的主机找', 'Games, by console')}</h3><p>{t('实体版要主机有光驱或卡槽，PS5 数字版用不了光盘。下载版买了直接下载。', 'Boxed games need a disc drive or card slot, so discs won’t work on a PS5 Digital Edition. Downloads are ready once you buy.')}</p></div></div>
      {platforms.map(([id, name]) => { const list = shown.filter(i => i.plat === id); return list.length > 0 && <React.Fragment key={id}><h4>{name}</h4><ul className="bd-grid bd-grid-games">{list.map(card)}</ul></React.Fragment>; })}
    </section> : <>
    {of('go').length > 0 && <section aria-labelledby="bd-go">
      {head('go', <Footprints />, t('值得跑一趟', 'Worth the trip'), t('有的东西便宜、运费不便宜，有的只有门店有这个价或有货。到店前先在商品页看有没有货。', 'Cheap items where the shipping isn’t, and deals you only get in store. Check stock on the product page before you go.'))}
      <ul className="bd-grid">{of('go').map(card)}</ul>
    </section>}
    {of('home').length > 0 && <section aria-labelledby="bd-home">
      {head('home', <House />, t('在家下单', 'Order from home'), t('网上就有这个价，不用早起排队。', 'You can get this price online, so there’s no need to queue.'))}
      <ul className="bd-grid">{of('home').map(card)}</ul>
    </section>}
    {(showPlans || of('virtual').length > 0) && <section aria-labelledby="bd-virtual">
      {head('virtual', <Smartphone />, t('不用等快递', 'Nothing to ship'), t('手机套餐和游戏，网上买就行。', 'Mobile plans and games you buy online.'))}
      {showPlans && <><h4>{t('手机套餐，用一年要多少钱', 'Mobile plans: what a year costs')}</h4>
        <ul className="bd-plans">{plans.map(p => <li key={p.name}><a href={p.url} {...out}><strong>{p.name}</strong><span className="bd-price">{money(p.year)}<small>{t('一年', 'a year')}</small></span><span>{zh ? p.zh : p.en}</span><span>{zh ? `${p.payZh}，${p.untilZh}` : `${p.payEn}. ${p.untilEn}`}</span></a></li>)}</ul></>}
      {of('virtual').length > 0 && <><h4>{t('游戏', 'Games')}</h4><ul className="bd-grid bd-grid-games">{of('virtual').map(card)}</ul></>}
    </section>}
    {of('skip').length > 0 && <section aria-labelledby="bd-skip">
      {head('skip', <Ban />, t('这次别买', 'Skip it this time'), t('跟平时比没降，有的还更贵。', 'No cheaper than usual, and some cost more.'))}
      <ul className="bd-grid bd-grid-skip">{of('skip').map(card)}</ul>
    </section>}
    </>}
    {shown.length === 0 && !showPlans && <p className="bd-note">{t('这一类暂时没有。', 'Nothing in this category right now.')}</p>}

    <div className="bd-two">
      {today <= '2026-12-26' && <div className="bd-block"><h3>{t('26 号几点开门', 'Opening times on the 26th')}</h3>
        <ul className="bd-hours">{DATA.hours.map(h => <li key={h.en}><a href={h.url} {...out}><time>{h.open}</time><strong>{zh ? h.zh : h.en}</strong><span>{zh ? h.tZh : h.tEn}</span></a></li>)}</ul>
        <p className="bd-note">{t('The Base 官网没写 26 号的时间，去之前先看具体店铺。', 'The Base hasn’t listed its hours for the 26th, so check the store you want.')}</p></div>}
      <div className="bd-block"><h3>{t('拿着手机去还价', 'Ask them to match it')}</h3>
        <ul className="bd-match">{DATA.match.map(m => <li key={m.store}><a href={m.url} {...out}><strong>{m.store}<ArrowUpRight aria-hidden="true" /></strong><span>{zh ? m.zh : m.en}</span><small>{zh ? m.nZh : m.nEn}</small></a></li>)}</ul>
        <p className="bd-note">{t('付款前打开便宜那家的商品页给店员看，能不能谈成由店里决定。', 'Show staff the cheaper product page before you pay; the store decides.')}</p></div>
    </div>

    <p className="bd-foot">{t('「标价」是店家自己写的原价，我们没有核过。', '“Listed” is the store’s own original price, which we haven’t verified.')}{isFestivePeriod(now) && <> <a href={href('living', 'festive')}>{t('看圣诞好价', 'See Festive deals')}</a></>}</p>
  </section>;
}

export function BoxingDayBanner({ t, now = Date.now() }: { t: T; now?: number }) {
  if (!isBoxingDay(now)) return null;
  return <div className="sb-container bf-banner-wrap"><a className="bf-banner" href={href('living', 'boxing-day')} data-testid="bd-home-banner"><span className="bf-banner-icon"><ShoppingBag aria-hidden="true" /></span><span className="bf-banner-copy"><strong>{t('Boxing Day，哪些值得出门？', 'Boxing Day: what’s worth leaving home for?')}</strong><span>{t('哪些去店里买，哪些在家下单，哪些别买', 'What to buy in store, what to order, what to skip')}</span></span><ArrowUpRight aria-hidden="true" /></a></div>;
}
