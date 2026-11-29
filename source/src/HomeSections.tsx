import React from 'react';
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import EVENTS from './events-and-markets.json';
import FOOD from './data/food-guide.json';
import { BilingualTitle, chineseCardName } from './BilingualTitle';
import { href } from './site-routes.mjs';
import { chineseDate, englishDate } from './agenda-dates';
import { displayPrice, priceTone } from './weekend-status';
import { nzToday } from './cord-picks';
import { FOOD_OCCASIONS, occasionCounts } from './food-guide.mjs';
import { LookupTool } from './LookupTool';
import { DicePick } from './FoodGuide';

type T = (zh: string, en: string) => string;
type Event = typeof EVENTS.events_this_week[number];

const TIME_ZH: ReadonlyArray<readonly [string, string]> = [['Daily', '每天'], ['Mon', '周一'], ['Tue', '周二'], ['Wed', '周三'], ['Thu', '周四'], ['Fri', '周五'], ['Sat', '周六'], ['Sun', '周日'], [' & ', '、']];
const timeLabel = (time: string, t: T) => t('中', 'en') === 'en' ? time : TIME_ZH.reduce((s, [a, b]) => s.replaceAll(a, b), time);
const isHome = (e: Event) => 'home' in e && (e as { home?: boolean }).home === true;

/** This week's homepage picks: the ones marked `home` in the data, else the next family events. */
export function homeEvents(today = nzToday(), limit = 6): Event[] {
  const upcoming = EVENTS.events_this_week.filter(e => e.dates.some(d => d >= today));
  const marked = upcoming.filter(isHome);
  const pool = marked.length ? marked : upcoming.filter(e => e.family_friendly && e.dates.length <= 2);
  const next = (e: Event) => e.dates.find(d => d >= today)!;
  return [...pool].sort((a, b) => next(a).localeCompare(next(b)) || a.id.localeCompare(b.id)).slice(0, limit);
}

export function HomeWeek({ t }: { t: T }) {
  const today = nzToday();
  const items = homeEvents(today);
  if (!items.length) return null;
  const total = EVENTS.events_this_week.length;
  return <section className="hl-home-band hl-home-week" aria-label={t('本周活动', 'This week')} data-testid="home-week"><div className="sb-container">
    <div className="v25g-common-heading hl-home-heading">
      <div><p className="ia-kicker"><CalendarDays aria-hidden="true" />{t(EVENTS.week_label_zh, EVENTS.week_label_en)}</p><BilingualTitle as="h2" zh="本周活动" en="This week" t={t} /></div>
      <a href={href('weekend', 'picks')} className="sb-action">{t(`全部 ${total} 项`, `All ${total}`)}<ArrowRight aria-hidden="true" /></a>
    </div>
    <div className="hl-home-week-row">{items.map(e => {
      const day = e.dates.find(d => d >= today)!;
      const multi = e.dates.length > 1;
      const price = displayPrice(e.price_zh, e.price_en);
      // Not via t(): t() expands place names, which the titles already contain.
      const title = t('中', 'en') === 'en' ? e.title_en : chineseCardName(e.title_zh);
      return <a key={e.id} className="hl-home-event" href={href('weekend', 'picks')} data-home-event={e.id}>
        <span className="hl-home-event-day">{multi ? `${t(chineseDate(e.dates[0]), englishDate(e.dates[0]))} – ${t(chineseDate(e.dates.at(-1)!), englishDate(e.dates.at(-1)!))}` : t(chineseDate(day), englishDate(day))}</span>
        <strong className="hl-home-event-title">{title}</strong>
        <span className="hl-home-event-meta">{timeLabel(e.time, t)}</span>
        <span className="hl-home-event-meta"><MapPin aria-hidden="true" />{e.venue.split(',')[0]}{e.town !== 'Hamilton' ? ` · ${e.town}` : ''}</span>
        <span className={'hl-home-price ' + priceTone(e.price_zh, e.price_en)}>{t(price.zh, price.en)}</span>
      </a>;
    })}</div>
    <p className="hl-home-more"><a href={href('weekend', 'markets')}>{t('周末集市', 'Weekend markets')}<ArrowRight aria-hidden="true" /></a></p>
  </div></section>;
}

export function HomeLookup({ t }: { t: T }) {
  // Sits inside the 常用工具 band (Frank 2026-11-30), so no section or container of its own.
  return <div className="hl-home-lookup" data-testid="home-lookup"><LookupTool t={t} lazy compact /></div>;
}

export function HomeFood({ t }: { t: T }) {
  const counts = occasionCounts(FOOD.places) as Record<string, number>;
  return <section className="hl-home-band hl-home-food" aria-label={t('屯里食堂', 'Tron Eats')} data-testid="home-food"><div className="sb-container">
    <div className="v25g-common-heading hl-home-heading">
      <div><p className="ia-kicker">{t(`${FOOD.places.length} 家餐厅，按场合找，不打分`, `${FOOD.places.length} places by occasion, no scores`)}</p><BilingualTitle as="h2" zh="屯里食堂" en="Tron Eats" t={t} /></div>
      <a href={href('living', 'dining')} className="sb-action">{t('去食堂', 'Open Tron Eats')}<ArrowRight aria-hidden="true" /></a>
    </div>
    <DicePick t={t} />
    <nav className="hl-home-food-chips" aria-label={t('按场合找餐厅', 'Restaurants by occasion')}>{FOOD_OCCASIONS.filter(o => counts[o.id]).map(o =>
      <a key={o.id} href={href('living', 'dining') + '?o=' + o.id}>{t(o.zh, o.en)}<span>{counts[o.id]}</span></a>)}</nav>
  </div></section>;
}
