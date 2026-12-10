import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Cake, Clock, Dices, Info, MapPin, UtensilsCrossed, X } from 'lucide-react';
import DATA from './data/food-guide.json';
import { DirectoryHeading } from './BilingualTitle';
import { openCardOnClick } from './CardBits';
import { FeedbackLink } from './Feedback';
import { PhotoPlaceholderCaption } from './PhotoPlaceholderCaption';
import { href } from './site-routes.mjs';
import { ALL_RESTAURANTS_ID, DEFAULT_CUISINE, DEFAULT_OCCASION, FOOD_CUISINES, FOOD_OCCASIONS, PERKS_ID, cleanWhere, cuisineCounts, inCuisine, isCuisine, isOccasion, pickRandom, placesFor, reasonFor } from './food-guide.mjs';

type T = (zh: string, en: string) => string;
type FoodPlace = (typeof DATA.places)[number] & { photo?: string; photoPosition?: string };
type Perk = (typeof DATA.perks)[number];


/** Label the restaurant link by what it actually is, so a map or delivery page is never called a website. */
function siteLabel(url: string, t: T) {
  if (/instagram\.com/.test(url)) return t('餐厅 Instagram', 'Restaurant Instagram');
  if (/facebook\.com/.test(url)) return t('餐厅 Facebook', 'Restaurant Facebook');
  if (/ubereats\.com/.test(url)) return t('Uber Eats 菜单', 'Menu on Uber Eats');
  if (/google\.com\/maps/.test(url)) return t('Google 地图', 'Google Maps');
  return t('餐厅官网', 'Restaurant website');
}

function readOccasion() {
  const value = new URLSearchParams(location.search).get('o') || '';
  return isOccasion(value) ? value : DEFAULT_OCCASION;
}

function readCuisine() {
  const value = new URLSearchParams(location.search).get('c') || '';
  return isCuisine(value) ? value : DEFAULT_CUISINE;
}

function Source({ url, t }: { url: string; t: T }) {
  return <a className="hl-food-source" href={url} target="_blank" rel="noopener noreferrer">{t('来源', 'Source')}<ArrowUpRight aria-hidden="true" /></a>;
}

function FoodDetail({ place: p, occasion, t, close }: { place: FoodPlace; occasion: string; t: T; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = old;
      dialog.close();
      opener.current?.focus({ preventScroll: true });
    };
  }, []);
  const why = reasonFor(p, occasion) || p.occasions[0] || null;
  const cuisine = t(p.cuisineZh || '', p.cuisineEn || '');
  const isZh = t('中', 'en') !== 'en';
  const meta = [p.nameZh, cuisine, p.suburb].filter(Boolean).join(' · ');
  const mapHref = p.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' ' + p.address) : '';
  const photoAlt = p.nameZh && isZh ? `${p.nameZh}（${p.name}）` : p.name;
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark ia-place-detail" aria-labelledby="food-detail-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}>
    <div className="sb-modal-heading"><h2 id="food-detail-title" lang="en-NZ">{p.name}</h2><button autoFocus className="sb-action" onClick={close} aria-label={t('关闭', 'Close')}><X /></button></div>
    {p.photo && <figure className="ia-detail-photo"><img src={'./photos/' + p.photo} alt={photoAlt} style={p.photoPosition ? { objectPosition: p.photoPosition } : undefined} /></figure>}
    {meta && <p className="ia-secondary-name">{meta}</p>}
    {why && <p>{t(why.whyZh, why.whyEn)}</p>}
    {p.price && <p className="hl-food-line"><span className="hl-food-label">{t('价格参考', 'Prices')}</span><span lang="en-NZ">{p.price.text}</span><Source url={p.price.url} t={t} /></p>}
    <div className="hl-food-detail-block">
      <h3>{t(`依据（${p.facts.length} 条，都附来源）`, `Why we list it (${p.facts.length} sourced facts)`)}</h3>
      <ul className="hl-food-facts">{p.facts.map((f, i) => <li key={i}><span>{t(f.zh, f.en)}</span><Source url={f.url} t={t} /></li>)}</ul>
    </div>
    {p.hours.length > 0 && <div className="hl-food-detail-block">
      <h3><Clock aria-hidden="true" />{t('营业时间（附来源）', 'Opening hours (with source)')}</h3>
      <ul className="hl-food-hours" lang="en-NZ">{p.hours.map((h, i) => <li key={i}>{h.text}</li>)}</ul>
      <Source url={p.hours[0].url} t={t} />
    </div>}
    {p.address && <p className="sb-icon-line"><MapPin aria-hidden="true" /><a className="hl-food-detail-map" href={mapHref} target="_blank" rel="noopener noreferrer" lang="en-NZ">{p.address}</a></p>}
    {p.website && <p><a className="sb-action" href={p.website} target="_blank" rel="noopener noreferrer">{siteLabel(p.website, t)}<ArrowUpRight aria-hidden="true" /></a></p>}
  </dialog>;
}

