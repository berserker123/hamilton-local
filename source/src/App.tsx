import React, { useEffect, useRef, useState } from 'react';
import { useSlidingTabs } from './useSlidingTabs';
import { BilingualTitle, DirectoryHeading } from './BilingualTitle';
import { placeNames } from './place-names';
import { Search, Trash2, Bus, Stethoscope, MapPin, Clock, Calendar, ArrowUpRight, ArrowDown, ArrowRight, X, Globe, Sparkles, Sun, Moon, Store, Trees, Wrench, BookOpen, ShieldCheck, Info, Scissors } from 'lucide-react';
import { LogoMark } from './Logo';
import { BlurText, Reveal, HeroMedia } from './Motion';
import { SUPERMARKETS, GROCERS_CHECKED, URGENT, ROUTES, TEXT, LAKE_BAND } from './local-data';
import { LookupTool } from './LookupTool';
import { BenefitsTool } from './BenefitsTool';
import { BinDetails, BinWeek } from './BinGuide';
import { CarReminders } from './CarReminders';
import { RentCheck } from './RentCheck';
import PLACES from './places.json';
import { CAFE } from './talk-photos';
import { OUTING_CATEGORIES, OUTING_CARD_PHOTOS, familyOutings } from './kids-outings';
import MARKET_STREET_VIEW from './market-street-view.json';
import VERIFIED from './verified-urls.json';
import TEASER_IMAGES from './teaser-images.json';
import { WeekendAgenda } from './WeekendAgenda';
import { PlaygroundMap } from './PlaygroundMap';
import { ContactCard } from './ContactCard';
import { PartyVenues } from './PartyVenues';
import { PullCord } from './PullCord';
import { PageEffects, usePageExperience } from './PageExperience';
import { readHeroMode } from './Motion';
import { CordResult } from './CordResult';
import { CordPick } from './cord-picks';
import WINDOW_CREDITS from './window-scene-credits.json';
import { SCENES } from './experience-model';
import { FeedbackProvider, FeedbackLauncher, FeedbackLink } from './Feedback';
import { Stays, Pets, UPick, PETS_NAME, STAY_PHOTOS, DirectoryPhotoCredit } from './LocalDirectories';
import { installCardStyle, placeQuickInfo } from './card-style';
import { PhotoFlip } from './PhotoFlip';
import { PhotoPlaceholderCaption } from './PhotoPlaceholderCaption';
import { WeekendPhotoCredit } from './WeekendPhotoCredit';
import SECTION_PHOTOS from './section-photos.json';
import { PracticalTools, CommonTools, ToolSources } from './PracticalTools';
import { SECTION_ORDER, TABS, href, readRoute as readPathRoute, applyDocumentMeta, navTabs, selectedNavTab, enPathFor, zhPathFor, isEnPath } from './site-routes.mjs';
import { navigate } from './navigate';
import { navigate } from './navigate';
import { gsap, reducedMotion, useGSAP } from './gsap-motion';
import { RiverTalkPage, TalkFeatureBanner, TalkLatestRow, talkBannerCredits, talkSeasonOn } from './RiverTalk';
import { talkHref } from './river-talk.mjs';
import { HomeFood, HomeLookup, HomeWeek } from './HomeSections';
import { HomeDeals } from './HomeDeals';
import { BoxingDay, BoxingDayBanner } from './BoxingDay';
import { HomeMap } from './HomeMap';
import { HomeToday } from './HomeToday';
import { HomeWallpapers } from './HomeWallpapers';
import { pickLang } from './site-lang.mjs';
import { FoodGuide } from './FoodGuide';
import { LivingMeta } from './LivingHub';
import { DogWalks, DOG_PICKS } from './DogWalks';
import { StreetArt, SHOWN_MURALS } from './StreetArt';
import { CopyAddress, openCardOnClick } from './CardBits';
import FOOD_DATA from './data/food-guide.json';
import STAYS_DATA from './stays-v25.json';
import { BlackFriday } from './BlackFriday';
import { servicePlaceholderLine } from './service-placeholders';
import { HomeDirectory } from './HomeDirectory';
import { servicesJoinHref, servicesJoinIsExternal } from './services-config';
import { Privacy } from './Privacy';
import { TravelAuckland, TravelLink, TravelHub, GoSplitCard } from './TravelAuckland';
import { Subscribe } from './Subscribe';
import { AppDownload, HeroAppLink } from './AppDownload';
import { SiteNotice } from './SiteNotice';
import { SearchResults } from './SearchResults';
import { dealsSearchPlaceholder, resolveSearch } from './search';
installCardStyle();

