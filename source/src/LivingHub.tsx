import React from 'react';
import { ArrowRight, BedDouble, Cherry, Gift, MapPinned, Newspaper, ShoppingBasket, Trees, UtensilsCrossed } from 'lucide-react';
import FOOD from './data/food-guide.json';
import STAYS from './stays-v25.json';
import UPICK from './upick-v25.json';
import { SUPERMARKETS } from './local-data';
import { FOOD_OCCASIONS, occasionCounts } from './food-guide.mjs';
import { DicePick } from './FoodGuide';
import { BilingualTitle } from './BilingualTitle';
import { placeNames } from './place-names';
import { href } from './site-routes.mjs';
import { talkHref } from './river-talk.mjs';
import { showFestive } from './festive-window.mjs';

type T = (zh: string, en: string) => string;
type Place = { free?: boolean };

/** Pick-your-own runs roughly mid-October to April in the farm data (strawberries from late October,
 *  blueberries and flowers to April), so the overview shows the seasonal strip in that window only. */
export function upickInSeason(now = new Date()) {
  const nz = new Date(now.toLocaleString('en-US', { timeZone: 'Pacific/Auckland' }));
  const m = nz.getMonth() + 1, d = nz.getDate();
  return (m === 10 && d >= 15) || m >= 11 || m <= 4;
}

const count = (list: { introZh: string }[], word: string) => list.filter(item => item.introZh.includes(word)).length;

/** 本地生活 overview (Frank 2026-12-09, from his redesign): Tron Eats leads, grocers and outings
 *  side by side, stays as a strip, then small links to the pages that left the tab bar. Every number
 *  is counted from the data files. */
