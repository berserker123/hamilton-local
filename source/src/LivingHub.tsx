import React from 'react';
import { ArrowRight, BedDouble, Cherry, Gift, MapPinned, Newspaper, Sprout, Store, TreePine, UtensilsCrossed } from 'lucide-react';
import FOOD from './data/food-guide.json';
import STAYS from './stays-v25.json';
import UPICK from './upick-v25.json';
import { SUPERMARKETS } from './local-data';
import { FOOD_OCCASIONS, ALL_RESTAURANTS_ID, occasionCounts } from './food-guide.mjs';
import { DicePick } from './FoodGuide';
import { placeNames } from './place-names';
import { href } from './site-routes.mjs';
import { talkHref } from './river-talk.mjs';
import { isBoxingDay, showFestive } from './festive-window.mjs';

type T = (zh: string, en: string) => string;
type Place = { free?: boolean; zh: string; name: string };

/** Pick-your-own runs roughly mid-October to April in the farm data (strawberries from late October,
 *  blueberries and flowers to April), so the overview shows the seasonal strip in that window only. */
export function upickInSeason(now = new Date()) {
  const nz = new Date(now.toLocaleString('en-US', { timeZone: 'Pacific/Auckland' }));
  const m = nz.getMonth() + 1, d = nz.getDate();
  return (m === 10 && d >= 15) || m >= 11 || m <= 4;
}

const count = (list: { introZh: string }[], word: string) => list.filter(item => item.introZh.includes(word)).length;
const top = (values: (string | null | undefined)[], n: number) => {
  const tally = new Map<string, number>();
  for (const v of values) if (v) tally.set(v, (tally.get(v) || 0) + 1);
  return [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([v]) => v);
};

function Card({ to, icon, tone, title, sub, chips, wide, children }: { to?: string; icon: React.ReactNode; tone: string; title: string; sub: string; chips?: string[]; wide?: boolean; children?: React.ReactNode }) {
  const body = <>
    <span className="hl-hub-row">
      <span className={'hl-hub-icon hl-hub-icon--' + tone} aria-hidden="true">{icon}</span>
      <span className="hl-hub-copy"><span className="hl-hub-title">{title}</span><span className="hl-hub-sub">{sub}</span></span>
      {to && <ArrowRight className="hl-hub-arrow" aria-hidden="true" />}
    </span>
    {chips && chips.length > 0 && <span className="hl-hub-chips">{chips.map(c => <span key={c}>{c}</span>)}</span>}
    {children}
  </>;
  const cls = 'hl-hub-card' + (wide ? ' hl-hub-wide' : '');
  return to ? <a className={cls + ' hl-hub-link'} href={to}>{body}</a> : <div className={cls}>{body}</div>;
}

/** 本地生活 overview (Frank 2026-12-09, from his redesign and reference screenshot): one rounded card per
 *  list, icon on the left, count in the title, real names as chips. Every number is counted from the data files. */
