import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BadgePercent, Calendar, ShieldCheck } from 'lucide-react';
import DATA from './data/blackfriday.json';
import FESTIVE_DATA from './data/festive.json';
import { CATEGORIES, Deal, FESTIVE_CATEGORIES, GIFT_BANDS, giftBand, realDiscount, selectDeals, verdict, Verdict } from './blackfriday-model';
import KIT from './data/gta6-kit.json';
import TODAY_DATA from './data/blackfriday-today.json';
import FESTIVE_TODAY_DATA from './data/festive-today.json';
import { KitSlot, KitSlotConfig, kitSummary, resolveKit } from './gta6-kit-model';
import { FESTIVE_END, FESTIVE_START, isAfterFestive, isEnded, showDealsTab, showFestive } from './festive-window.mjs';

type T = (zh: string, en: string) => string;
const DEALS = DATA as Deal[];
const KIT_SLOTS = resolveKit(KIT.slots as KitSlotConfig[], DEALS);
const STORES = [...new Set(DEALS.map(d => d.store))].sort();
const ACTIVE_CATEGORIES = CATEGORIES.filter(([zh]) => DEALS.some(d => d.category === zh));
export const BF_BATCH_SIZE = 12;
const money = (price: number) => new Intl.NumberFormat('en-NZ', { style: 'currency', currency: 'NZD' }).format(price);
const LABELS: Record<Verdict, string> = { '真优惠': 'Good deal', '一般': 'Standard offer', '先别急': 'Wait and compare', '待核实': 'History unverified' };
const CLASSES: Record<Verdict, string> = { '真优惠': 'good', '一般': 'ordinary', '先别急': 'poor', '待核实': 'unverified' };
export const UNVERIFIED_LABELS = [
  {
    zh: '新面孔',
    en: 'New face',
    noteZh: '比价网站还没见过它，划不划算你说了算',
    noteEn: "Price trackers haven't met this one yet, so you be the judge.",
  },
  {
    zh: '价格神秘',
    en: 'Price mystery',
    noteZh: '店家说打折了，我们没有证据，也没法反驳',
    noteEn: "The store says it's a deal. We can't prove it, or disprove it.",
  },
] as const;
function VerdictPill({ value, t, variant }: { value: Verdict; t: T; variant?: 0 | 1 }) {
  if (value === '待核实') {
    const label = UNVERIFIED_LABELS[variant ?? 0];
    return <span className="bf-verdict bf-verdict-unverified" title={t(label.noteZh, label.noteEn)}>{t(label.zh, label.en)}</span>;
  }
  return <span className={'bf-verdict bf-verdict-' + CLASSES[value]}>{t(value, LABELS[value])}</span>;
}
const SINGLE_ITEM_NOTE_EN = 'Single-item price. The buy-two save-15% promotion is not included.';
function Gta6Kit({ t, slots = KIT_SLOTS }: { t: T; slots?: KitSlot[] }) {
  const english = t('中', 'en') === 'en';
  const summary = kitSummary(slots);
  const checked = summary.firstChecked === summary.lastChecked ? summary.lastChecked : `${summary.firstChecked} – ${summary.lastChecked}`;
  return <section className="bf-kit" aria-labelledby="bf-kit-title" data-testid="bf-gta6-kit">
    <div className="bf-kit-head">
      <div>
        <p className="bf-kicker">{t('玩之前，先把装备备齐', 'Get set before you play')}</p>
        {english
          ? <h3 id="bf-kit-title" lang="en-NZ">GTA6 Gear List</h3>
          : <><h3 id="bf-kit-title" lang="zh-CN">GTA6 装备清单</h3><p className="bf-kit-en" lang="en-NZ">GTA6 Gear List</p></>}
      </div>
      <div className="bf-kit-total" data-testid="bf-kit-total">
        <span>{t(`${summary.slotCount} 项推荐款合计`, `${summary.slotCount} recommended picks`)}</span>
        <strong>{money(summary.total)}<small>NZD</small></strong>
        <span>{t(`其中 ${summary.goodCount} 项为真优惠`, `${summary.goodCount} rated Good deal`)}</span>
      </div>
    </div>
    <p className="bf-kit-lede">{t('手柄、电视、固态硬盘之外，再补上网络、零食、充电座和氛围灯。每一项都用同一套评级，价格取自新西兰商家页面。', 'Beyond the controller, TV and SSD: network, snacks, a charging dock and backlighting. Every pick is rated the same way, with prices from NZ retailer pages.')}</p>
    <div className="bf-kit-grid">{slots.map(slot => {
      const { pick, alternatives } = slot, discount = realDiscount(pick);
      return <article className={'bf-kit-card' + (alternatives.length ? ' bf-kit-card-wide' : '')} key={slot.id} data-kit-slot={slot.id}>
        <div className="bf-kit-main">
        <div className="bf-card-top"><span>{t(slot.zh, slot.en)}</span><VerdictPill value={verdict(pick)} t={t} /></div>
        <h4 lang={english ? 'en-NZ' : 'zh-CN'}>{english ? pick.name : pick.nameZh}</h4>
        <p className="bf-kit-store">{pick.store}</p>
        <div className="bf-kit-price"><strong>{money(pick.salePrice)}</strong><small>NZD</small></div>
        {pick.typicalPrice != null && <p className="bf-kit-compare">{t(`平时价 ${money(pick.typicalPrice)}`, `Typical ${money(pick.typicalPrice)}`)}{discount != null && <> · {t(`真实折扣 ${discount}%`, `Real discount ${discount}%`)}</>}</p>}
        <p className="bf-kit-note">{t(slot.noteZh, slot.noteEn)}</p>
        {pick.offerNote && <p className="bf-kit-offer">{t(pick.offerNote, pick.offerNoteEn ?? SINGLE_ITEM_NOTE_EN)}</p>}
        <div className="bf-kit-links"><a href={pick.productUrl} target="_blank" rel="noopener noreferrer">{t('去商家', 'Visit store')}<ArrowUpRight aria-hidden="true" /></a>{pick.priceSpyUrl && <a href={pick.priceSpyUrl} target="_blank" rel="noopener noreferrer">{t('价格走势', 'Price history')}<ArrowUpRight aria-hidden="true" /></a>}</div>
        </div>
        {alternatives.length > 0 && <div className="bf-kit-alts">
          <p>{t(`另外 ${alternatives.length} 款可选`, `${alternatives.length} more to consider`)}</p>
          <ul>{alternatives.map(alt => <li key={alt.id}>
            <a href={alt.productUrl} target="_blank" rel="noopener noreferrer">{english ? alt.name : alt.nameZh}</a>
            <span>{alt.store} · {money(alt.salePrice)}</span>
            <VerdictPill value={verdict(alt)} t={t} />
          </li>)}</ul>
        </div>}
      </article>;
    })}</div>
    <p className="bf-kit-foot">{t(`价格核对：${checked} · NZD。合计为每项推荐款现价相加${summary.hasPromoCode ? '，其中有需要优惠码的价格，见卡片说明' : ''}。价格以商家页面为准，可能随时变动。`, `Prices checked: ${checked} · NZD. The total adds up the current price of each recommended pick${summary.hasPromoCode ? '; some prices need a promo code, see the card notes' : ''}. Prices follow the retailer page and may change at any time.`)}</p>
  </section>;
}function festiveOpts(now?: number, forceMode?: 'festive' | 'blackfriday') {
  return {
    now,
    force: forceMode,
    search: typeof location !== 'undefined' ? location.search : '',
    hostname: typeof location !== 'undefined' ? location.hostname : '',
  };
}
export function BlackFridayBanner({ t, now, forceMode }: { t: T; now?: number; forceMode?: 'festive' | 'blackfriday' }) {
  const opts = festiveOpts(now, forceMode);
  if (!showDealsTab(opts)) return null; // after 26 Dec the banner disappears; it must not revert to Black Friday
  const festive = showFestive(opts);
  if (!festive) return null; // Black Friday has ended: hide the homepage row; the festive banner still appears from 2 Dec
  const english = t('中', 'en') === 'en';
  return <div className="sb-container bf-banner-wrap"><a className="bf-banner" href={festive ? '/living/festive/' : '/living/blackfriday/'} data-testid="bf-home-banner"><span className="bf-banner-icon"><BadgePercent aria-hidden="true" /></span><span className="bf-banner-copy">{festive
    ? (english
      ? <><strong lang="en-NZ">Festive deals · See what you're really saving</strong><span lang="en-NZ">Compare retailer prices with 90-day typical prices</span></>
      : <><strong lang="zh-CN">圣诞好价 · 真假优惠一眼看清</strong><span lang="en-NZ">Festive deals · See what you're really saving</span></>)
    : (english
      ? <><strong lang="en-NZ">Black Friday · See what you're really saving</strong><span lang="en-NZ">Compare retailer prices with 90-day typical prices</span></>
      : <><strong lang="zh-CN">黑五专区 · 真假优惠一眼看清</strong><span lang="en-NZ">Black Friday · See what you're really saving</span></>)
  }</span><span className="bf-banner-date">{festive ? '2–26 DEC 2026' : '27 NOV 2026'}</span><ArrowUpRight aria-label={festive ? t('查看圣诞好价', 'Explore Festive deals') : t('查看黑五专区', 'Explore Black Friday')} /></a></div>;
}
type TodayItem = { zh: string; en: string; price: number; noteZh?: string; noteEn?: string; ends?: string | null };
type TodayPick = { store: string; url: string; endsZh: string; endsEn: string; ends?: string | null; items: TodayItem[] };
type ChainStore = { store: string; url: string; zh: string; en: string; ends?: string | null };
type ChainGroup = { zh: string; en: string; stores: ChainStore[] };
type TodayData = { checkedAt: string; picks: TodayPick[]; chains: ChainGroup[]; status?: string; noteZh?: string; noteEn?: string };
function TodayDeals({ t, festive, now = Date.now() }: { t: T; festive: boolean; now?: number }) {
  const english = t('中', 'en') === 'en';
  const today = (festive ? FESTIVE_TODAY_DATA : TODAY_DATA) as TodayData;
  const picks = (today.picks || []).map(p => ({ ...p, items: (p.items || []).filter(i => !isEnded(i.ends ?? p.ends, now)) })).filter(p => !isEnded(p.ends, now) && p.items.length);
  const chains = (today.chains || []).map(g => ({ ...g, stores: (g.stores || []).filter(s => !isEnded(s.ends, now)) })).filter(g => g.stores.length);
  const empty = festive && (today.status === 'preparing' || (!picks.length && !chains.length));
  return <section className="bf-today" aria-labelledby="bf-today-title" data-testid="bf-today">
    <div className="bf-kit-head"><div>
      <p className="bf-kicker">{festive ? t('圣诞与节礼日', 'Christmas and Boxing Day') : t('11月27日 黑五当天', 'Black Friday, 27 November')}</p>
      {english ? <h3 id="bf-today-title" lang="en-NZ">New today</h3>
        : <><h3 id="bf-today-title" lang="zh-CN">{festive ? '今日圣诞好价' : '今天新上的黑五'}</h3><p className="bf-kit-en" lang="en-NZ">New today</p></>}
    </div></div>
    {empty
      ? <p className="bf-today-note">{t(today.noteZh || '内容整理中', today.noteEn || 'Content being prepared')}</p>
      : <>
    <p className="bf-today-note">{t(`${today.checkedAt} 在各家官网核对。「标省」「标价」是商家自己写的，没有用价格历史核过，以店内为准。`, `Checked on each retailer’s website on ${today.checkedAt}. “Save” and “ticket” figures are the retailer’s own and have not been checked against price history.`)}</p>
    <div className="bf-today-grid">{picks.map(p => <article className="bf-today-card" key={`${p.store}|${p.url}`}>
      <div className="bf-card-top"><span>{p.store}</span><span className="bf-today-ends">{t(p.endsZh, p.endsEn)}</span></div>
      <ul>{p.items.map(i => <li key={i.en}>
        <span className="bf-today-name">{t(i.zh, i.en)}{(english ? i.noteEn : i.noteZh) && <small>{t(i.noteZh ?? '', i.noteEn ?? '')}</small>}</span>
        <strong>{money(i.price)}</strong>
      </li>)}</ul>
      <div className="bf-card-actions"><a href={p.url} target="_blank" rel="noopener noreferrer">{t('去官网看', 'Visit store')}<ArrowUpRight aria-hidden="true" /></a></div>
    </article>)}</div>
    {!!chains.length && <><h4 className="bf-today-sub">{t('各大连锁店折扣', 'Storewide sales at the big chains')}</h4>
    <div className="bf-today-chains">{chains.map(g => <div className="bf-today-chain" key={g.en}>
      <p className="bf-kicker">{t(g.zh, g.en)}</p>
      <ul>{g.stores.map(s => <li key={s.store}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.store}</a><span>{t(s.zh, s.en)}</span></li>)}</ul>
    </div>)}</div></>}
    </>}
  </section>;
}
function PriceCheckPanel({ t }: { t: T }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const english = t('中', 'en') === 'en';
  return <section className="bf-price-check" aria-labelledby="bf-price-check-title">
    <div>
      {english
        ? <h3 id="bf-price-check-title" lang="en-NZ">Check any product’s price history</h3>
        : <><h3 id="bf-price-check-title" lang="zh-CN">想比价其他商品？</h3><p className="bf-price-check-en" lang="en-NZ">Check any product's price history</p></>
      }
    </div>
    <form role="search" aria-label={t('比价搜索', 'Price check')} action="https://pricespy.co.nz/search" method="get" target="_blank" rel="noopener noreferrer" onSubmit={event => {
      const input = inputRef.current;
      if (input) input.value = input.value.trim();
      if (!input?.value) { event.preventDefault(); input?.focus(); }
    }}>
      <div className="bf-price-check-controls">
        <input ref={inputRef} type="text" name="query" required aria-label={t('输入商品名', 'Product name')} aria-describedby="bf-price-check-help" placeholder={t('输入商品名，如 iPhone 17、Dyson V15', 'Enter a product, e.g. iPhone 17, Dyson V15')} enterKeyHint="search" />
        <button type="submit" className="bf-price-check-submit">{t('去比价', 'Compare')}<ArrowUpRight aria-hidden="true" /></button>
      </div>
      <p id="bf-price-check-help" className="bf-price-check-help" lang={english ? 'en-NZ' : 'zh-CN'}>{t('跳转到 PriceSpy NZ，查看各家店价格与历史走势', 'Opens PriceSpy NZ to compare store prices and price history')}</p>
      <div className="bf-price-check-chips" role="group" aria-label={t('快捷比价', 'Quick price checks')}>
        {['AirPods', 'PlayStation 5', 'Dyson', 'Air Fryer'].map(query => <button type="button" key={query} onClick={event => {
          if (inputRef.current) { inputRef.current.value = query; event.currentTarget.form?.requestSubmit(); }
        }}>{query}</button>)}
      </div>
    </form>
  </section>;
}
export function BlackFriday({ t, query = '', pageSize, tab, now, forceMode }: { t: T; query?: string; pageSize?: number; tab?: string; now?: number; forceMode?: 'festive' | 'blackfriday' }) {
  const opts = festiveOpts(now, forceMode);
  const festive = showFestive(opts);
  const ended = isAfterFestive(opts.now ?? Date.now()) && !festive;
  const comingSoon = tab === 'festive' && !festive && !ended;
  const english = t('中', 'en') === 'en';
  const deals = ((festive ? FESTIVE_DATA : DATA) as Deal[]).filter(d => !isEnded(d.saleEnds, opts.now ?? Date.now()));
  const stores = [...new Set(deals.map(d => d.store))].sort();
  const activeCategories = (festive ? FESTIVE_CATEGORIES : CATEGORIES).filter(([zh]) => deals.some(d => d.category === zh));
  const giftDeals = festive ? deals.filter(d => d.gift && giftBand(d.salePrice)) : [];
  const giftBands = GIFT_BANDS.filter(([id]) => giftDeals.some(d => giftBand(d.salePrice) === id));
  let kitSlots: KitSlot[] | null = null;
  if (!festive) kitSlots = KIT_SLOTS;
  else {
    try { kitSlots = resolveKit(KIT.slots as KitSlotConfig[], deals); }
    catch { kitSlots = null; }
  }
  const batchSize = pageSize ?? (typeof window === 'undefined' ? Infinity : BF_BATCH_SIZE);
  const [category, setCategory] = useState('all');
  const [band, setBand] = useState('all');
  const [store, setStore] = useState('all');
  const [sort, setSort] = useState('discount');
  const [searchQuery, setSearchQuery] = useState(query);
  const [visibleCount, setVisibleCount] = useState(batchSize);
  useEffect(() => { setSearchQuery(query); }, [query]);
  useEffect(() => { setVisibleCount(batchSize); }, [category, band, store, sort, searchQuery, batchSize]);
  const giftMode = category === 'gift' && giftDeals.length > 0;
  const pool = giftMode ? giftDeals.filter(d => band === 'all' || giftBand(d.salePrice) === band) : deals;
  const shown = selectDeals(pool, giftMode ? 'all' : category, store, sort, searchQuery);
  const visible = Number.isFinite(visibleCount) ? shown.slice(0, visibleCount) : shown;
  const remaining = Math.max(0, shown.length - visible.length);
  const dates = [...new Set(deals.map(d => d.checkedAt.slice(0, 10)))].sort();
  function reset() { setCategory('all'); setBand('all'); setStore('all'); setSort('discount'); setSearchQuery(''); setVisibleCount(batchSize); }
  const hasFilter = category !== 'all' || store !== 'all' || !!searchQuery.trim();
  if (comingSoon) return <section className="bf-page" aria-labelledby="bf-title"><div className="bf-intro"><div className="bf-heading-row"><div><p className="bf-kicker">{t('买得明白，才是优惠', 'A clearer look at the price')}</p>{english ? <h2 id="bf-title" lang="en-NZ">Festive deals</h2> : <><h2 id="bf-title" lang="zh-CN">圣诞好价</h2><p className="bf-title-en" lang="en-NZ">Festive deals</p></>}</div></div><p>{t('圣诞好价从 12 月 2 日起上线，办到 12 月 26 日。', 'Festive deals start on 2 December and run until 26 December.')}</p></div></section>;
  if (ended) return <section className="bf-page" aria-labelledby="bf-title"><div className="bf-intro"><div className="bf-heading-row"><div>{english ? <h2 id="bf-title" lang="en-NZ">Festive deals</h2> : <><h2 id="bf-title" lang="zh-CN">圣诞好价</h2><p className="bf-title-en" lang="en-NZ">Festive deals</p></>}</div></div><p>{t('本期圣诞与节礼日优惠已经结束。', 'This season’s Christmas and Boxing Day deals have ended.')}</p></div></section>;
  return <section className="bf-page" aria-labelledby="bf-title">
    <div className="bf-intro">
      <div className="bf-heading-row"><div><p className="bf-kicker">{t('买得明白，才是优惠', 'A clearer look at the price')}</p>{english ? <h2 id="bf-title" lang="en-NZ">{festive ? 'Festive deals' : 'Black Friday'}</h2> : <><h2 id="bf-title" lang="zh-CN">{festive ? '圣诞好价' : '黑五专区'}</h2><p className="bf-title-en" lang="en-NZ">{festive ? 'Festive deals' : 'Black Friday'}</p></>}</div><span className="bf-date"><Calendar aria-hidden="true" /><span>{festive ? t('圣诞与节礼日', 'Christmas and Boxing Day') : t('新西兰黑五', 'NZ Black Friday')}<strong>{festive ? t('12月2日–12月26日', '2–26 December') : t('11月27日 · 周五', 'Fri 27 November')}<small>2026</small></strong></span></span></div>
      <p>{t('把商家现价与近三个月的平时价放在一起看，少一点冲动，多一点依据。', 'Compare retailer prices with the typical price over the last three months, for a more informed shop.')}</p>
      <p className="bf-checked"><ShieldCheck aria-hidden="true" />{t('价格核对', 'Prices checked')}：{dates.length ? (dates.length > 1 ? `${dates[0]} – ${dates[dates.length - 1]}` : dates[0]) : '—'} · NZD</p>
      <p className="bf-research-note">{festive ? t('本页为圣诞与节礼日优惠观察。只收录已在商家页面核对过的现价；历史不足的条目不计算折扣，也不作优惠判断。', 'This page watches Christmas and Boxing Day offers. Only prices checked on retailer pages are listed. Incomplete history means no calculated discount or deal verdict.') : t('本页为黑五前价格观察。未标明黑五活动的商品显示当前价；历史不足的条目不计算折扣，也不作优惠判断。', 'This is a pre-Black Friday price watch. Listings without an explicit Black Friday promotion show current prices. Incomplete history means no calculated discount or deal verdict.')}</p>
      <details className="bf-method"><summary>{t('怎样判断真假优惠？', 'How are offers assessed?')}</summary><ul>
        <li><VerdictPill value="真优惠" t={t} />{t('现价低于平时价，且不高于近三个月最低价加$1。', 'Below typical price and within $1 of, or below, the three-month low.')}</li>
        <li><VerdictPill value="一般" t={t} />{t('比平时价低，但未达近三个月最低价；低于约10%或常规促销同样适用。', 'Below typical price but above the three-month low, including savings under about 10% or regular promotions.')}</li>
        <li><VerdictPill value="先别急" t={t} />{t('现价不低于平时价，或有证据显示先涨后降且现价距平时价不足$1；仅为价格比较标签。', 'At or above typical, or a documented pre-sale rise ending within $1 of typical. This label is a price comparison.')}</li>
        <li><VerdictPill value="待核实" variant={0} t={t} />{t('比价网站还没见过它，划不划算你说了算。商家划线价、RRP不当作平时价。', "Price trackers haven't met this one yet, so you be the judge. Retailer “was” prices and RRP are not treated as typical prices.")}</li>
        <li><VerdictPill value="待核实" variant={1} t={t} />{t('店家说打折了，我们没有证据，也没法反驳。缺少近三个月完整历史，不计算折扣。', "The store says it's a deal. We can't prove it, or disprove it. Insufficient three-month history means no calculated discount.")}</li>
      </ul></details>
      <p className="bf-research-note">{t('平时价为 PriceSpy 同款商品近90天日价的中位数，按卡片标明的市场最低价或所列商家历史计算。市场数据不代表该商家的日常售价；3月最低采用同一范围与窗口，不含运费及二手商品。', 'Typical price is the ~90-day median of PriceSpy’s daily prices for the exact variant, using either the market-low series or the listed store’s history as marked on each card. Market data is not the store’s usual price. The three-month low uses the same scope and window, excluding delivery and used items.')}</p>
      <p className="bf-disclaimer">{t('价格以商家页面为准，可能随时变动', 'Prices are subject to the retailer’s page and may change at any time.')}</p>
    </div>
    <TodayDeals t={t} festive={festive} now={opts.now} />
    {!festive && <PriceCheckPanel t={t} />}
    {kitSlots && kitSlots.length ? <Gta6Kit t={t} slots={kitSlots} /> : null}
    <div className="bf-filters" aria-label={t('筛选优惠', 'Filter listings')}>
      <div className="bf-categories" role="group" aria-label={t('商品分类', 'Category')}><button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>{t('全部', 'All')}</button>{activeCategories.map(([zh, en]) => <button type="button" key={zh} aria-pressed={category === zh} onClick={() => setCategory(zh)}>{t(zh, en)}</button>)}{giftDeals.length > 0 && <button type="button" aria-pressed={category === 'gift'} onClick={() => { setCategory('gift'); setBand('all'); }} data-testid="bf-gift-tab">{t('圣诞礼物', 'Christmas gifts')}</button>}</div>
      {giftDeals.length > 0 && <div className="bf-categories bf-gift-bands" role="group" aria-label={t('礼物价位', 'Gift budget')} data-testid="bf-gift-bands"><span className="bf-gift-label">{t('按价位', 'By budget')}</span><button type="button" aria-pressed={giftMode && band === 'all'} onClick={() => { setCategory('gift'); setBand('all'); }} data-band="all">{t('全部价位', 'Any budget')}</button>{giftBands.map(([id, zh, en]) => <button type="button" key={id} aria-pressed={giftMode && band === id} onClick={() => { setCategory('gift'); setBand(id); }} data-band={id}>{t(zh, en)}</button>)}</div>}
      <div className="bf-selects"><label>{t('商家', 'Store')}<select aria-label={t('选择商家', 'Choose store')} value={store} onChange={e => setStore(e.target.value)}><option value="all">{t('全部商家', 'All stores')}</option>{stores.map(s => <option key={s}>{s}</option>)}</select></label><label>{t('排序', 'Sort')}<select aria-label={t('排序方式', 'Sort by')} value={sort} onChange={e => setSort(e.target.value)}><option value="discount">{t('折扣最大', 'Biggest discount')}</option><option value="newest">{t('最新加入', 'Newest added')}</option><option value="price">{t('价格从低到高', 'Price: low to high')}</option></select></label></div>
    </div>
    <div className="bf-results"><p role="status" aria-live="polite">{t(`${shown.length} 件商品 / 共 ${deals.length} 件`, `${shown.length} of ${deals.length} listings`)}{remaining > 0 ? t(`（当前显示前 ${visible.length} 件）`, ` (showing ${visible.length})`) : ''}</p>{searchQuery.trim() && <span className="bf-query-pill" data-testid="bf-query-pill">{t(`关键词：${searchQuery.trim()}`, `Search: ${searchQuery.trim()}`)}</span>}{sort === 'discount' && <span>{t('未核实折扣排在最后', 'Unverified discounts appear last')}</span>}{hasFilter && <button type="button" onClick={reset}>{t('清除筛选', 'Clear filters')}</button>}</div>
    {shown.length ? (() => {
      let unverifiedIdx = 0;
      return <><div className="bf-grid">{visible.map(d => {
        const result = verdict(d), discount = realDiscount(d);
        const humorVariant = result === '待核实' ? (unverifiedIdx++ % 2 as 0 | 1) : undefined;
        const humor = humorVariant != null ? UNVERIFIED_LABELS[humorVariant] : null;
        return <article className="bf-card" key={d.id} data-deal-id={d.id}>
          <div className="bf-card-top"><span>{d.store}</span><VerdictPill value={result} variant={humorVariant} t={t} /></div>
          <div className="bf-product-title">{english
            ? <h3 lang="en-NZ">{d.name}</h3>
            : <><h3 lang="zh-CN">{d.nameZh}</h3><p lang="en-NZ">{d.name}</p></>
          }</div>
          <div className="bf-price"><span>{festive ? t('当前价', 'Current price') : (d.blackFridayConfirmed ? t('黑五价', 'Black Friday price') : t('当前价 · 黑五价待确认', 'Current price · BF offer unconfirmed'))}</span><strong>{money(d.salePrice)}</strong><small>NZD</small></div>
          <dl className="bf-comparison"><div><dt>{t('平时价', 'Typical price')}<small>{d.historyScope === 'retailer' ? t('近90天商家日价中位数', '90-day store median') : t('近90天市场日价中位数', '90-day market median')}</small></dt><dd>{d.historyVerified && d.typicalPrice != null ? money(d.typicalPrice) : t('暂无记录', 'Not tracked')}</dd></div><div><dt>{t('3月最低', '3-month low')}</dt><dd>{d.historyVerified && d.lowestPrice90d != null ? money(d.lowestPrice90d) : t('暂无记录', 'Not tracked')}</dd></div><div><dt>{t('真实折扣', 'Real discount')}</dt><dd>{discount == null ? '—' : `${discount}%`}</dd></div></dl>
          <p className="bf-history-note">{humor ? t(humor.noteZh, humor.noteEn) : discount == null ? t('历史价格不足，暂不判断是否优惠。', 'Insufficient price history to assess this offer.') : d.historyScope === 'retailer' ? t('以同款商家日价中位数计算，不以RRP计算。', 'Compared with this store’s exact-variant median, not RRP.') : t('以同款市场日价中位数计算，不以RRP计算。', 'Compared with the exact variant’s market median, not RRP.')}</p>
          {d.currentPriceRecheck?.status === 'domain-blocked' && <p className="bf-history-note">{t('本轮未能刷新商家价格；保留早前记录，核对日期见下。', 'Retailer refresh unavailable; earlier price retained, see the checked date below.')}</p>}
          {d.currentPriceRecheck?.status === 'pricespy-offer' && <p className="bf-history-note">{t('商家页面暂时无法打开；现价按 PriceSpy 当日同店报价核对。', 'Retailer page unavailable; price confirmed against the same store’s live PriceSpy offer.')}</p>}
          {d.offerNote && <p className="bf-history-note">{t(d.offerNote, d.offerNoteEn ?? SINGLE_ITEM_NOTE_EN)}</p>}
          {d.taxFreeOffer && <div className="bf-taxfree-tip" data-testid="bf-taxfree-tip">
            <div className="bf-taxfree-head">
              <span className="bf-taxfree-badge">{t('超级省钱妙招 · 机场免税', 'Money-saving tip · Airport tax-free')}</span>
              <strong>{money(d.taxFreeOffer.price)}<small>NZD</small></strong>
            </div>
            <p>{t(
              `${d.taxFreeOffer.storeZh}${d.taxFreeOffer.includesSurcharge ? '（已含机场服务费）' : ''}。仅限3个月内乘国际航班离境新西兰的旅客：可在 PB Tech 下单机场自提，或直接在奥克兰机场 The Mall / 免税店购买。`,
              `${d.taxFreeOffer.storeEn}${d.taxFreeOffer.includesSurcharge ? ' (incl. airport surcharge)' : ''}. Only for travellers flying out of NZ within 3 months: order via PB Tech for airport pickup, or buy directly at The Mall / airport duty-free.`
            )}</p>
            <a href={d.taxFreeOffer.url} target="_blank" rel="noopener noreferrer">{t('查看机场免税价', 'View airport tax-free offer')}<ArrowUpRight aria-hidden="true" /></a>
          </div>}
          <div className="bf-card-meta"><span>{t('核对', 'Checked')} · {d.checkedAt.slice(0, 10)}</span><span>{d.saleEnds ? t('优惠至 ', 'Offer ends ') + d.saleEnds : t('截止日期未注明', 'End date not stated')}</span></div>
          <div className="bf-card-actions"><a href={d.productUrl} target="_blank" rel="noopener noreferrer">{t('去商家', 'Visit store')}<ArrowUpRight aria-hidden="true" /></a>{d.priceSpyUrl ? <a href={d.priceSpyUrl} target="_blank" rel="noopener noreferrer">{t('价格走势', 'Price history')}<ArrowUpRight aria-hidden="true" /></a> : <span>{t('价格走势 · 暂无已核实链接', 'Price history · Link unverified')}</span>}</div>
          {d.priceSpyUrl && <p className="bf-variant-note">{t('PriceSpy 可能合并相关型号、颜色或包装；请先核对具体款式。', 'PriceSpy may combine related models, colours or packs; check the exact variant first.')}</p>}
        </article>;
      })}</div>
      {remaining > 0 && <div className="bf-pager" data-testid="bf-pager">
        <button type="button" className="bf-pager-more" onClick={() => setVisibleCount(n => n + BF_BATCH_SIZE)}>
          {t(`显示更多（还有 ${remaining} 件）`, `Show more (${remaining} left)`)}
        </button>
        <button type="button" className="bf-pager-all" onClick={() => setVisibleCount(shown.length)}>
          {t(`显示全部 ${shown.length} 件`, `Show all ${shown.length}`)}
        </button>
      </div>}</>;
    })() : <div className="bf-empty"><h3>{t('这个组合暂时没有商品', 'No listings for this combination')}</h3><p>{t('试试其他分类、商家或清除关键词。', 'Try another category, store or clear your search.')}</p><button type="button" onClick={reset}>{t('清除筛选', 'Clear filters')}</button></div>}
  </section>;
}
