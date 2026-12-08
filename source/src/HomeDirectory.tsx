import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Briefcase, Car, Hammer, House, MapPin, PawPrint, Phone, Plus, Truck } from 'lucide-react';
import { GOSPLIT_GO_PATH } from './gosplit-config.mjs';
import PETS from './pets-v25.json';
import { BilingualTitle } from './BilingualTitle';
import { href } from './site-routes.mjs';
import { servicesJoinHref, servicesJoinIsExternal } from './services-config';

// Homepage 便民黄页 band (Frank 2026-12-08: keep the directory and bring it to the homepage).
// Three layouts for Frank to compare; ?yp=a|b|c picks one in preview. Listings shown are the
// real, already-published pet entries; no business is invented here.
type T = (zh: string, en: string) => string;
type Cats = Record<string, string[][]>;
type Item = { id: string; name: string; zh: string; area: string; phone?: string; introZh: string; introEn: string };

const GROUPS = [
  { id: 'home', zh: '房屋维护', en: 'Home maintenance', Icon: House },
  { id: 'trades', zh: '专业工种', en: 'Skilled trades', Icon: Hammer },
  { id: 'daily', zh: '生活便民', en: 'Everyday services', Icon: Truck },
  { id: 'pets', zh: '宠物服务', en: 'Pet services', Icon: PawPrint },
  { id: 'advisors', zh: '专业顾问', en: 'Professional advice', Icon: Briefcase },
] as const;

// Pet shops are off the directory (Frank 2026-12-08); only pet services count.
const petGroups = (PETS as unknown as { id: string; zh: string; en: string; items: Item[] }[]).filter(g => g.id !== 'shops');
const PET_COUNT = petGroups.reduce((n, g) => n + g.items.length, 0);
const SAMPLE_IDS = ['newstead-boarding', 'hounds-grooming', 'waikato-after-hours', 'paws-daycare'];
const SAMPLES = SAMPLE_IDS.map(id => petGroups.flatMap(g => g.items).find(i => i.id === id)).filter(Boolean) as Item[];
const petListings = petGroups.filter(g => g.id !== 'dog-parks').flatMap(g => g.items.map(i => ({ ...i, group: g })));

function Join({ t, className = 'sb-action' }: { t: T; className?: string }) {
  const ext = servicesJoinIsExternal();
  return <a className={className} href={servicesJoinHref()} {...(ext ? { target: '_blank', rel: 'noopener' } : {})}>{t('商家免费入驻', 'List your business free')}<Plus aria-hidden="true" /></a>;
}

function Heading({ t }: { t: T }) {
  return <div className="v25g-common-heading hl-home-heading">
    <div><p className="ia-kicker">{t('找师傅、找小店、找宠物服务', 'Trades, shops and pet care')}</p><BilingualTitle as="h2" zh="便民黄页" en="Local Services" t={t} /></div>
    <a href={href('services', 'daily')} className="sb-action">{t('翻黄页', 'Open the directory')}<ArrowRight aria-hidden="true" /></a>
  </div>;
}

/** A: five category tiles. Works with zero businesses; each tile says how full it is. */
function Tiles({ t, cats }: { t: T; cats: Cats }) {
  return <>
    <div className="hl-yp-tiles">{GROUPS.map(({ id, zh, en, Icon }) => {
      const subs = id === 'pets' ? petGroups.map(g => [g.zh, g.en]) : cats[id] || [];
      const count = id === 'pets' ? PET_COUNT : 0;
      return <a key={id} className="hl-yp-tile" href={href('services', id)} data-yp-tile={id}>
        <span className="hl-yp-icon"><Icon aria-hidden="true" /></span>
        <strong>{t(zh, en)}</strong>
        <span className="hl-yp-subs">{subs.slice(0, 3).map(s => t(s[0].replace(/\s*\(.*\)$/, ''), s[1])).join(' · ')}</span>
        <span className={'hl-yp-count' + (count ? '' : ' is-open')}>{count ? t(`${count} 条`, `${count} listings`) : t('虚位以待', 'Open')}</span>
      </a>;
    })}</div>
    <div className="hl-yp-foot"><span>{t('在汉密尔顿做生意或提供服务？', 'Run a business in Hamilton?')}</span><Join t={t} /></div>
  </>;
}

/** B: business cards, like a small ad wall, one category at a time (default 生活便民, Frank 2026-12-08).
 * The last card is always the sign-up slot. */