function PlaceCard({ place: p, occasion, t, onOpen, placeholderIndex }: { place: FoodPlace; occasion: string; t: T; onOpen: () => void; placeholderIndex?: number }) {
  // "全部餐厅" has no occasion of its own, so the card keeps the place's first occasion reason (same fallback as the detail dialog).
  const why = reasonFor(p, occasion) || (occasion === ALL_RESTAURANTS_ID ? p.occasions[0] || null : null);
  const cuisine = t(p.cuisineZh || '', p.cuisineEn || '');
  const isZh = t('中', 'en') !== 'en';
  const subline = [isZh ? p.nameZh : null, cuisine, !isZh ? p.nameZh : null].filter(Boolean).join(' · ');
  const pill = p.suburb || cuisine;
  const mapHref = p.address ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' ' + p.address) : '';
  const photoAlt = p.nameZh && isZh ? `${p.nameZh}（${p.name}）` : p.name;
  return <article className="hl-spot hl-spot-tap" data-food-id={p.id} onClick={openCardOnClick(onOpen)}>
    <div className="hl-spot-media">
      {p.photo
        ? <img src={'./photos/' + p.photo} alt={photoAlt} style={p.photoPosition ? { objectPosition: p.photoPosition } : undefined} />
        : <div className="hl-spot-fallback" aria-hidden="true"><UtensilsCrossed /><PhotoPlaceholderCaption id={p.id} index={placeholderIndex} t={t} /></div>}
      {pill && <span className="hl-spot-pill" lang={p.suburb ? 'en-NZ' : undefined}>{pill}</span>}
      <button type="button" className="hl-spot-info" aria-label={t('查看来源与详情', 'View source and details')} onClick={onOpen}><Info aria-hidden="true" /></button>
    </div>
    <div className="hl-spot-body">
      <h3 lang="en-NZ">{p.name}</h3>
      <p className="hl-spot-en">{subline}</p>
      {why && <p className="hl-spot-copy">{t(why.whyZh, why.whyEn)}</p>}
      <div className="hl-spot-foot">
        {p.address && <a className="hl-spot-address" href={mapHref} target="_blank" rel="noopener noreferrer" aria-label={t('地图 / 导航', 'Map / Directions')}><MapPin aria-hidden="true" /><span lang="en-NZ">{p.address}</span></a>}
        <button type="button" className="hl-spot-cta hl-sr-only" onClick={onOpen}>{t('查看详情', 'View details')}</button>
      </div>
      <FeedbackLink section={p.name} />
    </div>
  </article>;
}

