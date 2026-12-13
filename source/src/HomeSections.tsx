import React, { useState } from 'react';
import { ArrowRight, CalendarDays, Dices, MapPin, UtensilsCrossed, X } from 'lucide-react';
import EVENTS from './events-and-markets.json';
import FOOD from './data/food-guide.json';
import { BilingualTitle, chineseCardName } from './BilingualTitle';
import { href } from './site-routes.mjs';
import { chineseDate, englishDate } from './agenda-dates';
import { displayPrice, priceTone } from './weekend-status';
import { nzToday } from './cord-picks';
import { FOOD_OCCASIONS, occasionCounts, pickRandom, placesFor, reasonFor } from './food-guide.mjs';
import { CopyAddress } from './CardBits';
import { LookupTool } from './LookupTool';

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
  // Frank 2026-12-13: events running 3+ days this week (exhibitions, Christmas trees, ice rink) go last,
  // so one-off events show first.
  const ongoing = (e: Event) => Number(e.dates.length >= 3);
  return [...pool].sort((a, b) => ongoing(a) - ongoing(b) || next(a).localeCompare(next(b)) || a.id.localeCompare(b.id)).slice(0, limit);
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

type FoodPlace = typeof FOOD.places[number];
/** Homepage 屯里食堂, Frank's 2026-12-10 design (style one): a dashed dice card on the left, the picked
 *  restaurant pops up in place across the other two columns, occasion chips below narrow the draw. */
export function HomeFood({ t }: { t: T }) {
  const counts = occasionCounts(FOOD.places) as Record<string, number>;
  const occasions = FOOD_OCCASIONS.filter(o => counts[o.id]);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [picked, setPicked] = useState<FoodPlace | null>(null);
  const [spin, setSpin] = useState(0);
  const total = FOOD.places.length;
  const label = (id: string) => { const o = FOOD_OCCASIONS.find(x => x.id === id); return o ? t(o.zh, o.en) : id; };
  const roll = (occ = occasion) => {
    const pool = (occ ? placesFor(FOOD.places, occ) : FOOD.places) as FoodPlace[];
    const next = pickRandom(pool.length ? pool : FOOD.places, picked?.id) as FoodPlace | null;
    if (next) { setPicked(next); setSpin(n => n + 1); }
  };
  const choose = (id: string) => {
    if (occasion === id) { setOccasion(null); if (picked) roll(null); return; }
    setOccasion(id); roll(id);
  };
  const suburbs = [...new Set(FOOD.places.map(p => p.suburb))].slice(0, 3).join('、');
  const why = picked ? (occasion ? reasonFor(picked, occasion) : null) || picked.occasions[0] : null;
  const occ = occasion ? occasions.find(o => o.id === occasion) : null;
  return <section className="hl-home-band hl-home-food" aria-label={t('屯里食堂', 'Tron Eats')} data-testid="home-food"><div className="sb-container">
    <div className="v25g-common-heading hl-home-heading">
      <div><p className="ia-kicker">{t(`${total} 家餐厅，按场合找，不打分`, `${total} places by occasion, no scores`)}</p><BilingualTitle as="h2" zh="屯里食堂" en="Tron Eats" t={t} /></div>
      <a href={href('living', 'dining')} className="sb-action">{t('去食堂', 'Open Tron Eats')}<ArrowRight aria-hidden="true" /></a>
    </div>
    <div className="hl-eats-grid">
      <div className="hl-eats-dice">
        <div>
          <div className="hl-eats-dice-top"><span className="hl-eats-badge">{t('纠结终结器', 'Decision maker')}</span><span className="hl-eats-pool">{occ ? t(`已选：${occ.zh}`, `Picked: ${occ.en}`) : t(`全库 ${total} 家`, `All ${total}`)}</span></div>
          <h3>{t('今天没主意吃什么？', 'No idea what to eat?')}</h3>
          <p>{occ ? t(`已锁定「${occ.zh}」（${counts[occ.id]} 家），点骰子随机挑一家；再点一次标签取消。`, `Showing "${occ.en}" (${counts[occ.id]}). Roll to pick one; tap the chip again to clear.`) : t('点一下骰子帮你随机挑一家；也可以先点下方场合标签缩小范围。', 'Roll the dice for a random pick, or tap an occasion below first.')}</p>
        </div>
        <button type="button" className="hl-eats-roll" onClick={() => roll()}><Dices key={spin} className="hl-eats-die" aria-hidden="true" />{occ ? t(`摇一家「${occ.zh}」`, `Roll for "${occ.en}"`) : t('今天没主意？摇一个', 'No idea today? Roll the dice')}</button>
      </div>
      <div className="hl-eats-slot" aria-live="polite">
        {!picked ? <div className="hl-eats-empty">
          <div><span className="hl-eats-hint">{t('随机展示位', 'Your pick appears here')}</span>
            <h3>{t('点左边的骰子，餐厅卡片会在这里弹出', 'Roll the dice and a restaurant pops up here')}</h3>
            <p>{t(`收录 ${suburbs} 等地 ${total} 家餐厅，每条信息都附官网来源。`, `${total} places across ${suburbs} and more, each fact linked to its source.`)}</p></div>
          <button type="button" className="hl-eats-try" onClick={() => roll()}>{t('立即试摇一次', 'Try a roll')}<span aria-hidden="true"> 🎲</span></button>
        </div> : <article key={picked.id + spin} className="hl-eats-card">
          <div className="hl-eats-thumb" aria-hidden="true"><span className="hl-eats-pick">🎲 {occ ? t(occ.zh, occ.en) : t('全库随机', 'Any')}</span><UtensilsCrossed /><b>TRON EATS</b></div>
          <div className="hl-eats-body">
            <div className="hl-eats-head">
              <div><h3 lang="en-NZ">{picked.name}{picked.nameZh && <span lang="zh-CN"> {picked.nameZh}</span>}</h3><span className="hl-eats-area">{picked.suburb}</span>
                {picked.cuisineZh && <p className="hl-eats-cuisine">{t(picked.cuisineZh, picked.cuisineEn || picked.cuisineZh)}</p>}</div>
              <button type="button" className="hl-eats-close" onClick={() => setPicked(null)} aria-label={t('收起', 'Close')}><X aria-hidden="true" /></button>
            </div>
            {why && <p className="hl-eats-why">{t(why.whyZh, why.whyEn)}</p>}
            <div className="hl-eats-tags">{picked.occasions.slice(0, 3).map(o => <span key={o.id}>{label(o.id)}</span>)}</div>
            <div className="hl-eats-foot">
              <span className="hl-eats-addr"><MapPin aria-hidden="true" /><span>{picked.address}</span></span>
              <CopyAddress address={picked.address} t={t} />
              <button type="button" className="hl-eats-again" onClick={() => roll()}><Dices aria-hidden="true" />{t('换一家', 'Another')}</button>
            </div>
          </div>
        </article>}
      </div>
    </div>
    <div className="hl-eats-chips" role="group" aria-label={t('按场合摇', 'Roll by occasion')}>{occasions.map(o =>
      <button key={o.id} type="button" aria-pressed={occasion === o.id} onClick={() => choose(o.id)}>{t(o.zh, o.en)}<span>{counts[o.id]}</span></button>)}</div>
  </div></section>;
}