function GoSplitTile({ t }: { t: T }) {
  // Partner listing: same facts as the GoSplit card on the Auckland travel page; clicks counted via /go/gosplit/.
  return <a className="hl-yp-card hl-yp-card-partner" href={GOSPLIT_GO_PATH} data-gosplit-link="" data-yp-card="gosplit">
    <span className="hl-yp-card-tag">{t('合作推荐 · 拼车', 'Partner · Carpool')}</span>
    <strong>{t('GoSplit 拼车', 'GoSplit carpooling')}</strong>
    <span className="hl-yp-card-intro">{t('新西兰的拼车 App，支持中文。顺路一起坐车、分摊油费，有汉密尔顿 ⇄ 奥克兰的线路。', 'A NZ carpooling app in Chinese and English. Share a ride and the fuel cost; Hamilton ⇄ Auckland trips are on it.')}</span>
    <span className="hl-home-event-meta"><Car aria-hidden="true" />{t('网页版和 App 都能用', 'Web and app')}</span>
    <span className="hl-yp-card-go">{t('打开 GoSplit', 'Open GoSplit')}<ArrowUpRight aria-hidden="true" /></span>
  </a>;
}
function JoinCard({ t, empty }: { t: T; empty?: boolean }) {
  return <div className="hl-yp-card hl-yp-card-join"><strong>{t('你的店，可以放这里', 'Your business here')}</strong><span className="hl-yp-card-intro">{empty ? t('这一类还没有商家。免费登记，核实后上线。', 'No listings here yet. Free to list; we check details first.') : t('免费登记，核实后上线。', 'Free to list. We check details before it goes up.')}</span><Join t={t} className="hl-feature-cta" /></div>;
}
function Cards({ t }: { t: T }) {
  const [tab, setTab] = useState('daily');
  return <>
    <div className="hl-home-food-chips hl-yp-chips" role="tablist" aria-label={t('黄页分类', 'Directory categories')}>{GROUPS.map(g =>
      <button key={g.id} type="button" role="tab" aria-selected={tab === g.id} className={tab === g.id ? 'is-on' : ''} onClick={() => setTab(g.id)} data-yp-tab={g.id}>{t(g.zh, g.en)}{g.id === 'pets' && <span>{PET_COUNT}</span>}</button>)}</div>
    <div className="hl-yp-cards" role="tabpanel">
      {tab === 'daily' && <GoSplitTile t={t} />}
      {tab === 'pets' && SAMPLES.map(item => <a key={item.id} className="hl-yp-card" href={href('services', 'pets')} data-yp-card={item.id}>
        <span className="hl-yp-card-tag">{t(item.zh, 'Pet services')}</span>
        <strong>{item.name}</strong>
        <span className="hl-yp-card-intro">{t(item.introZh, item.introEn)}</span>
        <span className="hl-home-event-meta"><MapPin aria-hidden="true" />{item.area.split(',')[0]}</span>
        {item.phone && <span className="hl-home-event-meta"><Phone aria-hidden="true" />{item.phone}</span>}
      </a>)}
      <JoinCard t={t} empty={tab !== 'daily' && tab !== 'pets'} />
    </div>
    <p className="hl-home-more"><a href={href('services', tab)}>{t('看这一类的全部', 'See this category')}<ArrowRight aria-hidden="true" /></a></p>
  </>;
}

/** C: a phone-book list. Pick a category on the left, read the entries on the right. */
function Book({ t, cats }: { t: T; cats: Cats }) {
  const [tab, setTab] = useState('pets');
  const subs = cats[tab] || [];
  return <div className="hl-yp-book">
    <div className="hl-yp-book-tabs" role="tablist" aria-label={t('黄页分类', 'Directory categories')}>{GROUPS.map(({ id, zh, en, Icon }) =>
      <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => setTab(id)}><Icon aria-hidden="true" />{t(zh, en)}</button>)}</div>
    <div className="hl-yp-book-list" role="tabpanel">
      {tab === 'pets'
        ? petListings.slice(0, 6).map(i => <a key={i.id} className="hl-yp-row" href={href('services', 'pets')}>
          <span className="hl-yp-row-name"><strong>{i.name}</strong><small>{t(i.zh, i.group.en)} · {i.area.split(',')[0]}</small></span>
          {i.phone ? <span className="hl-yp-row-phone"><Phone aria-hidden="true" />{i.phone}</span> : <span className="hl-yp-row-phone" />}
        </a>)
        : subs.map(s => <div key={s[1]} className="hl-yp-row is-empty"><span className="hl-yp-row-name"><strong>{t(s[0], s[1])}</strong><small>{t('还没有商家', 'No listings yet')}</small></span><Join t={t} className="hl-yp-row-join" /></div>)}
      <a className="hl-yp-book-more" href={href('services', tab)}>{tab === 'pets' ? t(`看全部 ${PET_COUNT} 条`, `See all ${PET_COUNT}`) : t('打开这一类', 'Open this category')}<ArrowRight aria-hidden="true" /></a>
    </div>
  </div>;
}

export function homeDirectoryVariant(): 'a' | 'b' | 'c' {
  if (typeof location === 'undefined') return 'b';
  const v = new URLSearchParams(location.search).get('yp');
  return v === 'a' || v === 'c' ? v : 'b';
}

export function HomeDirectory({ t, cats }: { t: T; cats: Cats }) {
  const v = homeDirectoryVariant();
  return <section className={'hl-home-band hl-home-yp hl-yp-' + v} aria-label={t('便民黄页', 'Local Services')} data-testid="home-directory"><div className="sb-container">
    <Heading t={t} />
    {v === 'a' ? <Tiles t={t} cats={cats} /> : v === 'b' ? <Cards t={t} /> : <Book t={t} cats={cats} />}
  </div></section>;
}