function PerkCard({ perk: p, t }: { perk: Perk; t: T }) {
  const where = cleanWhere(p.where);
  return <article className="hl-food-card" data-perk={p.name}>
    <h3 lang="en-NZ">{p.name}</h3>
    {where && <p className="hl-food-meta" lang="en-NZ">{where}</p>}
    <p className="hl-food-why">{t(p.perkZh, p.perkEn)}</p>
    <p className="hl-food-conditions"><span className="hl-food-label">{t('条件', 'Conditions')}</span>{t(p.conditionsZh, p.conditionsEn)}</p>
    <a className="sb-action hl-food-site" href={p.url} target="_blank" rel="noopener noreferrer">{t('看官方说明', 'Official details')}<ArrowUpRight aria-hidden="true" /></a>
  </article>;
}

const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 「摇一个」: picks one place at random from the whole guide. */
export function DicePick({ t, onOpen }: { t: T; onOpen?: (place: FoodPlace, occasion: string) => void }) {
  const [picked, setPicked] = useState<FoodPlace | null>(null);
  const [rolling, setRolling] = useState<string | null>(null);
  const [selfOpen, setSelfOpen] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const roll = () => {
    if (rolling) return;
    const final = pickRandom(DATA.places, picked?.id) as FoodPlace | null;
    if (!final) return;
    if (reduceMotion()) { setPicked(final); return; }
    let n = 0;
    setPicked(null);
    setSelfOpen(false);
    timer.current = window.setInterval(() => {
      n += 1;
      if (n >= 8) { clearInterval(timer.current!); timer.current = null; setRolling(null); setPicked(final); return; }
      setRolling((pickRandom(DATA.places, null) as FoodPlace).name);
    }, 70);
  };
  const openPicked = () => {
    if (!picked) return;
    if (onOpen) onOpen(picked, picked.occasions[0].id);
    else setSelfOpen(true);
  };
  return <div className="hl-food-dice">
    <div className="hl-food-dice-row">
      <button type="button" className="hl-food-dice-btn" onClick={roll} aria-busy={!!rolling}><Dices aria-hidden="true" />{picked ? t('再摇一次', 'Roll again') : t('今天没主意？摇一个', 'No idea today? Roll the dice')}</button>
      {picked && <button type="button" className="hl-food-dice-close" onClick={() => { setPicked(null); setSelfOpen(false); }}>{t('收起', 'Close')}</button>}
      {rolling && <span className="hl-food-dice-rolling" lang="en-NZ">{rolling}</span>}
    </div>
    <div aria-live="polite">{picked && <div className="hl-food-dice-result"><p className="hl-food-count">{t(`从全部 ${DATA.places.length} 家里摇到了：`, `Picked from all ${DATA.places.length} places:`)}</p><div className="hl-spot-grid hl-food-dice-grid" data-accent="living" data-classic=""><PlaceCard place={picked} occasion={picked.occasions[0].id} t={t} onOpen={openPicked} /></div></div>}</div>
    {selfOpen && picked && <FoodDetail place={picked} occasion={picked.occasions[0].id} t={t} close={() => setSelfOpen(false)} />}
  </div>;
}

