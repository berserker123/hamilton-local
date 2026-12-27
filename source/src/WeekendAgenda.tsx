import { BilingualTitle } from './BilingualTitle';
import { RegionFilter } from './RegionFilter';
import React, { useState } from 'react';
import { ArrowUpRight, MapPin } from 'lucide-react';
import DATA from './events-and-markets.json';
import { AGENDA } from './agenda-data';
import { chineseDate, englishDate } from './agenda-dates';
import { eventLinkLabel } from './event-links.mjs';
import { marketDayEn, marketHoursEn } from './market-days.mjs';
import { displayPrice, priceTone } from './weekend-status';

type T = (zh: string, en: string) => string;
type Event = typeof DATA.events_this_week[number];
type Market = typeof DATA.markets.already_on_site[number] | typeof DATA.markets.hamilton_new[number] | typeof DATA.markets.waikato_other[number];
const regions = [
  { id: 'Hamilton', zh: '汉密尔顿', en: 'Hamilton' },
  { id: 'Cambridge', zh: '剑桥', en: 'Cambridge' },
  { id: 'Raglan', zh: '拉格伦', en: 'Raglan' },
  { id: 'other', zh: '其他怀卡托', en: 'Elsewhere in Waikato' },
];
const regionOf = (town: string) => ['Hamilton', 'Cambridge', 'Raglan'].includes(town) ? town : 'other';
const marketItems = AGENDA.markets;
const picks = AGENDA.picks;
const festivals = AGENDA.festivals.map(item => 'dates' in item ? item : {
  ...item, dates: [] as string[], time: item.hours, price_zh: '费用待确认', price_en: 'Price unconfirmed',
});
export { chineseDate };
const agendaDate = (date: string, t: T) => t(chineseDate(date), englishDate(date));
function Sources({ item, t }: { item: { source_url: string; source_kind?: string; also?: string[] }; t: T }) {
  const label = eventLinkLabel(item);
  const urls = [item.source_url];
  return <div className="wa-sources caption-4">{urls.map((url, i) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={t(label.zh, label.en) + (url.includes('facebook.com') ? ' Facebook' : '')} className="wa-source">{url.includes('openfoodnetwork.nz') ? t('来源待确认', 'Source unconfirmed') : i === 0 ? t(label.zh, label.en) : url.includes('facebook.com') ? 'Facebook' : t(`来源 ${i + 1}`, `Source ${i + 1}`)}<ArrowUpRight aria-hidden="true" /></a>)}</div>;
}
function eventNotes(item: Event) {
  const notes: string[] = [];
  if (item.time.startsWith('待确认')) notes.push(item.time);
  if ('time_note_zh' in item && item.time_note_zh && item.time.startsWith('待确认')) notes.push(String(item.time_note_zh));
  if ('notes_zh' in item && item.notes_zh && (item.id === 'cambridge-art-trail' || item.id.startsWith('pixel-'))) notes.push(String(item.notes_zh));
  return notes;
}
function eventClosed(item: Event) {
  return priceTone(item.price_zh, item.price_en) === 'is-faded';
}
const TIME_ZH: ReadonlyArray<readonly [string, string]> = [
  ['Wed\u2013Fri', '周三至周五'],
  ['Daily', '每天'],
  ['Mon', '周一'],
  ['Tue', '周二'],
  ['Wed', '周三'],
  ['Thu', '周四'],
  ['Fri', '周五'],
  ['Sat', '周六'],
  ['Sun', '周日'],
  [' & ', '、'],
];
export function eventTimeLabel(time: string, t: T) {
  if (t('中', 'en') === 'en') return time;
  return TIME_ZH.reduce((text, [from, to]) => text.replaceAll(from, to), time);
}
function EventRow({ item, t }: { item: Event; t: T }) {
  const multi = item.dates.length > 1;
  const notes = eventNotes(item);
  const timeUnconfirmed = !multi && item.time.startsWith('待确认');
  const when = multi
    ? `${agendaDate(item.dates[0], t)} – ${agendaDate(item.dates.at(-1)!, t)}`
    : (timeUnconfirmed ? t('时间待确认', 'Time unconfirmed') : eventTimeLabel(item.time, t));
  const price = displayPrice(item.price_zh, item.price_en);
  return <article className="wa-row wa-event" data-event-id={item.id} data-past={eventClosed(item) ? 'true' : undefined}>
    <p className={'wa-time wa-event-time caption-4' + (timeUnconfirmed ? ' is-tbc' : '')}>{when}</p>
    <div className="wa-main wa-event-copy">
      <BilingualTitle as="h4" className="title-3 wa-event-title" zh={item.title_zh} en={item.title_en} t={t} />
      <p className="wa-venue caption-4"><MapPin aria-hidden="true" /><span>{t(item.venue, item.venue)}{regionOf(item.town) === 'other' ? ` · ${item.town}` : ''}</span></p>
      {multi && <p className="wa-hours caption-4">{eventTimeLabel(item.time, t)}</p>}
      {notes.length > 0 && t('中', 'en') !== 'en' && <div className="wa-event-note">{notes.map(note => <p key={note} className="caption-5">{note}</p>)}</div>}
    </div>
    <div className="wa-tail wa-event-side">
      <p className={'wa-price caption-4 ' + priceTone(item.price_zh, item.price_en)}>{t(price.zh, price.en)}</p>
      <Sources item={item} t={t} />
    </div>
  </article>;
}
function marketPublicNote(item: Market, t: T) {
  if (!('note_zh' in item) || !item.note_zh) return null;
  if (t('中', 'en') === 'en' && !('note_en' in item && item.note_en)) return null;
  if (item.id === 'cambridge-trash-n-treasure') return <p className="wa-caution caption-5">{item.note_zh}</p>;
  if (item.id === 'hamilton-farmers-market') return <p className="wa-caution caption-5">{t(item.note_zh, 'note_en' in item && item.note_en ? String(item.note_en) : item.note_zh)}</p>;
  return null;
}
function MarketRow({ item, t }: { item: Market; t: T }) {
  const day = t(item.day.replace('Every Sunday', '每周日').replace('2026-10-02', '10月2日'), marketDayEn(item.day));
  const past = ['cambridge-trash-n-treasure'].includes(item.id);
  const priced = DATA.events_this_week.find(event => event.town === item.town && event.title_zh === item.title_zh);
  const raw = 'price_zh' in item ? { zh: item.price_zh!, en: item.price_en! } : priced ? { zh: priced.price_zh, en: priced.price_en } : { zh: '费用待确认', en: 'Price unconfirmed' };
  const price = displayPrice(raw.zh, raw.en);
  const tone = priceTone(raw.zh, raw.en, past);
  return <article className="wa-row" data-weekend-market-id={item.id}>
    <div className={'wa-time caption-4' + (item.hours.startsWith('待确认') ? ' is-tbc' : '')}><span>{item.hours.startsWith('待确认') ? t('时间待确认', 'Time unconfirmed') : t(item.hours, marketHoursEn(item.hours))}</span></div>
    <div className="wa-main"><BilingualTitle as="h4" className="title-3" zh={item.title_zh} en={item.title_en} t={t} /><p className={'wa-hours caption-4' + (past ? ' wa-caution' : '')}>{past ? t('本周无场次 · ', 'No session this week · ') : ''}{day}</p><p className="wa-venue caption-4"><MapPin aria-hidden="true" /><span>{t(item.venue, item.venue)}{regionOf(item.town)==='other'?` · ${item.town}`:''}</span></p>{item.hours.startsWith('待确认') && t('中', 'en') !== 'en' && <p className="wa-caution caption-5">{item.hours}</p>}{marketPublicNote(item, t)}</div>
    <div className="wa-tail"><p className={'wa-price caption-4 ' + tone}>{t(price.zh, price.en)}</p><Sources item={item} t={t} /></div>
  </article>;
}
function EventGroups({ items, t }: { items: Event[]; t: T }) {
  const days = [...new Set(items.filter(e => e.dates.length === 1).map(e => e.dates[0]))].sort();
  const continuous = items.filter(e => e.dates.length > 1).sort((a,b)=>a.dates[0].localeCompare(b.dates[0]));
  const groups = [...days.map(day=>({key:day, label:agendaDate(day, t), items:items.filter(e=>e.dates.length===1 && e.dates[0]===day).sort((a,b)=>a.time.localeCompare(b.time))})), ...(continuous.length?[{key:'ongoing',label:t('多日活动', 'Across several days'),items:continuous}]:[])];
  const undated=items.filter(e=>!e.dates.length);
  if(undated.length)groups.push({key:'unconfirmed',label:t('日期待确认','Dates unconfirmed'),items:undated});
  return <>{groups.map(group=><section key={group.key} className="wa-day" data-agenda-day={group.key} aria-label={group.label}><h3 className="wa-day-label caption-3">{group.key==='unconfirmed' ? group.label : group.key==='ongoing' ? <><span>{t('多日活动', 'Several days')}</span><small className="caption-5">{t('各项日期见下', 'See each date range')}</small></> : <time dateTime={group.key}>{group.label}</time>}</h3><div className="wa-day-rows">{group.items.map(item=><EventRow key={item.id} item={item} t={t}/>)}</div></section>)}</>;
}
export function WeekendAgenda({ mode, t }: { mode: 'picks' | 'markets' | 'festivals'; t: T }) {
  const [selection, setSelection] = useState('Hamilton');
  const items = mode==='picks' ? picks : mode==='festivals' ? festivals : marketItems;
  const available = regions.filter(region=>items.some(item=>regionOf(item.town)===region.id));
  const active = selection==='all' || available.some(r=>r.id===selection) ? selection : available[0]?.id || 'all';
  const shown = active==='all' ? available : available.filter(r=>r.id===active);
  return <div className="wa" data-agenda-mode={mode}>
    <div className="wa-heading"><div><p className="caption-4 wa-eyebrow">{t(mode==='picks'?'活动日历':mode==='festivals'?'节日活动':'周末集市',mode==='picks'?'Events Calendar':mode==='festivals'?'Festivals':'Weekend markets')}</p><h2 className="heading-4" data-week-label>{t(DATA.week_label_zh, DATA.week_label_en)}</h2>{t('中', 'en') !== 'en' && <p className="caption-5 wa-muted" lang="en-NZ">{DATA.week_label_en}</p>}</div><span className="wa-total caption-4">{items.length} {t(mode!=='markets'?'项活动':'个集市',mode!=='markets'?'events':'markets')}</span></div>
    <RegionFilter label={t('按地区筛选', 'Filter by region')} moreLabel={t('更多地区', 'More areas')} attrName="data-region" value={active} onChange={setSelection} options={[{id:'all',zh:'全部',en:'All'},...available].map(region => ({ id: region.id, label: t(region.zh, region.en), count: region.id === 'all' ? items.length : items.filter(item => regionOf(item.town) === region.id).length }))} />
    <div id={`agenda-${mode}`} className="wa-results" key={`${mode}-${active}`}>
      {shown.map(region=><section className="wa-region" data-region-group={region.id} key={region.id} aria-labelledby={`region-${mode}-${region.id}`}>
        <div className="wa-region-heading"><p className="wa-region-kicker caption-5" role="status">{t(active==='all'?'按地区浏览全部条目':'已按地区筛选',active==='all'?'Showing all regions':'Filtered by region')} · {t(mode!=='markets'?'新西兰当地时间':'定期集市与本周单场',mode!=='markets'?'New Zealand local time':'Recurring markets and dated listings')}</p><div className="wa-region-bar"><div className="wa-region-names"><h2 className="heading-5" id={`region-${mode}-${region.id}`} lang={t('中','en')==='en'?'en-NZ':'zh-CN'}>{t('中','en')==='en'?region.en:region.zh}</h2>{t('中','en')!=='en' && <p className="ia-secondary-name" lang="en-NZ">{region.en}</p>}</div><span className="wa-region-count caption-4">{items.filter(i=>regionOf(i.town)===region.id).length} {t('项', 'listings')}</span></div></div>
        {mode!=='markets'?<EventGroups items={(mode==='festivals'?festivals:picks).filter(i=>regionOf(i.town)===region.id)} t={t}/>:<div className="wa-market-rows">{marketItems.filter(i=>regionOf(i.town)===region.id).map(item=><MarketRow key={item.id} item={item} t={t}/>)}</div>}
      </section>)}
    </div>
    <p className="wa-footnote caption-5">{t(mode!=='markets'?'多日活动仅列一次，日期范围随项保留。费用、报名与取消安排请查看来源；待确认信息未作推定。':'保留定期集市资料；本周已过的场次已注明，非全部在本周举行。费用与开放安排以来源为准。',mode!=='markets'?'Multi-day events appear once, with their date ranges. Check sources for prices, bookings and cancellations; unknown details remain unconfirmed.':'Recurring market directory. Past sessions are labelled and not all markets run this week. Check sources for current arrangements.')}</p>
  </div>;
}
