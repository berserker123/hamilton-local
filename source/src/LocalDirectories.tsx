import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BedDouble, Cherry, Info, MapPin, PawPrint, X } from 'lucide-react';
import { FeedbackLink } from './Feedback';
import STAYS from './stays-v25.json';
import { CopyAddress, openCardOnClick, stayScenes } from './CardBits';
import PETS from './pets-v25.json';
import UPICK from './upick-v25.json';
import { CardKind } from './card-style';
import { PhotoFlip } from './PhotoFlip';
import { PhotoPlaceholderCaption } from './PhotoPlaceholderCaption';

import { BilingualTitle, DirectoryHeading } from './BilingualTitle';
import { href } from './site-routes.mjs';

type T = (zh: string, en: string) => string;
// Rename this one constant to update both navigation and page headings.
export const PETS_NAME = { zh: '宠物指南', en: 'Pet Guide' };
type PhotoFields = { photo?: string; photoAlt?: string; photoCredit?: string; photoLicense?: string; photoLicenseUrl?: string; photoSource?: string };
type Item = PhotoFields & { id: string; name: string; zh: string; area: string; address: string; introZh: string; introEn: string; url: string; phone?: string; mobile?: string; fruitZh?: string; fruitEn?: string; seasonZh?: string; seasonEn?: string };
export const STAY_PHOTOS = (STAYS as Item[]).filter(item => item.photo);
export function DirectoryPhoto({ item, title, t }: { item: PhotoFields; title: string; t: T }) {
  return item.photo ? <PhotoFlip src={'./photos/' + item.photo} alt={item.photoAlt || title} author={item.photoCredit} license={item.photoLicense} licenseUrl={item.photoLicenseUrl} sourceUrl={item.photoSource} showLabel={t('查看照片作者与授权', 'Show photo credit')} hideLabel={t('翻回照片', 'Show photo')} authorLabel={t('作者', 'Author')} licenseLabel={t('授权', 'Licence')} sourceLabel={t('原图与出处', 'Original photograph')} /> : <div className="ia-photo-pending"><BedDouble aria-hidden="true" /><span className="caption-5">{t('实景照片待补充', 'Location photo pending')}</span></div>;
}
export function DirectoryPhotoCredit({ item, t }: { item: PhotoFields; t: T }) {
  return item.photo ? <figcaption className="ia-detail-credit">{t('照片', 'Photo')} · {item.photoCredit} · <a href={item.photoLicenseUrl} target="_blank" rel="noopener noreferrer">{item.photoLicense}</a> · <a href={item.photoSource} target="_blank" rel="noopener noreferrer">{t('原图与出处', 'Original photograph')}</a><span> · {t('缩放并转换为 WebP；卡片按比例裁剪。', 'Resized and converted to WebP; cropped to fit the card.')}</span></figcaption> : null;
}
function StayDetail({ item, t, close }: { item: Item; t: T; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const dialog = ref.current!;
    const old = document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; dialog.close(); opener.current?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark ia-stay-detail" aria-labelledby="stay-detail-title" onCancel={e => { e.preventDefault(); close(); }}><div className="sb-modal-heading"><h2 id="stay-detail-title">{t(item.zh, item.name)}</h2><button autoFocus className="sb-action" aria-label={t('关闭', 'Close')} onClick={close}><X /></button></div><p className="ia-secondary-name">{item.name}</p>{item.photo && <figure className="ia-detail-photo"><img src={'./photos/' + item.photo} alt={item.photoAlt || item.name} /></figure>}<p>{t(item.introZh, item.introEn)}</p>{item.phone && <p><a href={"tel:" + item.phone.replace(/\s/g, "")}>{item.phone}</a>{item.mobile && <> · <a href={"tel:" + item.mobile.replace(/\s/g, "")}>{item.mobile}</a></>}</p>}<p className="sb-icon-line"><MapPin aria-hidden="true" />{item.address}</p><a className="sb-action" href={item.url} target="_blank" rel="noopener noreferrer">{t('住宿详情与预订', 'Property details & booking')}<ArrowUpRight aria-hidden="true" /></a><FeedbackLink section={item.name} /></dialog>;
}
export function DirectoryCard({ item, t, label, labelOnly, classic, kind, icon, placeholderIndex, children, onDetails }: { item: Item; t: T; label?: string; labelOnly?: boolean; classic?: boolean; official?: boolean; kind: CardKind; icon?: typeof Cherry; placeholderIndex?: number; children?: React.ReactNode; onDetails?: () => void }) {
  const chinese = t('中', 'en') !== 'en';
  const Icon = icon || (kind === 'stay' ? BedDouble : kind === 'pet' ? PawPrint : Cherry);
  const pill = label ? (labelOnly ? label : `${label} · ${item.area}`) : item.area;
  const mapHref = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item.name + ' ' + item.address);
  const scenes = kind === 'stay' ? stayScenes(item.introZh, t) : [];
  const open = () => { if (onDetails) onDetails(); else if (item.url) window.open(item.url, '_blank', 'noopener'); };
  return <article className="hl-spot hl-spot-tap" data-directory-id={item.id} data-card-kind={kind} onClick={openCardOnClick(open)}>
    <div className="hl-spot-media">
      {item.photo ? <img src={'./photos/' + item.photo} alt={item.photoAlt || item.name} /> : <div className="hl-spot-fallback" aria-hidden="true"><Icon /><PhotoPlaceholderCaption id={item.id} index={placeholderIndex} t={t} /></div>}
      <span className="hl-spot-pill">{pill}</span>
      {onDetails ? <button type="button" className="hl-spot-info" aria-label={kind === 'stay' ? t('查看住宿详情', 'View stay details') : t('查看来源与详情', 'View source and details')} onClick={() => onDetails()}><Info aria-hidden="true" /></button> : <a className="hl-spot-info" href={item.url} target="_blank" rel="noopener noreferrer" aria-label={t('查看来源', 'View source')}><Info aria-hidden="true" /></a>}
    </div>
    <div className="hl-spot-body">
      <h3 lang={chinese ? 'zh-CN' : 'en-NZ'}>{chinese ? item.zh : item.name}</h3>
      <p className="hl-spot-en" lang={chinese ? 'en-NZ' : 'zh-CN'}>{chinese ? item.name : item.zh}</p>
      <p className="hl-spot-copy">{t(item.introZh, item.introEn)}</p>
      {children}
      {item.phone && <p className="hl-spot-phone"><a href={'tel:' + item.phone.replace(/\s/g, '')}>{item.phone}</a></p>}
      {scenes.length > 0 && <div className="hl-spot-scenes">{scenes.slice(0, 2).map(x => <span key={x}>{x}</span>)}{scenes.length > 2 && <em>+{scenes.length - 2}</em>}</div>}
      <div className="hl-spot-foot">
        {classic
          ? <a className="hl-spot-address" href={mapHref} target="_blank" rel="noopener noreferrer" aria-label={t('地图 / 导航', 'Map / Directions')}><MapPin aria-hidden="true" /><span>{item.address}</span></a>
          : <p className="hl-spot-address"><MapPin aria-hidden="true" /><span>{item.address}</span></p>}
        {!classic && <a className="hl-spot-icon" href={mapHref} target="_blank" rel="noopener noreferrer" aria-label={t('地图 / 导航', 'Map / Directions')}><MapPin aria-hidden="true" /></a>}
        <CopyAddress address={item.address} t={t} />
        {onDetails ? <button type="button" className="hl-spot-cta hl-sr-only" onClick={() => onDetails()}>{t('查看详情', 'View details')}</button> : <a className="hl-spot-cta hl-sr-only" href={item.url} target="_blank" rel="noopener noreferrer">{t('查看详情', 'View details')}</a>}
      </div>
      <FeedbackLink section={item.name} />
    </div>
  </article>;
}
export function Stays({ t }: { t: T }) {
  const [selected, setSelected] = useState<Item | null>(null);
  const [filter, setFilter] = useState('all');
  // Frank 2026-12-09: quick filters from each stay's own description.
  const FILTERS: [string, string, string, string | null][] = [['all', '全部', 'All', null], ['kitchen', '带厨房', 'Kitchen', '厨房'], ['hospital', '邻近医院', 'Near hospital', '医院'], ['base', '靠近 The Base', 'Near The Base', 'The Base']];
  const word = FILTERS.find(f => f[0] === filter)?.[3];
  const shown = word ? STAYS.filter(s => s.introZh.includes(word)) : STAYS;
  return <section id="stays" className="v25-directory"><div className="v25-directory-heading"><BilingualTitle as="h2" zh={`亲友住宿 · ${STAYS.length} 家`} en={`Family stays · ${STAYS.length}`} t={t} /><p>{t('按区域找一处落脚点，房型、价格与空房请查看住宿页面。', 'Find a place to stay by area. Check the property page for rooms, prices and availability.')}</p></div><div className="hl-filter-chips" role="group" aria-label={t('筛选住宿', 'Filter stays')}>{FILTERS.map(([id, zh, en, w]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{t(zh, en)}<span>{w ? STAYS.filter(s => s.introZh.includes(w)).length : STAYS.length}</span></button>)}</div><div className="hl-spot-grid" data-accent="living" data-classic="">{shown.map((item, index) => <DirectoryCard key={item.id} item={item} label={item.type} classic kind="stay" t={t} placeholderIndex={index} onDetails={() => setSelected(item)} />)}</div>{selected && <StayDetail item={selected} t={t} close={() => setSelected(null)} />}</section>;
}
// Frank 2026-12-08: pet shops removed; the guide keeps pet services only. Shop data stays in pets-v25.json.
const PET_ORDER = ['vets', 'dog-parks', 'boarding', 'grooming', 'daycare'];
export function Pets({ t }: { t: T }) {
  const groups = PET_ORDER.map(id => PETS.find(group => group.id === id)).filter(Boolean);
  // Number captions across groups so the last card of one group and the first of the next never repeat.
  const offsets = groups.map((_, i) => groups.slice(0, i).reduce((sum, group) => sum + group.items.length, 0));
  return <section id="pets" className="v25-directory">
    <DirectoryHeading eyebrow="PETS" zh={PETS_NAME.zh} en={PETS_NAME.en} introZh="兽医、市政免牵引绳区域、寄养、洗护美容与狗狗日托。预约前请先致电商家确认。" introEn="Vets, council off-leash areas, boarding, grooming and dog daycare. Call the business to confirm before booking." t={t} />
    <nav className="v25-subnav" aria-label={t('宠物类别', 'Pet categories')}>{groups.map(group => <a key={group.id} href={'/services/pets/?at=pet-' + group.id}>{t(group.zh, group.en)}</a>)}</nav>
    {groups.map((group, groupIndex) => <section key={group.id} id={'pet-' + group.id} className="v25-directory-group" data-pet-category={group.id}>
      <BilingualTitle as="h2" zh={group.zh} en={group.en} t={t} />
      {group.id === 'dog-parks'
        ? <a className="hl-hub-card hl-hub-link" href={href('living', 'dogs')}><span className="hl-hub-row"><span className="hl-hub-copy"><span className="hl-hub-title">{t('遛狗好去处', 'Dog walks')}</span><span className="hl-hub-sub">{t('市内免牵引绳区域和可松绳时段、周边围栏狗区和海滩，以及哪些地方别带狗。', 'Off-leash areas in the city and their set times, fenced dog parks and beaches nearby, and where dogs cannot go.')}</span></span><ArrowRight className="hl-hub-arrow" aria-hidden="true" /></span></a>
        : <div className="hl-spot-grid" data-accent="services" data-classic="">{group.items.map((item, index) => <DirectoryCard key={item.id} item={item} classic kind="pet" t={t} placeholderIndex={offsets[groupIndex] + index} />)}</div>}
    </section>)}
  </section>;
}
export function UPick({ t }: { t: T }) {
  return <section id="upick" className="v25-directory v25-directory-group"><div className="v25-directory-heading"><BilingualTitle as="h2" zh="季节采摘" en="U-Pick farms" t={t} /><p>{t('果季与开放日随天气、成熟度和余量变化；出发前请确认开放。未核实的月份标为「待确认」。', 'Seasons and opening days vary with weather, ripeness and availability. Confirm opening before visiting. Unverified months are marked Unconfirmed.')}</p></div><div className="hl-spot-grid" data-accent="living" data-classic="">{UPICK.map((item, index) => <DirectoryCard key={item.id} item={item} classic t={t} kind="upick" placeholderIndex={index} official><p className="v25-season">{t(item.fruitZh, item.fruitEn)}<br />{t('采摘月份：', 'Picking months: ')}{t(item.seasonZh, item.seasonEn)}</p><p className="v25-confirm">{t('出发前请确认开放', 'Confirm opening before visiting')}</p></DirectoryCard>)}</div></section>;
}