export function LivingHub({ t, places, lang }: { t: T; places: Place[]; lang: 'zh' | 'en' }) {
  const foodCounts = occasionCounts(FOOD.places) as Record<string, number>;
  const occasions = FOOD_OCCASIONS.filter(o => foodCounts[o.id]).sort((a, b) => foodCounts[b.id] - foodCounts[a.id]).slice(0, 5);
  const checked = SUPERMARKETS.filter(s => s.verificationStatus === 'verified').length;
  const suburbs = [...new Set(SUPERMARKETS.flatMap(s => s.suburb.split(/\s*\/\s*/)))];
  const free = places.filter(p => p.free).length;
  const kitchen = count(STAYS, '厨房'), hospital = count(STAYS, '医院'), base = count(STAYS, 'The Base');
  const fruits = [...new Set(UPICK.map(f => f.fruitZh.split(/[、（(]/)[0].replace('有机', '')))].slice(0, 3);
  const season = upickInSeason();
  const festive = typeof location === 'undefined' ? showFestive() : showFestive({ search: location.search, hostname: location.hostname });
  const more = [
    { href: talkHref(), icon: <Newspaper />, zh: '屯里二三事', en: 'Tron Talk', noteZh: '本地专题和实用攻略', noteEn: 'Local guides and how-tos' },
    ...(festive ? [{ href: href('living', 'festive'), icon: <Gift />, zh: '圣诞好价', en: 'Festive deals', noteZh: '当季折扣，对照平时价', noteEn: 'Seasonal offers against usual prices' }] : []),
    ...(!season ? [{ href: href('living', 'upick'), icon: <Cherry />, zh: '季节采摘', en: 'U-Pick farms', noteZh: `${UPICK.length} 家果园和花田`, noteEn: `${UPICK.length} farms and flower fields` }] : []),
    { href: href('living', 'travel'), icon: <MapPinned />, zh: '出行', en: 'Getting around', noteZh: '去奥克兰、机场和周边', noteEn: 'Auckland, the airport and nearby' },
  ];
  return <section className="hl-hub" data-testid="living-hub">
    <div className="hl-hub-head"><BilingualTitle as="h2" zh="本地生活" en="Local Living" t={t} /><p>{t('从一日三餐、日常采买，到出门走走、亲友来访。', 'From meals and the weekly shop to a walk outside and visiting family.')}</p></div>

    {season && <a className="hl-hub-season" href={href('living', 'upick')} data-testid="hub-season">
      <span className="hl-hub-season-pill">{t('当季推荐', 'In season')}</span>
      <span className="hl-hub-season-text"><strong>{t('季节采摘：', 'Pick your own: ')}</strong>{t(`${UPICK.length} 家果园和花田，${fruits.join('、')}等；出发前请先确认开放。`, `${UPICK.length} farms and flower fields. Check opening before you go.`)}</span>
      <span className="hl-hub-season-go">{t('看果园', 'See farms')}<ArrowRight aria-hidden="true" /></span>
    </a>}

    <div className="hl-hub-grid">
      <article className="hl-hub-card hl-hub-eats">
        <div className="hl-hub-eats-top">
          <div className="hl-hub-eats-copy">
            <span className="hl-hub-tag hl-hub-tag--eats"><UtensilsCrossed aria-hidden="true" />{t('吃喝 · 最常用', 'Food · Most used')}</span>
            <h3>{t(`屯里食堂 · ${FOOD.places.length} 家餐厅按场合找`, `Tron Eats · ${FOOD.places.length} places by occasion`)}</h3>
            <p>{t('不打分，直接按今天跟谁吃、怎么吃来挑。', 'No scores. Pick by who you are eating with and how.')}</p>
          </div>
          <a className="hl-hub-primary" href={href('living', 'dining')}>{t(`浏览全部 ${FOOD.places.length} 家`, `Browse all ${FOOD.places.length}`)}<ArrowRight aria-hidden="true" /></a>
        </div>
        <div className="hl-hub-eats-chips">
          <DicePick t={t} />
          <nav className="hl-home-food-chips" aria-label={t('按场合找餐厅', 'Restaurants by occasion')}>{occasions.map(o => <a key={o.id} href={href('living', 'dining') + '?o=' + o.id}>{t(o.zh, o.en)}<span>{foodCounts[o.id]}</span></a>)}</nav>
        </div>
      </article>

      <a className="hl-hub-card hl-hub-link hl-hub-grocers" href={href('living', 'grocers')}>
        <span className="hl-hub-card-top"><span className="hl-hub-icon"><ShoppingBasket aria-hidden="true" /></span><span className="hl-hub-count">{t(`${SUPERMARKETS.length} 家门店 · ${checked} 家已核对`, `${SUPERMARKETS.length} stores · ${checked} checked`)}</span></span>
        <span className="hl-hub-title">{t('亚超与杂货', 'Asian grocers')}</span>
        <span className="hl-hub-text">{t('按区域查营业时间和主营，一键复制地址去买菜。', 'Hours and what each store stocks, by suburb, with one-tap address copy.')}</span>
        <span className="hl-hub-foot"><span>{suburbs.slice(0, 4).map(s => placeNames(s, lang)).join(' · ')}</span><span className="hl-hub-go">{t('查门店', 'Browse')}<ArrowRight aria-hidden="true" /></span></span>
      </a>

      <a className="hl-hub-card hl-hub-link hl-hub-places" href={href('living', 'places')}>
        <span className="hl-hub-card-top"><span className="hl-hub-icon"><Trees aria-hidden="true" /></span><span className="hl-hub-count">{t(`${places.length} 个去处`, `${places.length} places`)}</span></span>
        <span className="hl-hub-title">{t('日常好去处', 'Everyday outings')}</span>
        <span className="hl-hub-text">{t('公园、湖边、步道和周边短途，找一处适合今天出门的地方。', 'Parks, lakes, walks and short trips nearby for a day outside.')}</span>
        <span className="hl-hub-foot"><span>{t(`其中 ${free} 个免费`, `${free} are free`)}</span><span className="hl-hub-go">{t('找去处', 'Explore')}<ArrowRight aria-hidden="true" /></span></span>
      </a>

      <a className="hl-hub-card hl-hub-link hl-hub-stays" href={href('living', 'stays')}>
        <span className="hl-hub-icon"><BedDouble aria-hidden="true" /></span>
        <span className="hl-hub-stays-copy">
          <span className="hl-hub-title">{t('亲友来访住哪里', 'Where visiting family can stay')}<span className="hl-hub-count">{t(`${STAYS.length} 家`, `${STAYS.length} stays`)}</span></span>
          <span className="hl-hub-text">{t(`给爸妈、朋友订房时参考：带厨房 ${kitchen} 家 · 邻近医院 ${hospital} 家 · 靠近 The Base ${base} 家。`, `For booking parents or friends: ${kitchen} with kitchens · ${hospital} near the hospital · ${base} near The Base.`)}</span>
        </span>
        <span className="hl-hub-go">{t('看住宿', 'See stays')}<ArrowRight aria-hidden="true" /></span>
      </a>
    </div>

    <nav className="hl-hub-more" aria-label={t('更多', 'More')}>
      {more.map(item => <a key={item.href} href={item.href}><span className="hl-hub-more-icon" aria-hidden="true">{item.icon}</span><span><strong>{t(item.zh, item.en)}</strong><small>{t(item.noteZh, item.noteEn)}</small></span><ArrowRight aria-hidden="true" /></a>)}
    </nav>
  </section>;
}