export function FoodGuide({ t }: { t: T }) {
  const [occasion, setOccasion] = useState(readOccasion);
  const [cuisine, setCuisine] = useState(readCuisine);
  const [openState, setOpenState] = useState<{ place: FoodPlace; occasion: string } | null>(null);
  const choose = (id: string) => {
    setOccasion(id);
    const url = new URL(location.href);
    if (id === DEFAULT_OCCASION) url.searchParams.delete('o'); else url.searchParams.set('o', id);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  };
  const chooseCuisine = (id: string) => {
    setCuisine(id);
    const url = new URL(location.href);
    if (id === DEFAULT_CUISINE) url.searchParams.delete('c'); else url.searchParams.set('c', id);
    history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  };
  const ofOccasion: FoodPlace[] = occasion === PERKS_ID ? [] : placesFor(DATA.places, occasion);
  const counts = cuisineCounts(ofOccasion);
  const places: FoodPlace[] = inCuisine(ofOccasion, cuisine);
  const options = [{ id: ALL_RESTAURANTS_ID, zh: '全部餐厅', en: 'All restaurants' }, ...FOOD_OCCASIONS, { id: PERKS_ID, zh: '生日福利', en: 'Birthday perks' }];
  let placeholderIndex = 0;
  return <section className="hl-food" data-testid="food-guide">
    <DirectoryHeading zh={`屯里食堂 · ${DATA.places.length} 家`} en={`Tron Eats · ${DATA.places.length}`} introZh="按场合找地方吃饭。不打分，只列在餐厅官网能查到的事实，每条都附来源。" introEn="Find somewhere to eat by occasion. No scores, just facts from each restaurant's own pages, with sources." t={t} />
    <DicePick t={t} onOpen={(place, occ) => setOpenState({ place, occasion: occ })} />
    <div className="hl-food-filter" role="group" aria-label={t('选择场合', 'Choose an occasion')}>
      {options.map(o => <button key={o.id} type="button" aria-pressed={occasion === o.id} onClick={() => choose(o.id)}>{o.id === PERKS_ID && <Cake aria-hidden="true" />}{t(o.zh, o.en)}</button>)}
    </div>
    {occasion !== PERKS_ID && <div className="hl-filter-rows hl-food-cuisine-rows">
      <div className="hl-filter-chips" role="group" aria-label={t('按菜系筛选', 'Filter by cuisine')}>
        <span className="hl-filter-label">{t('菜系', 'Cuisine')}</span>
        <button type="button" aria-pressed={cuisine === DEFAULT_CUISINE} onClick={() => chooseCuisine(DEFAULT_CUISINE)}>{t('全部', 'All')}<span>{counts[DEFAULT_CUISINE]}</span></button>
        {FOOD_CUISINES.map(c => <button key={c.id} type="button" aria-pressed={cuisine === c.id} onClick={() => chooseCuisine(c.id)}>{t(c.zh, c.en)}<span>{counts[c.id]}</span></button>)}
      </div>
    </div>}
    {occasion === PERKS_ID
      ? <><p className="hl-food-count">{t(`${DATA.perks.length} 个生日福利，大多要先加入会员，以官方说明为准。`, `${DATA.perks.length} birthday perks. Most need a membership first; check the official terms.`)}</p>
        <div className="hl-food-grid">{DATA.perks.map(p => <PerkCard key={p.name} perk={p} t={t} />)}</div></>
      : <><p className="hl-food-count">{t(`${places.length} 家 · 按店名排序`, `${places.length} places · sorted by name`)}</p>
        {occasion === 'trending' && <p className="hl-food-tip">{t('收录标准：2025—2026 年间获本地媒体报道或推荐的餐厅。', 'Selection: restaurants featured or recommended by local media in 2025–2026.')}</p>}
        {occasion === 'kids' && <p className="hl-food-tip">{t('给孩子办生日派对？', 'Planning a kids party?')} <a href={href('kids', 'parties')}>{t('去看派对与场地', 'See party venues')}</a></p>}
        {places.length === 0 && <p className="hl-food-tip">{t('这个场合下暂时没有这类餐厅，换个场合或菜系看看。', 'No places in this cuisine for this occasion yet. Try another occasion or cuisine.')}</p>}
        <div className="hl-spot-grid" data-accent="living" data-classic="">{places.map(p => <PlaceCard key={p.id} place={p} occasion={occasion} t={t} onOpen={() => setOpenState({ place: p, occasion })} placeholderIndex={p.photo ? undefined : placeholderIndex++} />)}</div></>}
    <p className="hl-food-note">{t(`信息核对于 ${DATA.checked}。营业时间和价格会变，出发前请以餐厅官网为准。`, `Checked ${DATA.checked}. Hours and prices change, so check the restaurant's website before you go.`)} {t('开餐厅想让大家找到你？', 'Run a restaurant?')} <a href={href('services')}>{t('便民黄页免费入驻', 'List free in Local Services')}</a></p>
    {openState && <FoodDetail place={openState.place} occasion={openState.occasion} t={t} close={() => setOpenState(null)} />}
  </section>;
}