type Lang = 'zh' | 'en';
type Route = 'home' | 'living' | 'weekend' | 'kids' | 'services' | 'tools' | 'privacy' | 'search' | 'talk' | 'travel';
type T = (zh: string, en: string) => string;
const CHECKED = '11月6日 周五';
const URLS = Object.fromEntries(VERIFIED.verified.map(item => [item.id, item.url]));
const SECTIONS = [
  { id: 'home', zh: '首页', en: 'Home', Icon: BookOpen },
  { id: 'living', zh: '本地生活', en: 'Local Living', Icon: Store },
  { id: 'weekend', zh: '周末活动', en: "What's On", Icon: Calendar },
  { id: 'kids', zh: '亲子遛娃', en: 'Kids & Family', Icon: Trees },
  { id: 'tools', zh: '实用工具', en: 'Daily Essentials', Icon: ShieldCheck },
  { id: 'services', zh: '便民黄页', en: 'Local Services', Icon: Wrench },
] .sort((a, b) => SECTION_ORDER.indexOf(a.id as Route) - SECTION_ORDER.indexOf(b.id as Route));
// 屯里二三事 left the top nav on 2026-11-29 (Frank). Since 2026-12-08 it sits under 本地生活: a tab there, and the nav marks 本地生活 on its pages.
const NAV_ITEMS = SECTIONS;
const MARKET_CHECKED = SUPERMARKETS.filter(s => s.verificationStatus === 'verified').length;
const MARKET_PENDING = SUPERMARKETS.length - MARKET_CHECKED;
const PAGE = {
  living: { zh: '从一日三餐，到日常散步。', en: 'Groceries, good food and a little fresh air.', photo: 'teaser-living-a.webp' },
  weekend: { zh: '留一点时间，给周末。', en: 'Make a little room for the weekend.', photo: 'band-weekend-nightglow.webp' },
  kids: { zh: '陪孩子，把城市慢慢逛遍。', en: 'Small adventures, close to home.', photo: 'teaser-kids-c.webp' },
  services: { zh: '家里家外，总有需要帮忙的时候。', en: 'A little help for everyday life.', photo: 'teaser-services-a.webp' },
  tools: { zh: '把日常琐事，安排得更顺手。', en: 'The practical side of life, all in one place.', photo: 'teaser-tools-b.webp' },
};
function readRoute() { return readPathRoute(location.pathname, location.search); }
function OutLink({ id, children, className = 'sb-action' }: { id: string; children: React.ReactNode; className?: string }) {
  if (!URLS[id]) return null;
  return <a className={className} href={URLS[id]} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight aria-hidden="true" /></a>;
}
function Empty({ t, title, detail }: { t: T; title?: string; detail?: string }) {
  return <div className="ia-empty sb-card" data-testid="empty-state"><span className="sb-icon-disc"><BookOpen /></span><p className="ia-kicker">{t('慢慢整理，认真收录', 'A guide worth taking time over')}</p><h2>{title || t('内容整理中', 'Coming soon')}</h2><p>{detail || t('确认好实用的信息，再和你分享。', 'We’re gathering useful local information to share here.')}</p></div>;
}
// Counts on the 本地生活 tabs (Frank 2026-12-09 mockup), straight from the lists.
const livingCount = (id: string): number | undefined => ({ dining: FOOD_DATA.places.length, grocers: SUPERMARKETS.length, places: DAILY_PLACES.length, dogs: DOG_PICKS.length, 'street-art': SHOWN_MURALS.length, stays: STAYS_DATA.length } as Record<string, number>)[id];
function Tabs({ route, tab, t }: { route: Exclude<Route, 'home' | 'privacy' | 'search'>; tab: string; t: T }) {
  const opts = typeof location === 'undefined' ? {} : { search: location.search, hostname: location.hostname };
  const tabs = navTabs(route, opts);
  const selected = selectedNavTab(route, tab, tabs);
  const slide = useSlidingTabs(route === 'living', selected, tabs.map(([, zh, en]) => t(zh, en)).join('|'));
  return <div ref={slide.row} role="tablist" aria-label={t(SECTIONS.find(s => s.id === route)!.zh, SECTIONS.find(s => s.id === route)!.en)} className="sb-tabs ia-tabs ia-tabs-compact" onKeyDown={e => {
    const current = tabs.findIndex(item => item[0] === selected);
    const next = e.key === 'ArrowRight' ? (current + 1) % tabs.length : e.key === 'ArrowLeft' ? (current + tabs.length - 1) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault(); navigate(href(route, tabs[next][0]));
    requestAnimationFrame(() => document.getElementById('tab-' + tabs[next][0])?.focus());
  }}>{tabs.map(([id, zh, en]) => <a key={id} id={'tab-' + id} data-testid={'tab-' + id} role="tab" aria-selected={id === selected} aria-controls="section-panel" tabIndex={id === selected ? 0 : -1} href={href(route, id)} className={'sb-tab ' + (id === selected ? 'sb-tab-on' : '')}>{t(zh, en)}{route === 'living' && livingCount(id) != null && <span className="hl-tab-count">{livingCount(id)}</span>}</a>)}{route === 'living' && <span ref={slide.pill} className="hl-tab-pill" data-for={selected} aria-hidden="true" />}</div>;
}
type Place = typeof PLACES[number];
function placeHref(p: Place) {
  return ('sourceId' in p && URLS[p.sourceId]) || ('url' in p && p.url) || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' Hamilton New Zealand');
}
function PlaceHighlights({ place: p, t }: { place: Place; t: T }) {
  if (!('highlights' in p) || !p.highlights?.length) return null;
  return <ul className="ia-highlights">{p.highlights.map(item => <li key={item.sourceId}><span className="sb-tag">{t(item.tag.zh, item.tag.en)}</span><p>{t(item.zh, item.en)}</p><OutLink id={item.sourceId}>{t('来源', 'Source')}</OutLink>{'sourceId2' in item && item.sourceId2 && <OutLink id={item.sourceId2}>{t('花园页面', 'Gardens page')}</OutLink>}</li>)}</ul>;
}
function PlaceDetail({ place: p, lang, t, close, separateName = false }: { place: Place; lang: Lang; t: T; close: () => void; separateName?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = old; dialog.close(); opener.current?.focus({ preventScroll: true }); }; }, []);
  const title = lang === 'zh' ? p.zh : p.name;
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark ia-place-detail" aria-labelledby="place-detail-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}><div className="sb-modal-heading"><h2 id="place-detail-title">{title}</h2><button autoFocus className="sb-action" onClick={close} aria-label={t('关闭', 'Close')}><X /></button></div>
    {'photo' in p && p.photo && <figure className="ia-detail-photo"><img src={'./photos/' + p.photo} alt={lang === 'zh' ? p.photoAlt : p.en.photoAlt} style={'photoPosition' in p && p.photoPosition ? { objectPosition: p.photoPosition } : undefined} /></figure>}
    {lang === 'zh' && <p className="ia-secondary-name">{p.name}</p>}
    <p>{t(p.description, p.en.description)}</p>
    <PlaceHighlights place={p} t={t} />
    {'hours' in p && p.hours && <p className="sb-icon-line"><Clock /><span>{t(p.hours, p.en.hours)}</span></p>}
    {'price' in p && p.price && <p>{t(p.price, p.en.price)}</p>}
    <p className="sb-icon-line"><MapPin /><span>{t(p.address, p.id === 'te-awa' ? p.en.area : p.address)}</span></p>
    <p>{('url' in p && p.url) || ('sourceId' in p && URLS[p.sourceId]) ? <a className="sb-action" href={placeHref(p)} target="_blank" rel="noopener noreferrer">{p.id === 'hamilton-gardens' ? t('访问花园官网', 'Visit Hamilton Gardens') : t('打开来源', 'Open source')}<ArrowUpRight aria-hidden="true" /></a> : t('请以官网为准', 'Check the official website.')}</p>
  </dialog>;
}
function PlaceGrid({ places, lang, t, separateName = false, accent = 'living', showFacts = false, classic = false }: { classic?: boolean;  places: Array<typeof PLACES[number] & { categoryZh?: string; categoryEn?: string; ages?: string; agesEn?: string; phone?: string }>; lang: Lang; t: T; separateName?: boolean; accent?: 'living' | 'kids'; showFacts?: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = places.find(p => p.id === openId);
  const openPlace = (id: string) => setOpenId(id);
  let placeholderIndex = 0;
  return <><div className="hl-spot-grid" data-accent={accent} data-classic={classic ? '' : undefined}>{places.map(p => {
    const area = t(p.area, p.en.area);
    const pill = showFacts && p.categoryZh ? t(p.categoryZh, p.categoryEn || p.categoryZh) : p.km != null ? `${area} · ${t('约', '~')}${p.km} km` : area;
    const address = p.address ? t(p.address, p.id === 'te-awa' ? p.en.area : p.address) : '';
    const mapHref = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ' ' + address);
    const hours = 'hours' in p && p.hours ? t(p.hours, 'hours' in p.en && p.en.hours ? p.en.hours : p.hours) : '';
    const price = 'price' in p && p.price ? t(p.price, 'price' in p.en && p.en.price ? p.en.price : p.price) : '';
    const ages = p.ages ? t(p.ages, p.agesEn || p.ages) : '';
    const phone = p.phone || '';
    const scenes = [p.tag ? t(p.tag, p.en.tag || p.tag) : '', p.free ? t('免费开放', 'Free') : ''].filter(Boolean);
    return <article className="hl-spot hl-spot-tap" key={p.id} data-place-id={p.id} onClick={openCardOnClick(() => openPlace(p.id))}>
      <div className="hl-spot-media">
        {'photo' in p && p.photo ? <img src={'./photos/' + p.photo} alt={lang === 'zh' ? p.photoAlt : p.en.photoAlt} style={'photoPosition' in p && p.photoPosition ? { objectPosition: p.photoPosition } : undefined} /> : <div className="hl-spot-fallback" aria-hidden="true"><Trees /><PhotoPlaceholderCaption id={p.id} index={placeholderIndex++} t={t} /></div>}
        <span className="hl-spot-pill">{pill}</span>
        <button type="button" className="hl-spot-info" aria-label={t('查看来源与详情', 'View source and details')} onClick={() => openPlace(p.id)}><Info aria-hidden="true" /></button>
      </div>
      <div className="hl-spot-body">
        <h3 lang={lang === 'zh' ? 'zh-CN' : 'en-NZ'}>{lang === 'zh' ? p.zh : p.name}</h3>
        <p className="hl-spot-en" lang={lang === 'zh' ? 'en-NZ' : 'zh-CN'}>{lang === 'zh' ? p.name : p.zh}</p>
        {t(p.description, p.en.description) && <p className="hl-spot-copy">{t(p.description, p.en.description)}</p>}
        {showFacts && area && <p className="hl-spot-copy">{area}</p>}
        {showFacts && hours && <p className="hl-spot-copy">{hours}</p>}
        {showFacts && price && <p className="hl-spot-copy">{price}</p>}
        {showFacts && ages && <p className="hl-spot-copy">{ages}</p>}
        {showFacts && phone && <p className="hl-spot-copy">{phone}</p>}
        {scenes.length > 0 && <div className="hl-spot-scenes">{scenes.slice(0, 2).map(x => <span key={x}>{x}</span>)}</div>}
        <div className="hl-spot-foot">
          {address && (classic
            // 日常好去处 big cards (Frank 2026-12-10): the address line itself is the Google Maps link.
            ? <a className="hl-spot-address" href={mapHref} target="_blank" rel="noopener noreferrer" aria-label={t('地图 / 导航', 'Map / Directions')}><MapPin aria-hidden="true" /><span>{address}</span></a>
            : <p className="hl-spot-address"><MapPin aria-hidden="true" /><span>{address}</span></p>)}
          {!(classic && address) && <a className="hl-spot-icon" href={mapHref} target="_blank" rel="noopener noreferrer" aria-label={t('地图 / 导航', 'Map / Directions')}><MapPin aria-hidden="true" /></a>}
          {address && <CopyAddress address={address} t={t} />}
          <button type="button" className="hl-spot-cta hl-sr-only" onClick={() => openPlace(p.id)}>{t('查看详情', 'View details')}</button>
        </div>
        <FeedbackLink section={p.name} />
      </div>
    </article>;
  })}</div>{open && <PlaceDetail place={open} lang={lang} t={t} separateName={separateName} close={() => setOpenId(null)} />}</>;
}
// Family picks are derived from explicit child/family wording in the existing records.
const FAMILY_PLACES = PLACES.filter(p => p.id !== 'magical-bridge' && p.km != null && p.km <= 10 && /kids|children|family|toddler|all ages/i.test(p.en.description + ' ' + p.en.tag));
// Everyday outings: every outdoor place, plus out-of-town day trips (km > 10) even when indoor.
// City indoor spots (museum, library, Waterworld) and Magical Bridge stay in Kids & Family.
const DAILY_PLACES = PLACES.filter(p => p.id !== 'magical-bridge' && (!p.indoor || (p.km != null && p.km > 10)));
const livingListed = () => FOOD_DATA.places.length + DAILY_PLACES.length + SUPERMARKETS.length + STAYS_DATA.length;
function Living({ tab, query, lang, t, toast }: { tab: string; query: string; lang: Lang; t: T; toast: (text: string) => void }) {
  const [q, setQ] = useState(query);
  const [placeFilter, setPlaceFilter] = useState('all');
  const [placeType, setPlaceType] = useState('all');
  if (tab === 'talk' || tab === 'hub' || !tab) return <RiverTalkPage t={t} pathname="/talk/" />;
  if (tab === 'boxing-day') return <BoxingDay t={t} />;
  if (tab === 'blackfriday' || tab === 'festive') return <BlackFriday t={t} query={q} tab={tab} />;
  if (tab === 'upick') return <UPick t={t} />;
  if (tab === 'dogs') return <DogWalks t={t} />;
  if (tab === 'street-art') return <StreetArt t={t} />;
  if (tab === 'stays') return <Stays t={t} />;
  if (tab === 'travel') return <TravelHub t={t} />;
  if (tab === 'dining') return <FoodGuide t={t} />;
  if (tab === 'places') {
    const searched = DAILY_PLACES.filter(p => !q || [p.zh, p.name, p.area, p.description, p.en.description].join(' ').toLowerCase().includes(q.toLowerCase()));
    // Frank 2026-12-09: quick filters from the place data (free flag, distance from the city centre).
    const PLACE_FILTERS: [string, string, string, (p: typeof DAILY_PLACES[number]) => boolean][] = [
      ['all', '全部', 'All', () => true],
      ['free', '免费', 'Free', p => !!p.free],
      ['city', '市区 10 km 内', 'Within 10 km', p => p.km != null && p.km <= 10],
      ['near', '10–30 km', '10–30 km', p => p.km != null && p.km > 10 && p.km <= 30],
      ['far', '30 km 以上', 'Over 30 km', p => p.km != null && p.km > 30],
    ];
    // Frank 2026-12-10: filter by kind too, grouped from each place's own tag (a place can sit in more than one group).
    const kindText = (p: typeof DAILY_PLACES[number]) => p.tag + ' ' + p.en.tag + ' ' + p.en.description;
    const PLACE_TYPES: [string, string, string, RegExp][] = [
      ['walk', '步道徒步', 'Walks', /步道|环线|步行|栈道|山顶|观景|悬索桥|森林|丛林/],
      ['water', '湖边水边', 'Lakes & water', /湖|海滩|瀑布|海边|溪|清泉/],
      ['garden', '花园草地', 'Gardens & lawns', /花园|草地|野餐|庄园/],
      ['kids', '亲子遛娃', 'With kids', /游乐场|动物|奇异鸟|亲子|小小孩|kids|children|family|toddler/i],
      ['spa', '温泉', 'Hot pools', /温泉/],
      ['town', '小镇与博物馆', 'Towns & museums', /博物馆|历史|小镇|电影|茶园|遗址/],
    ];
    const activeFilter = PLACE_FILTERS.find(f => f[0] === placeFilter) || PLACE_FILTERS[0];
    const activeType = PLACE_TYPES.find(f => f[0] === placeType);
    const ofType = activeType ? searched.filter(p => activeType[3].test(kindText(p))) : searched;
    const places = ofType.filter(activeFilter[3]);
    const filterBar = <div className="hl-filter-rows">
      <div className="hl-filter-chips" role="group" aria-label={t('按类型筛选', 'Filter by kind')}><span className="hl-filter-label">{t('类型', 'Kind')}</span><button type="button" aria-pressed={placeType === 'all'} onClick={() => setPlaceType('all')}>{t('全部', 'All')}<span>{searched.filter(activeFilter[3]).length}</span></button>{PLACE_TYPES.map(([id, zh, en, re]) => <button key={id} type="button" aria-pressed={placeType === id} onClick={() => setPlaceType(id)}>{t(zh, en)}<span>{searched.filter(p => re.test(kindText(p)) && activeFilter[3](p)).length}</span></button>)}</div>
      <div className="hl-filter-chips" role="group" aria-label={t('按距离筛选', 'Filter by distance')}><span className="hl-filter-label">{t('距离', 'Distance')}</span>{PLACE_FILTERS.map(([id, zh, en, test]) => <button key={id} type="button" aria-pressed={placeFilter === id} onClick={() => setPlaceFilter(id)}>{t(zh, en)}<span>{ofType.filter(test).length}</span></button>)}</div>
    </div>;
    return <><div id="everyday-places"><DirectoryHeading eyebrow="PLACES" zh={`日常好去处 · ${DAILY_PLACES.length} 处`} en={`Everyday outings · ${DAILY_PLACES.length}`} introZh="从公园到步道，找一处适合今天出门的地方。" introEn="Find a park, a walk or somewhere to spend a little time outside." t={t} />{filterBar}{q && <div className="ia-list-toolbar"><p>{t('搜索', 'Search')}: {q}</p><button className="sb-action" onClick={() => setQ('')}>{t('清除搜索', 'Clear search')}<X /></button></div>}{places.length ? <PlaceGrid places={places} lang={lang} t={t} accent="living" classic /> : <Empty t={t} title={t('没有匹配的地点', 'No matching places')} detail={t('试试其他关键词，或清除搜索。', 'Try another keyword or clear your search.')} />}</div></>;
  }
  const markets = SUPERMARKETS.filter(s => [s.name, s.zhName, s.address, s.suburb, ...s.tags.zh, ...s.tags.en, s.goodFor.zh, s.goodFor.en].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
  return <><DirectoryHeading eyebrow="GROCERY" zh={`亚超与杂货 · ${SUPERMARKETS.length} 家`} en={`Asian grocers · ${SUPERMARKETS.length}`} introZh="每家适合买什么、离怀卡托大学多远，一眼看完再出门。" introEn="What each store is good for, and how far it is from the University of Waikato." t={t} /><div className="ia-list-toolbar"><p>{t(`${SUPERMARKETS.length} 家门店 · ${MARKET_CHECKED} 家已核对 · ${MARKET_PENDING} 家品牌待核实`, `${SUPERMARKETS.length} stores · ${MARKET_CHECKED} checked · ${MARKET_PENDING} brand unconfirmed`)}</p><label className="ia-inline-search"><Search /><input type="search" aria-label={t('搜索亚超', 'Search grocers')} value={q} onChange={e => setQ(e.target.value)} placeholder={t('门店、区域或地址', 'Store, suburb or address')} />{q && <button aria-label={t('清除搜索', 'Clear search')} onClick={() => setQ('')}><X /></button>}</label></div>
  <div className="hl-spot-grid" data-accent="living" data-classic="">{markets.map((s, index) => {
    const viewpoint = MARKET_STREET_VIEW[s.id as keyof typeof MARKET_STREET_VIEW];
    return <article key={s.id} data-market-id={s.id} className="hl-spot">
      <div className="hl-spot-media">
        <div className="hl-spot-fallback" aria-hidden="true"><Store /><PhotoPlaceholderCaption id={s.id} index={index} t={t} /></div>
        <span className="hl-spot-pill">{s.verificationStatus === 'uncertain' ? t('品牌待核实', 'Brand unconfirmed') : placeNames(s.suburb, lang)}</span>
      </div>
      <div className="hl-spot-body">
        <h3 lang={lang === 'zh' ? 'zh-CN' : 'en-NZ'}>{lang === 'zh' ? s.zhName : s.name}</h3>
        <p className="hl-spot-en" lang={lang === 'zh' ? 'en-NZ' : 'zh-CN'}>{lang === 'zh' ? s.name : s.zhName}</p>
        <p className="hl-spot-copy"><strong>{t('适合买：', 'Good for: ')}</strong>{s.goodFor[lang]}</p>
        <p className="hl-spot-copy"><strong>{t('离怀大：', 'From the uni: ')}</strong>{t(`${s.uni.km} 公里，开车约 ${s.uni.min} 分钟`, `${s.uni.km} km, about ${s.uni.min} min by car`)}</p>
        <p className="hl-spot-address"><MapPin aria-hidden="true" /><span>{s.address}</span></p>
        <p className="hl-spot-copy">{s.hours ? s.hours[lang] : t('营业时间待确认', 'Hours unconfirmed')}</p>
        {s.phone && <p className="hl-spot-phone"><a href={'tel:' + s.phone.replace(/\s/g, '')}>{s.phone}</a></p>}
        {s.verificationNote && <p className="v25-confirm">{s.verificationNote[lang]}</p>}
        <div className="hl-spot-actions">
          <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.name + ' ' + s.address)} target="_blank" rel="noopener noreferrer">{t('地址', 'Address')}</a>
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(s.address); toast(t('地址已复制', 'Address copied')); } catch { toast(t('请选中卡片中的地址复制', 'Select the address on the card to copy it')); } }}>{t('复制', 'Copy')}</button>
          <a href={viewpoint ? 'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' + encodeURIComponent(viewpoint) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.address)} target="_blank" rel="noopener noreferrer">{t('街景', 'Street')}</a>
        </div>
      </div>
    </article>;
  })}</div>
  {!markets.length && <Empty t={t} title={t('没有匹配的门店', 'No matching stores')} detail={t('试试其他区域，或清除搜索。', 'Try another suburb or clear your search.')} />}
  <p className="ia-section-note">{t('正在找房子？看看', 'Looking for a place to live? See ')}<a href={talkHref('hamilton-rent-by-suburb')} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{t('各区租金', 'rents by suburb')}</a>{t('，或', ' or ')}<a href={href('tools', 'lookup')} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>{t('输入地址查学区', 'look up school zones by address')}</a>{t('。', '.')}</p>
  <p className="ia-section-note">{t(`核对于 ${GROCERS_CHECKED}，节假日营业时间可能不同。路程从怀大 Knighton Road 算起，按不堵车估算（路线数据 © OpenStreetMap contributors）。`, `Checked ${GROCERS_CHECKED}; public holiday hours may differ. Distances are from the university on Knighton Road, without traffic (route data © OpenStreetMap contributors).`)}</p></>;
}
function Weekend({ tab, t }: { tab: string; t: T }) {
  return <WeekendAgenda key={tab === 'festivals' ? 'picks' : tab} mode={tab === 'markets' ? 'markets' : 'picks'} t={t} />;
}
// Photo credits for the cards on the current page. They are listed in the footer's last line instead of in each detail dialog.
type FootCredit = { id: string; zh: string; name: string; photoCredit?: string; photoLicense?: string; photoLicenseUrl?: string; photoSource?: string };
const MAP_CREDIT: FootCredit = { id: 'waikato-map', zh: '怀卡托大地图', name: 'Waikato Hex Map', photoCredit: '© OpenStreetMap contributors, Stats NZ', photoLicense: 'ODbL / CC BY 4.0', photoLicenseUrl: 'https://www.openstreetmap.org/copyright', photoSource: '/play/waikato/' };
function footerCredits(route: string, tab: string): FootCredit[] {
  const shown: FootCredit[] = route === 'home' ? [MAP_CREDIT, ...talkBannerCredits()] : route === 'kids' && tab === 'places' ? familyOutings() : route === 'living' && tab === 'places' ? DAILY_PLACES : route === 'living' && tab === 'dogs' ? DOG_PICKS : route === 'living' && tab === 'stays' ? STAY_PHOTOS : [];
  return shown.filter(p => p.photoCredit);
}
function FamilyOutings({ lang, t }: { lang: Lang; t: T }) {
  const [category, setCategory] = useState('all');
  const places = familyOutings().filter(place => category === 'all' || place.categoryId === category);
  return <><div role="tablist" aria-label={t('去处分类', 'Outing categories')} className="sb-tabs ia-tabs ia-tabs-compact">{[[ 'all', '全部', 'All' ] as const, ...OUTING_CATEGORIES.map(item => [item.id, item.zh, item.en] as const)].map(([id, zh, en]) => <button type="button" key={id} className={'sb-tab' + (category === id ? ' sb-tab-on' : '')} aria-selected={category === id} onClick={() => setCategory(id)}>{t(zh, en)}</button>)}</div><PlaceGrid places={places} lang={lang} t={t} separateName accent="kids" showFacts classic /></>;
}
function Kids({ tab, lang, t }: { tab: string; lang: Lang; t: T }) {
  if (tab === 'places') return <FamilyOutings lang={lang} t={t} />;
  if (tab === 'parties') return <PartyVenues t={t} lang={lang} />;
  return <PlaygroundMap lang={lang} t={t} />;
}
export const SERVICE_CATS = {
  home: [['园艺与庭院', 'Garden & grounds'], ['房屋维修', 'Home repairs'], ['清洁整理', 'Cleaning']],
  trades: [['水管服务', 'Plumbing'], ['电工服务', 'Electrical'], ['木工与油漆', 'Carpentry & painting']],
  daily: [['搬家运输', 'Moving'], ['生活协助', 'Everyday help'], ['社区服务', 'Community services']],
  advisors: [
    ['金融服务 (贷款、保险、理财)', 'Financial Services'],
    ['移民中介', 'Immigration Advisers'],
    ['会计', 'Accountants'],
    ['律师', 'Lawyers'],
  ],
};
function ServicesJoinButton({ t, className = 'sb-action', testId }: { t: T; className?: string; testId?: string }) {
  const external = servicesJoinIsExternal();
  return <a className={className} data-testid={testId} data-services-join="" href={servicesJoinHref()} {...(external ? { target: '_blank', rel: 'noopener' } : {})}>{t('免费入驻', 'List your business free')}<ArrowUpRight aria-hidden="true" /></a>;
}
export function Services({ tab, t }: { tab: string; t: T; toast?: (text: string) => void }) {
  if (tab === 'pets') return <Pets t={t} />;
  const chinese = t('中', 'en') !== 'en';
  const categories = SERVICE_CATS[tab as keyof typeof SERVICE_CATS] || SERVICE_CATS.daily;
  return <>{tab === 'daily' && <div className="hl-yp-daily-partner"><GoSplitCard t={t} compact /></div>}<div className="ia-category-grid">{categories.map(([zh, en], index) => {
    const line = servicePlaceholderLine(tab, index);
    return <div id={"service-" + tab + "-" + index} className="sb-card ia-category" key={en}><div className="ia-card-top"><Wrench aria-hidden="true" /><span className="sb-tag">{t('招商中', 'Open for listings')}</span></div><BilingualTitle as="h2" zh={zh} en={en} t={t} /><span lang={chinese ? 'zh-CN' : 'en-NZ'}>{t(line.zh, line.en)}</span><ServicesJoinButton t={t} /></div>;
  })}</div><div className="sb-card ia-join"><div><p className="ia-kicker">{t('一起完善本地指南', 'Build a better local guide')}</p><h2>{t('在 Hamilton 提供服务？', 'Work with the Hamilton community?')}</h2><p>{t('免费入驻已开放：填表提交，我们核实后上线。', "Free listings are open: submit the form and we'll list you once verified.")}</p></div><ServicesJoinButton t={t} className="sb-action ia-primary" testId="join" /></div></>;
}
const TOOL_GROUPS = [
  { id: 'tool-weather', zh: 'UV 与天气', en: 'Weather & UV', Icon: Sun, ids: ['metservice-hamilton', 'niwa-uv', 'niwa-uv-index'] },
  { id: 'tool-school-terms', zh: '学期与公共假期', en: 'Terms & public holidays', Icon: Calendar, ids: ['school-terms', 'public-holidays'] },
  { id: 'tool-find-school', zh: '学区查询', en: 'Find a school', Icon: BookOpen, ids: ['find-school'] },
  { id: 'tool-outages', zh: '停水停电与道路施工', en: 'Outages & road works', Icon: Wrench, ids: ['wel-outages', 'hcc-roadworks', 'water-services', 'iawai'] },
  { id: 'tool-government', zh: '常用政府入口', en: 'Government services', Icon: ShieldCheck, ids: ['govt-nz', 'hcc-home'] },
  { id: 'tool-fuel', zh: '油价与充电桩', en: 'Petrol & EV charging', Icon: MapPin, ids: ['gaspy', 'charge-net', 'plugshare'] },
];
const SHORT_LABELS: Record<string, [string, string]> = {
  'metservice-hamilton': ['Hamilton 天气', 'Hamilton weather'], 'niwa-uv': ['NIWA UV 与臭氧', 'NIWA UV & ozone'], 'niwa-uv-index': ['NIWA UV 指数', 'NIWA UV index'], 'school-terms': ['教育部 · 学期与假期', 'Ministry of Education'], 'public-holidays': ['公共假期', 'Public holidays'], 'find-school': ['Education Counts · 找学校', 'Education Counts'], 'wel-outages': ['WEL · 停电信息', 'WEL outages'], 'hcc-roadworks': ['HCC · 道路施工', 'HCC road works'], 'water-services': ['HCC · 供水服务', 'HCC water services'], iawai: ['IAWAI · 供水', 'IAWAI water'], 'govt-nz': ['新西兰政府', 'govt.nz'], 'hcc-home': ['汉密尔顿市政', 'Hamilton City Council'], gaspy: ['Gaspy · 油价', 'Gaspy'], 'charge-net': ['ChargeNet · 充电网络', 'ChargeNet'], plugshare: ['PlugShare · 充电桩', 'PlugShare'],
};
const SERVICE_PICKS: CordPick[] = Object.entries(SERVICE_CATS).flatMap(([tab, cats]) => cats.map(([zh, en], index) => {
  const line = servicePlaceholderLine(tab, index);
  return { id: 'service-' + tab + '-' + index, type: 'category', name: { zh, en }, info: { zh: '招商中 · ' + line.zh, en: 'Open for listings · ' + line.en }, href: href('services', tab), tab, target: 'service-' + tab + '-' + index };
}));
const TOOL_PICKS: CordPick[] = [
  { id: 'tip-bins', type: 'tip', name: { zh: TEXT.zh.binH, en: TEXT.en.binH }, info: { zh: TEXT.zh.binTip, en: TEXT.en.binTip }, href: href('tools', 'bins'), target: 'tool-bins' },
  { id: 'tip-bus', type: 'tip', name: { zh: TEXT.zh.busH, en: TEXT.en.busH }, info: { zh: TEXT.zh.planner, en: TEXT.en.planner }, href: URLS.busit },
  ...TOOL_GROUPS.map(g => ({ id: 'tip-' + g.ids[0], type: 'tip', name: { zh: g.zh, en: g.en }, info: { zh: g.ids.map(id => SHORT_LABELS[id][0]).join(' · '), en: g.ids.map(id => SHORT_LABELS[id][1]).join(' · ') }, href: URLS[g.ids[0]] })),
];
function Tools({ tab, lang, t }: { tab: string; lang: Lang; t: T }) {
  if (['pay','checklist','gst','units','seasonal'].includes(tab)) return <PracticalTools tab={tab} t={t} />;
  if (tab === 'lookup') return <LookupTool t={t} />;
  if (tab === 'benefits') return <BenefitsTool t={t} />;
  if (tab === 'car') return <CarReminders t={t} />;
  if (tab === 'rent') return <RentCheck t={t} />;
  const text = TEXT[lang];
  const bins = [{ color: 'red', label: text.red, note: text.redNote }, { color: 'yellow', label: text.yellow, note: text.yellowNote }, { color: 'glass', label: text.glass, note: text.glassNote }, { color: 'food', label: text.food, note: text.foodNote }];
  return <>{tab === 'bins' && <div id="tool-bins" className="hl-bins"><BinWeek t={t} /><div className="sb-card sb-panel"><div className="sb-panel-heading"><span className="sb-icon-disc"><Trash2 /></span><div><h2>{text.binH}</h2><p>{text.binP}</p></div></div><div className="sb-bin-schedules">{[{ label: text.redWeek, items: [bins[0], bins[3]] }, { label: text.yellowWeek, items: [bins[1], bins[2], bins[3]] }].map(col => <div className="sb-bin-week" key={col.label}><h3><Calendar />{col.label}</h3>{col.items.map(b => <div className="sb-bin-row" key={b.color}><span className={'sb-bin-dot sb-dot-' + b.color} /><div><strong>{b.label}</strong><p>{b.note}</p></div></div>)}</div>)}</div><div className="sb-bin-lookup"><p>{text.binDay}</p><OutLink id="hcc-bins">{text.lookup}</OutLink></div><p className="sb-icon-line ia-section-note"><Clock /><span>{text.binTip}</span></p></div><BinDetails t={t} /></div>}
  {tab === 'bus' && <div id="tool-transport" className="sb-card sb-panel"><div className="sb-panel-heading"><span className="sb-icon-disc"><Bus /></span><div><h2>{text.busH}</h2><p>{t('线路沿用现有资料；时刻表、票价及实时变更请查询 Busit。', 'Routes from the existing guide; check Busit for timetables, fares and live changes.')}</p></div></div><div className="sb-feature-routes">{ROUTES.filter(r => r.hf).map(r => <div className="sb-route sb-route-feature" key={r.n}><span className="sb-route-number">{r.n}</span><span><strong>{r.name}</strong><span className="sb-route-description">{t(r.zh, r.en)}</span></span></div>)}</div><h3 className="ia-subheading">{text.allRoutes}</h3><div className="sb-routes">{ROUTES.filter(r => !r.hf).map(r => <div className="sb-route" key={r.n}><span className="sb-route-number">{r.n}</span><span>{r.name}</span></div>)}</div><div className="ia-panel-actions"><OutLink id="busit-routes">{t('查看 Hamilton 线路', 'View Hamilton routes')}</OutLink><OutLink id="busit">{text.planner}</OutLink><span>Busit · 0800 205 305</span></div></div>}
  {tab === 'urgent' && <div id="urgent-clinics" className="sb-card sb-panel ia-urgent"><div className="ia-emergency"><span>{text.em111Big}</span><strong>111</strong><p>{text.medDisc}</p></div><div className="ia-healthline"><ShieldCheck /><div><h2>Healthline · 0800 611 116</h2><p>{text.healthlineNote}</p></div><OutLink id="healthline">{t('Health NZ 健康热线', 'Health NZ Healthline')}</OutLink></div><div className="sb-clinics">{URGENT.map(c => <article className="sb-clinic" key={c.id}><BilingualTitle zh={c.zh} en={c.name} t={t} /><p className="sb-icon-line"><Clock /><span>{c.hours[lang]}</span></p><p className="sb-icon-line"><MapPin /><span>{c.address}</span></p><p>{c.note[lang]}</p><div className="ia-clinic-foot"><strong>{c.phone}</strong>{c.id !== 'rototuna' ? <OutLink id={c.id === 'terapa' ? 'tui-te-rapa' : c.id === 'victoria' ? 'victoria-clinic' : 'anglesea'}>{t('诊所信息', 'Clinic information')}</OutLink> : <span>{t('官网链接待核对', 'Website link pending review')}</span>}</div></article>)}</div><p className="ia-section-note">{t('就医信息沿用现有资料，营业安排可能变化；出发前请致电确认。', 'Clinic details are from the existing guide. Hours can change; call before visiting.')}</p></div>}
  {tab === 'other' && <><div className="ia-tool-heading"><p className="ia-kicker">{t('更多日常入口', 'More everyday essentials')}</p><h2>{t('需要时，少找一会儿。', 'A few less things to search for.')}</h2></div><div className="ia-tool-grid">{TOOL_GROUPS.map(g => <article key={g.en} id={g.id} className="sb-card ia-tool-card"><g.Icon /><BilingualTitle zh={g.zh} en={g.en} t={t} /><div>{g.ids.map(id => <OutLink id={id} key={id} className="ia-tool-link">{t(...SHORT_LABELS[id])}</OutLink>)}{g.id === 'tool-find-school' && <a className="ia-tool-link" data-testid="find-school-lookup" href={href('tools', 'lookup', undefined, 'tool-lookup')}>{t('一键查 · 输入地址看学区', 'Address lookup · zones by address')}<ArrowRight aria-hidden="true" /></a>}</div></article>)}<article id="tool-sheep" className="sb-card ia-tool-card"><Scissors /><BilingualTitle zh="歇一会儿" en="Take a break" t={t} /><div><a className="ia-tool-link" data-testid="sheep-link" href="/play/sheep/">{t('剪羊毛 · 解压小游戏', 'Shear the sheep · a calming little game')}<ArrowRight aria-hidden="true" /></a></div></article></div></>}</>;
}
function Modal({ kind, close, lang, t, route }: { kind: 'sources' | 'credits'; close: () => void; lang: Lang; t: T; route: Route }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = old; dialog.close(); opener.current?.focus({ preventScroll: true }); }; }, []);
  const isSources = kind === 'sources';
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark" aria-labelledby="dialog-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } }}><div className="sb-modal-heading"><h2 id="dialog-title">{isSources ? t('资料来源', 'Sources') : t('图片来源与授权', 'Photo credits & licences')}</h2><button autoFocus className="sb-action" onClick={close} aria-label={t('关闭', 'Close')}><X /></button></div>{isSources ? <><p>{t('资料核对日期', 'Records checked')} · {route === 'tools' ? '2026-11' : CHECKED}</p>{route === 'living' && <><p className="ia-section-note">{t('原始来源集中列于此处。未在本次核对链接清单中的地址仅以文本保留。jany.io / edan.io 为目录信息，非商家官网。', 'Original references are collected here. Addresses outside the verified link list are retained as text. jany.io / edan.io are directory listings, not official merchant sites.')}</p><ul className="ia-source-list">{SUPERMARKETS.map(s => <li key={s.id}><h3>{t(`${s.zhName} ${s.brand}`, s.name)}</h3>{[...new Set(s.sources)].map(url => <div className="ia-source-record" key={url}><span>{/jany\.io|edan\.io/.test(url) ? t('目录信息 / directory listing', 'Directory listing') : t('公开资料', 'Public reference')}</span><code>{url}</code></div>)}</li>)}</ul></>}
  <h3>{t('已核对的外部入口', 'Verified external links')}</h3><div className="ia-verified-list">{VERIFIED.verified.map(v => <OutLink key={v.id} id={v.id} className="ia-tool-link">{t(v.label_zh, v.label_en)}</OutLink>)}</div></> : <><p>{t('沿用工作区现有照片，保留作者、授权与原始出处。照片可能经裁剪、压缩及调色；未在核对清单中的出处仅作文本展示。', 'Existing workspace photographs, with original authors, licences and references retained. Images may be cropped, resized or graded. References outside the verified list are shown as text.')}</p><p className="ia-section-note">{t('hero-train、band-tools、band-market 与 band-urgent 为继承的设计素材，工作区未提供作者或授权记录。', 'hero-train, band-tools, band-market and band-urgent are inherited design assets without author or licence records in the workspace.')}</p><p className="ia-section-note"><a href="./photos/CREDITS-v25e.md" target="_blank" rel="noopener noreferrer">{t('v25e \u56fe\u7247\u6388\u6743\u8bb0\u5f55\uff1a\u4e2d\u592e\u56fe\u4e66\u9986\u4e0e\u4f4f\u5bbf', 'v25e photo record: Central Library and stays')}<ArrowUpRight aria-hidden="true" /></a></p><p className="ia-section-note"><a href="./photos/CREDITS-v17.md" target="_blank" rel="noopener noreferrer">{t('v17 历史照片授权记录（中央图书馆旧图，已替换）', 'v17 historical photo record (replaced Central Library image)')}<ArrowUpRight aria-hidden="true" /></a></p><p className="ia-section-note"><a href="./licenses/window-scenes.md" target="_blank" rel="noopener noreferrer">{t('窗外风景：作者、原图与衍生许可', 'Window scenes: authors, originals and licences')}</a></p><ul className="ia-source-list"><WeekendPhotoCredit t={t} />{WINDOW_CREDITS.map(image => <li key={image.id} data-window-credit={image.id}><h3>{t(image.zh, image.en)}</h3><p>{image.author} · <a href={image.licenseUrl} target="_blank" rel="noopener noreferrer">{image.license}</a></p><a href={image.source} target="_blank" rel="noopener noreferrer">{t('原图与出处', 'Original photograph')}</a><p>{t('裁剪、缩放、轻微暖色调色；尾部镜像拼接；转换为 WebP。衍生图沿用原图许可。', 'Cropped, resized, lightly warm graded, mirrored trailing half and converted to WebP. Derivative uses the original licence.')}</p></li>)}{TEASER_IMAGES.credits.map(image => <li key={image.id} data-photo-credit={image.id}><h3>{image.id}</h3><p>{image.sourceFile}</p><p>{image.author} · {image.license}</p><code>{image.url}</code><code>{image.licenseUrl}</code><p>{t('图片经裁剪、缩放并转换为 WebP，用于首页导览。', 'Cropped, resized and converted to WebP for homepage teasers.')}</p><p>{image.note}</p></li>)}<li><h3>{t(LAKE_BAND.zh, LAKE_BAND.name)}</h3><p>{LAKE_BAND.credit} · {LAKE_BAND.license}</p><code>{LAKE_BAND.source}</code><code>{LAKE_BAND.licenseUrl}</code></li>{PLACES.filter(p => 'photoCredit' in p && p.photoCredit).map(p => 'photo' in p && <li key={p.id}><h3>{t(p.zh, p.name)}</h3><p>{p.photoCredit} · {p.photoLicense}</p><code>{p.photoSource}</code><code>{p.photoLicenseUrl}</code></li>)}{[CAFE].map(p => <li key={p.id}><h3>{t(p.zh, p.name)}</h3><p>{p.photoCredit} �� <a href={p.photoLicenseUrl} target="_blank" rel="noopener noreferrer">{p.photoLicense}</a></p><a href={p.photoSource} target="_blank" rel="noopener noreferrer">{t('原图与出处', 'Original photograph')}</a></li>)}{OUTING_CARD_PHOTOS.map(photo => <li key={photo.id}><h3>{t(photo.zh, photo.en)}</h3><p>{photo.photoCredit} · <a href={photo.photoLicenseUrl} target="_blank" rel="noopener noreferrer">{photo.photoLicense}</a></p><a href={photo.photoSource} target="_blank" rel="noopener noreferrer">{t('原图与出处', 'Original photograph')}</a></li>)}{STAY_PHOTOS.map(item => <li key={item.id} data-stay-photo-credit={item.id}><h3>{t(item.zh, item.name)}</h3><figure><DirectoryPhotoCredit item={item} t={t} /></figure></li>)}</ul></>}</dialog>;
}
function ThemeToggle({ t }: { t: T }) {
  const [night, setNight] = useState(() => document.documentElement.dataset.theme === 'night');
  function toggle() {
    const next = night ? 'day' : 'night';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('hl-theme', next); } catch {}
    setNight(!night);
  }
  return <button type="button" className="sb-pill sb-language" aria-label={t('切换白天/黑夜模式', 'Switch between day and night mode')} aria-pressed={night} onClick={toggle}>{night ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}{t('换个风格', 'Switch style')}</button>;
}
function Home({ lang, t, scene }: { lang: Lang; t: T; scene: number }) {
  const [query, setQuery] = useState('');
  const seasonOn = talkSeasonOn();
  const dealsOpts = typeof location === 'undefined' ? {} : { search: location.search, hostname: location.hostname };
  function search(e: React.FormEvent) {
    e.preventDefault(); const q = query.trim();
    if (!q) return;
    navigate(resolveSearch(q, dealsOpts));


  }
  return <><section className="sb-hero"><HeroMedia scene={scene} /><div className="sb-hero-shade" />{readHeroMode() === "window" && <span className="v22-scene-label" aria-hidden="true">{lang === 'zh' ? <><span className="v22-scene-zh">{SCENES[scene].zh}</span><span className="v22-scene-dot"> · </span><span className="v22-scene-en">{SCENES[scene].en}</span></> : SCENES[scene].en}</span>}<div className="sb-hero-content"><div className="sb-sticker"><Sparkles size={14} />{t('Hamilton 与 Waikato 的日常生活指南', 'Your everyday guide to Hamilton & Waikato')}</div><h1 className="sb-h1" tabIndex={-1} key={lang}><BlurText className="sb-h1a" text={t('在汉密尔顿，', 'Life in Hamilton,')} /><BlurText className="sb-h1b" delay={120} text={t('把日子过得更顺手', 'made a little easier')} /></h1><p className="sb-lead">{t('从一日三餐到周末时光，从带娃出门到日常琐事。\n在这里，找到离生活近一点的信息。', 'From the weekly shop to a weekend outside. Find the local information that makes everyday life a little easier.')}</p><form className="sb-search ia-hero-search" onSubmit={search}><Search /><input type="search" aria-label={t('搜索本地信息', 'Search local information')} placeholder={dealsSearchPlaceholder('home', t, dealsOpts)} value={query} onChange={e => setQuery(e.target.value)} /><button className="sb-btn" type="submit">{t('搜索', 'Search')}</button></form><div className="ia-quick-links"><div className="ia-quick-row ia-quick-row--main"><a className="ia-quick-lookup" href={href('tools', 'lookup')}>{lang === 'zh' ? <><span>一键查：输入地址看学区、</span><span>急诊、家庭医生</span></> : 'Address lookup: zones, urgent care, GPs'}</a><a className="ia-quick-lookup ia-quick-car" href={href('tools', 'car')}>{lang === 'zh' ? <><span>WOF / Rego</span><span>到期提醒</span></> : 'WOF & rego reminders'}</a><a className="ia-quick-lookup ia-quick-rent" href={href('tools', 'rent')}>{t('租金查一查', 'Rent check')}</a></div><div className="ia-quick-row"><a href={href('tools', 'pay')}>{t('税后收入计算', 'Take-home pay')}</a><a href={href('tools', 'checklist')}>{t('留学生到达清单', 'Student arrival checklist')}</a><a href={href('tools', 'other', undefined, 'tool-school-terms')}>{t('学期与假期', 'Terms & holidays')}</a><a href={href('tools', 'other', undefined, 'tool-find-school')}>{t('学区查询', 'School zones')}</a></div></div><a href="#overview" onClick={e => { e.preventDefault(); document.getElementById('overview')?.scrollIntoView({ behavior: 'smooth' }); }} className="sb-ghost ia-explore">{t('看看本地生活', 'Explore local life')}<ArrowDown /></a></div><div className="sb-hero-weather"><OutLink id="metservice-hamilton" className="sb-pill ia-weather"><Sun />{t('Hamilton 天气 · 查看预报', 'Hamilton weather · View forecast')}</OutLink><HeroAppLink t={t} /><SiteNotice t={t} /></div><span className="sb-hero-location">Hamilton · Waikato · New Zealand</span></section>
  {/* Frank 2026-11-30: six blocks, no repeats. The stats and scrolling shortcuts were dropped as duplicates. */}
  <div className="hl-home-sheet"><div id="overview"><HomeToday t={t} /><BoxingDayBanner t={t} />{seasonOn && <><TalkFeatureBanner t={t} /><TalkLatestRow t={t} /></>}<HomeDeals t={t} lang={lang} /><div className="sb-container hl-home-links"><HomeMap t={t} lang={lang} /><HomeWallpapers t={t} lang={lang} /></div>{!seasonOn && <TalkFeatureBanner t={t} />}</div><HomeWeek t={t} /><HomeDirectory t={t} cats={SERVICE_CATS} /><HomeFood t={t} /></div></>;
}
export default function App() {
  const [state, setState] = useState(readRoute);
  const [firstLang] = useState(() => { let stored: string | null = null; try { stored = localStorage.getItem('hl-lang'); } catch {} return pickLang({ pathname: location.pathname, search: location.search, stored, languages: [...(navigator.languages || [])], userAgent: navigator.userAgent }); });
  const [lang, setLang] = useState<Lang>(firstLang.lang as Lang);
  const [offerZh, setOfferZh] = useState(firstLang.offer);
  const experience = usePageExperience(state.route, lang, { services: SERVICE_PICKS, tools: TOOL_PICKS });
  const hasCord = state.route !== 'privacy' && state.route !== 'search' && state.route !== 'talk' && state.route !== 'travel' && (state.route !== 'home' || readHeroMode() === 'window');
  // One-time migration: discard the obsolete v20 choice, never read or write a theme.
  useEffect(() => { try { localStorage.removeItem('hl-theme-v20'); } catch {} }, []);
  const [modal, setModal] = useState<'sources' | 'credits' | null>(null);
  const [message, setMessage] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const t: T = (zh, en) => lang === 'zh' ? placeNames(zh) : en;
  const current = SECTIONS.find(s => s.id === state.route) || (state.route === 'search' ? { id: 'search', zh: '搜索结果', en: 'Search' } : state.route === 'talk' ? { id: 'talk', zh: '屯里二三事', en: 'Tron Talk' } : state.route === 'travel' ? { id: 'travel', zh: '出行', en: 'Travel' } : { id: 'privacy', zh: '隐私政策', en: 'Privacy Policy' });
  const sectionPhoto = SECTION_PHOTOS.find(photo => photo.route === (state.route === 'privacy' || state.route === 'search' ? 'living' : state.route));
  // Our own wallpapers carry no credit line; licensed photos must.
  const bgCredit = sectionPhoto && sectionPhoto.source !== '/wallpapers/' ? sectionPhoto : undefined;
  const footCredits = footerCredits(state.route, state.tab);
  function toast(text: string) { setMessage(text); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setMessage(''), 3200); }
  const lastPathRef = useRef(location.pathname);
  useEffect(() => {
    const change = () => {
      const nextPath = location.pathname;
      const prevPath = lastPathRef.current;
      lastPathRef.current = nextPath;
      setState(readRoute());
      if (isEnPath(nextPath)) { setLang('en'); setOfferZh(false); }
      else if (isEnPath(prevPath) && zhPathFor(prevPath) === nextPath) { setLang('zh'); setOfferZh(false); }
      setModal(null);
    };
    window.addEventListener('hl-navigate', change);
    return () => { window.removeEventListener('hl-navigate', change); clearTimeout(toastTimer.current); };
  }, []);
  function switchLang(nextLang: Lang) {
    setOfferZh(false);
    setLang(nextLang);
    const cur = location.pathname;
    if (nextLang === 'en' && enPathFor(cur)) navigate(enPathFor(cur)! + location.search + location.hash);
    else if (nextLang === 'zh' && zhPathFor(cur)) navigate(zhPathFor(cur)! + location.search + location.hash);
  }
  useEffect(() => { try { localStorage.setItem('hl-lang', lang); } catch {} applyDocumentMeta(location.pathname, lang, location.search, location.hostname); }, [lang, state]);
  // A short fade when the page or tab changes. It starts before the browser paints, so the new page never shows at full strength first.
  const faded = useRef({ route: state.route, tab: state.tab });
  useGSAP(() => {
    const last = faded.current;
    if (last.route === state.route && last.tab === state.tab) return;
    faded.current = { route: state.route, tab: state.tab };
    if (reducedMotion()) return;
    const target = (last.route === state.route && document.getElementById('section-panel')) || document.getElementById('main');
    if (target) gsap.fromTo(target, { opacity: .35 }, { opacity: 1, duration: .18, ease: 'power1.out', overwrite: true, clearProps: 'opacity' });
  }, { dependencies: [state.route, state.tab] });
  const previousRoute = useRef(state.route);
  useEffect(() => {
    const routeChanged = previousRoute.current !== state.route;
    previousRoute.current = state.route;
    if (state.at) {
      let frames = 0;
      let raf = 0;
      const go = () => { const el = document.getElementById(state.at); if (el) { el.scrollIntoView({ block: 'start', behavior: 'instant' }); return; } if (frames++ < 12) raf = requestAnimationFrame(go); };
      raf = requestAnimationFrame(go);
      const timer = window.setTimeout(go, 360);
      return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
    }
    if (routeChanged) { window.scrollTo({ top: 0, behavior: 'instant' }); document.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }); }
  }, [state.route, state.tab, state.at]);
  return <FeedbackProvider lang={lang} section={t(current.zh, current.en) + (state.tab ? " / " + state.tab : "")}><div className={'sb-root sb-dark ia-root' + (sectionPhoto ? ' ia-photo-page' : '')} data-route={state.route}>{sectionPhoto && <div className="ia-fixed-photo" aria-hidden="true"><img src={'./photos/' + sectionPhoto.file} alt="" /></div>}<a className="ia-skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{t('跳转到内容', 'Skip to content')}</a><header className="sb-header"><div className="sb-header-inner"><a href={href('home')} className="sb-brand"><span className="sb-logo"><LogoMark /></span><span><span className="sb-brand-name">Hamilton Local</span><span className="sb-brand-sub">{lang === 'zh' ? '汉密尔顿生活指南' : 'Your local field guide'}</span></span></a><nav className="sb-desktop-nav" aria-label={t('主导航', 'Main navigation')}>{NAV_ITEMS.map(s => <a key={s.id} href={href(s.id)} aria-current={s.id === state.route ? 'page' : undefined} className={'sb-nav ' + (s.id === state.route || (s.id === 'living' && state.route === 'talk') ? 'sb-nav-on' : '')}>{t(s.zh, s.en)}</a>)}</nav><div className="sb-header-actions"><span className="ia-preview">{t('预览', 'Preview')}</span><ThemeToggle t={t} /><button data-testid="lang" className="sb-pill sb-language" aria-label={t('切换到英文', 'Switch to Chinese')} onClick={() => switchLang(lang === 'zh' ? 'en' : 'zh')}><Globe />{lang === 'zh' ? 'EN' : '中文'}</button>{offerZh && lang === 'en' && <div className="hl-lang-offer" role="region" aria-label="Language" data-testid="lang-offer"><button type="button" lang="zh-CN" className="hl-lang-offer-go" onClick={() => switchLang('zh')}>切换到中文</button><button type="button" className="hl-lang-offer-x" aria-label="Keep English" onClick={() => setOfferZh(false)}>×</button></div>}{hasCord && <PullCord key={state.route} lang={lang} label={experience.label} status={experience.status} badge={experience.badge} onActivate={experience.activate} />}</div></div><nav className="sb-mobile-nav" aria-label={t('主导航', 'Main navigation')}>{NAV_ITEMS.map(s => <a key={s.id} href={href(s.id)} aria-current={s.id === state.route ? 'page' : undefined} className={'sb-mnav ' + (s.id === state.route || (s.id === 'living' && state.route === 'talk') ? 'sb-nav-on' : '')}>{t(s.zh, s.en)}</a>)}</nav></header>
  <main id="main" tabIndex={-1}>{state.route === 'home' ? <Home lang={lang} t={t} scene={experience.scene} /> : state.route === 'privacy' ? <Privacy t={t} /> : state.route === 'search' ? <SearchResults query={state.q} t={t} /> : state.route === 'talk' ? <RiverTalkPage t={t} /> : state.route === 'travel' ? <TravelAuckland t={t} /> : <><div className={"ia-section-media" + (state.route === "weekend" ? " v25g-weekend-media" : "")} aria-hidden="true"><img src={'./photos/' + PAGE[state.route].photo} alt="" /></div><div className="sb-container ia-page-intro"><div className="ia-breadcrumb"><a href={href('home')}>{t('首页', 'Home')}</a><span>/</span><span>{t(current.zh, current.en)}</span></div><h1 className="ia-page-title" tabIndex={-1} key={current.id + lang}><BlurText text={t(current.zh, current.en)} /></h1><p className="ia-page-en">{lang === 'zh' ? current.en : current.zh}</p><div className="ia-intro-bottom"><p>{t(PAGE[state.route].zh, PAGE[state.route].en)}</p><button data-testid="sources-btn" className="sb-action" onClick={() => setModal('sources')}><BookOpen />{t('资料来源', 'Sources')}</button></div></div><Reveal className="ia-content" key={state.route}><div className="sb-container">{state.route === 'living' && <LivingMeta t={t} listed={livingListed()} />}<Tabs route={state.route} tab={state.tab} t={t} />{state.route === 'weekend' && <TravelLink t={t} variant="events" />}<div id="section-panel" role="tabpanel" aria-labelledby={'tab-' + state.tab} tabIndex={0}>
  {state.route === 'living' && <Living key={state.tab + state.q} tab={state.tab} query={state.q} lang={lang} t={t} toast={toast} />}
  {state.route === 'weekend' && <Weekend tab={state.tab} t={t} />}
  {state.route === 'kids' && <Kids tab={state.tab} lang={lang} t={t} />}
  {state.route === 'services' && <Services tab={state.tab} t={t} toast={toast} />}
  {state.route === 'tools' && <Tools tab={state.tab} lang={lang} t={t} />}
  <FeedbackLink section={t(current.zh, current.en)} /></div></div></Reveal></>}</main>
  <footer className="sb-footer ia-footer hl-ft"><div className="sb-container"><div className="hl-ft-grid"><ContactCard t={t} /><div className="hl-ft-card hl-footer-subscribe"><Subscribe t={t} variant="compact" /></div><AppDownload t={t} /></div><div className="hl-ft-bar"><div className="hl-ft-brand"><a href={href('home')} className="sb-footer-brand"><LogoMark /><span>Hamilton Local</span></a><p className="hl-ft-note">{t('离生活近一点 · 独立整理，与所列机构及商家无关联（资料核对于 ', 'A little closer to everyday life · An independent guide, unaffiliated with listed organisations and businesses (records checked ')}{CHECKED}{t('）。信息可能变化，请以官方渠道为准。', '). Details may change; confirm with official sources.')}</p></div><div className="hl-ft-links"><button data-testid="credits-btn" type="button" className="hl-ft-pill" onClick={() => setModal('credits')}>{t('图片来源与授权', 'Photo credits')}<ArrowUpRight aria-hidden="true" /></button><button type="button" className="hl-ft-pill" onClick={() => setModal('sources')}>{t('资料来源', 'Sources')}<BookOpen aria-hidden="true" /></button><a className="hl-ft-pill" href={href('travel')}>{t('去奥克兰怎么走', 'Getting to Auckland')}</a></div></div><div className="ia-footer-bottom hl-ft-bottom"><span>© 2026 Hamilton Local</span><span>{t('汉密尔顿 Hamilton · 怀卡托 Waikato · New Zealand', 'Hamilton · Waikato · New Zealand')}</span></div>{(bgCredit || footCredits.length > 0) && <div className="hl-ft-credits">{bgCredit && <span className="ia-bg-credit">{t('背景', 'Photo')} · {bgCredit.author} · <a href={bgCredit.licenseUrl} target="_blank" rel="noopener noreferrer">{bgCredit.license}</a> · <a href={bgCredit.source} target="_blank" rel="noopener noreferrer">{t(bgCredit.zh, bgCredit.en)}</a></span>}{footCredits.map((c, i) => <span key={c.id} data-foot-credit={c.id}>{(bgCredit || i > 0) && ' · '}{t(c.zh, c.name)} · {c.photoCredit} · <a href={c.photoLicenseUrl} target="_blank" rel="noopener noreferrer">{c.photoLicense}</a> · <a href={c.photoSource} target="_blank" rel="noopener noreferrer">{t('原图', 'Original')}</a></span>)}</div>}</div></footer>
  <FeedbackLauncher />
  <CordResult result={experience.result} dismiss={experience.dismiss} lang={lang} />
  <PageEffects route={state.route} season={experience.season} active={experience.active} burst={experience.burst} />
  {modal && <Modal kind={modal} close={() => setModal(null)} lang={lang} t={t} route={state.route} />}{message && <div role="status" className="ia-toast sb-toast"><Sparkles /><span>{message}</span></div>}</div></FeedbackProvider>;
}