export function LivingHub({ t, places, lang }: { t: T; places: Place[]; lang: 'zh' | 'en' }) {
  const zh = lang === 'zh';
  const foodCounts = occasionCounts(FOOD.places) as Record<string, number>;
  const occasions = FOOD_OCCASIONS.filter(o => foodCounts[o.id]).sort((a, b) => foodCounts[b.id] - foodCounts[a.id]).slice(0, 5);
  const foodAreas = top(FOOD.places.map(p => p.suburb), 3).map(s => placeNames(s, lang));
  const cuisines = top(FOOD.places.map(p => zh ? p.cuisineZh : p.cuisineEn), 4);
  const checked = SUPERMARKETS.filter(s => s.verificationStatus === 'verified').length;
  const free = places.filter(p => p.free).length;
  const kitchen = count(STAYS, '厨房'), hospital = count(STAYS, '医院'), base = count(STAYS, 'The Base');
  const fruits = [...new Set(UPICK.map(f => f.fruitZh.split(/[、（(]/)[0].replace('有机', '')))].slice(0, 2);
  const farmAreas = top(UPICK.map(f => f.area.split(' · ')[0]), 3);
  const nzMonth = new Date(new Date().toLocaleString('en-US', { timeZone: 'Pacific/Auckland' })).getMonth() + 1;
  const season = upickInSeason();
  const festive = typeof location === 'undefined' ? showFestive() : showFestive({ search: location.search, hostname: location.hostname });
  const more = [
    { href: talkHref(), icon: <Newspaper />, zh: '屯里二三事', en: 'Tron Talk' },
    ...(isBoxingDay() ? [{ href: href('living', 'boxing-day'), icon: <Gift />, zh: 'Boxing Day', en: 'Boxing Day' }] : []),
    ...(festive ? [{ href: href('living', 'festive'), icon: <Gift />, zh: '圣诞好价', en: 'Festive deals' }] : []),
    ...(!season ? [{ href: href('living', 'upick'), icon: <Cherry />, zh: '季节采摘', en: 'U-Pick farms' }] : []),
    { href: href('living', 'travel'), icon: <MapPinned />, zh: '出行', en: 'Getting around' },
  ];
  return <section className="hl-hub" data-testid="living-hub" aria-label={t('本地生活总览', 'Local Living overview')}>

    <Card icon={<UtensilsCrossed />} tone="indigo" wide title={t(`屯里食堂 · ${FOOD.places.length} 家餐厅`, `Tron Eats · ${FOOD.places.length} places`)}
      sub={t(`${foodAreas.join('、')} 等，${cuisines.join('、')}都有；按场合找，不打分`, `${foodAreas.join(', ')} and more. By occasion, no scores`)}>
      <span className="hl-hub-eats-row">
        <DicePick t={t} />
        <nav className="hl-hub-chips hl-hub-chips--links" aria-label={t('按场合找餐厅', 'Restaurants by occasion')}>{occasions.map(o => <a key={o.id} href={href('living', 'dining') + '?o=' + o.id}>{t(o.zh, o.en)} {foodCounts[o.id]}{t(' 家', '')}</a>)}<a className="hl-hub-chip-all" href={href('living', 'dining') + '?o=' + ALL_RESTAURANTS_ID}>{t('全部餐厅', 'All places')}<ArrowRight aria-hidden="true" /></a></nav>
      </span>
    </Card>

    <div className="hl-hub-pair">
      <Card to={href('living', 'grocers')} icon={<Store />} tone="indigo" title={t(`亚超与杂货 · ${SUPERMARKETS.length} 家`, `Asian grocers · ${SUPERMARKETS.length}`)}
        sub={t(`营业时间、主营和地址，${checked} 家已核对`, `Hours, what they stock and addresses; ${checked} checked`)}
        chips={[...new Set(SUPERMARKETS.map(s => zh ? s.zhName : s.name))].slice(0, 3)} />
      <Card to={href('living', 'places')} icon={<TreePine />} tone="teal" title={t(`日常好去处 · ${places.length} 处`, `Everyday outings · ${places.length}`)}
        sub={t(`公园湖边、步道和周边短途，${free} 处免费`, `Parks, lakes, walks and short trips; ${free} free`)}
        chips={places.slice(0, 3).map(p => zh ? p.zh : p.name)} />
    </div>

    <Card to={href('living', 'stays')} icon={<BedDouble />} tone="indigo" wide title={t(`亲友来访住宿 · ${STAYS.length} 家`, `Family stays · ${STAYS.length}`)}
      sub={t(`带厨房 ${kitchen} 家 · 邻近医院 ${hospital} 家 · 靠近 The Base ${base} 家`, `${kitchen} with kitchens · ${hospital} near the hospital · ${base} near The Base`)}
      chips={STAYS.slice(0, 3).map(s => zh ? s.zh : s.name)} />

    <nav className="hl-hub-more" aria-label={t('更多', 'More')}>
      {more.map(item => <a key={item.href} href={item.href}><span aria-hidden="true">{item.icon}</span>{t(item.zh, item.en)}<ArrowRight aria-hidden="true" /></a>)}
    </nav>
  </section>;
}

/** Top row on every 本地生活 page (Frank 2026-12-09 mockup): the in-season U-Pick strip and how many places are listed. */
export function LivingMeta({ t, listed }: { t: T; listed: number }) {
  const season = upickInSeason();
  const nzMonth = new Date(new Date().toLocaleString('en-US', { timeZone: 'Pacific/Auckland' })).getMonth() + 1;
  const farmAreas = top(UPICK.map(f => f.area.split(' · ')[0]), 3);
  const total = listed + UPICK.length;
  return <div className="hl-living-meta">
    {season && <a className="hl-season-strip" href={href('living', 'upick')} data-testid="hub-season">
      <span className="hl-season-dot" aria-hidden="true" />
      <span className="hl-season-text">{t(`${nzMonth}月当季采摘：${farmAreas.join('、')} 等 ${UPICK.length} 家果园和花田，出发前先确认开放`, `In season: ${UPICK.length} pick-your-own farms around ${farmAreas.join(', ')}. Check opening before you go`)}</span>
      <ArrowRight aria-hidden="true" />
    </a>}
  </div>;
}
