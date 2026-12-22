import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Ban, Check, MapPin, X } from 'lucide-react';
import DOGS from './dog-walks.json';
import PLACES from './places.json';
import { DirectoryHeading, BilingualTitle } from './BilingualTitle';
import { DirectoryCard } from './LocalDirectories';

type T = (zh: string, en: string) => string;
type PhotoFields = { photo?: string; photoAlt?: string; photoAltEn?: string; photoCredit?: string; photoLicense?: string; photoLicenseUrl?: string; photoSource?: string };
type Pick = { id: string; name: string; zh: string; area: string; address: string; groups: string[]; labelZh: string; labelEn: string; introZh: string; introEn: string; noteZh: string; noteEn: string; url: string; sources: string[]; photoFrom?: string; photoNoteZh?: string; photoNoteEn?: string } & PhotoFields;
type Park = { name: string; area: string; rule: string; noteZh?: string; noteEn?: string };

/** A pick has its own photo, or borrows one (with author and licence) from a record in places.json. */
export const DOG_PICKS: Pick[] = (DOGS.picks as Pick[]).map(pick => {
  const place = (PLACES as unknown as (PhotoFields & { id: string; en: { photoAlt?: string } })[]).find(p => p.id === pick.photoFrom);
  return place ? { ...pick, photo: place.photo, photoAlt: place.photoAlt, photoAltEn: place.en.photoAlt, photoCredit: place.photoCredit, photoLicense: place.photoLicense, photoLicenseUrl: place.photoLicenseUrl, photoSource: place.photoSource } : pick;
});

export const DOG_FILTERS: [string, string, string][] = [
  ['every', '全部', 'All'],
  ['fenced', '有围栏', 'Fenced'],
  ['all', '全天可松绳', 'Off lead any time'],
  ['timed', '限时松绳', 'Set times'],
  ['lead', '牵绳散步', 'On-lead walks'],
  ['trip', '周末出城', 'Out of town'],
];

function ParkList({ parks, t }: { parks: Park[]; t: T }) {
  return <ul className="hl-dogs-list">{parks.map(p => <li key={p.name} data-dog-park={p.name}>
    <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.name + ', Hamilton, New Zealand')} target="_blank" rel="noopener noreferrer">{p.name}</a>
    <span className="hl-dogs-area">{p.area}</span>
    {p.noteZh && <span className="hl-dogs-note">{t(p.noteZh, p.noteEn!)}</span>}
  </li>)}</ul>;
}

/** Same dialog as 日常好去处. */
function DogDetail({ item, t, close }: { item: Pick; t: T; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const dialog = ref.current!;
    const old = document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; dialog.close(); opener.current?.focus({ preventScroll: true }); };
  }, []);
  const outside = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target !== e.currentTarget) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  };
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark ia-place-detail" aria-labelledby="dog-detail-title" onCancel={e => { e.preventDefault(); close(); }} onClick={outside}>
    <div className="sb-modal-heading"><h2 id="dog-detail-title">{t(item.zh, item.name)}</h2><button autoFocus className="sb-action" onClick={close} aria-label={t('关闭', 'Close')}><X /></button></div>
    {item.photo && <figure className="ia-detail-photo"><img src={'./photos/' + item.photo} alt={t(item.photoAlt!, item.photoAltEn!)} /></figure>}
    {t('zh', 'en') === 'zh' && <p className="ia-secondary-name">{item.name}</p>}
    {item.photoNoteZh && <p className="hl-dogs-photo-note">{t(item.photoNoteZh, item.photoNoteEn!)}</p>}
    <p><strong>{t(item.labelZh, item.labelEn)}</strong></p>
    <p>{t(item.introZh, item.introEn)}</p>
    <p>{t(item.noteZh, item.noteEn)}</p>
    <p className="sb-icon-line"><MapPin aria-hidden="true" /><span>{item.address}</span></p>
    <p><a className="sb-action" href={item.url} target="_blank" rel="noopener noreferrer">{t('打开来源', 'Open source')}<ArrowUpRight aria-hidden="true" /></a></p>
  </dialog>;
}

export function DogWalks({ t }: { t: T }) {
  const [filter, setFilter] = useState('every');
  const [openId, setOpenId] = useState<string | null>(null);
  const open = DOG_PICKS.find(p => p.id === openId);
  const inGroup = (id: string) => DOG_PICKS.filter(p => id === 'every' || p.groups.includes(id));
  const parks = DOGS.parks as Park[];
  const anyTime = parks.filter(p => p.rule === 'all'), timed = parks.filter(p => p.rule !== 'all');
  const out = { target: '_blank', rel: 'noopener noreferrer' };
  return <section id="dogs" className="v25-directory">
    <DirectoryHeading zh={`遛狗好去处 · ${DOG_PICKS.length} 处`} en={`Dog walks · ${DOG_PICKS.length}`} introZh={`哪里能松绳、哪里要牵绳、哪里别带狗去。规定会变，以现场标识为准；${DOGS.checkedAt} 核对。`} introEn={`Where dogs can run off lead, where they need a lead, and where they cannot go. Rules change, so follow the signs on site. Checked ${DOGS.checkedAt}.`} t={t} />
    <div className="hl-filter-rows"><div className="hl-filter-chips" role="group" aria-label={t('筛选遛狗去处', 'Filter dog walks')}>{DOG_FILTERS.map(([id, zh, en]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{t(zh, en)}<span>{inGroup(id).length}</span></button>)}</div></div>
    <div className="hl-spot-grid" data-accent="living" data-classic="">{inGroup(filter).map((item, index) => <DirectoryCard key={item.id} item={{ ...item, photoAlt: t(item.photoAlt || '', item.photoAltEn || '') }} label={t(item.labelZh, item.labelEn)} classic kind="pet" t={t} placeholderIndex={index} onDetails={() => setOpenId(item.id)}><p className="hl-dogs-rule">{t(item.noteZh, item.noteEn)}</p></DirectoryCard>)}</div>
    {open && <DogDetail item={open} t={t} close={() => setOpenId(null)} />}

    <section className="hl-dogs-block" aria-labelledby="dogs-no-go">
      <h2 id="dogs-no-go">{t('这些地方别带狗', 'Leave the dog at home')}</h2>
      <ul className="hl-dogs-points is-ban">{DOGS.noGo.map(n => <li key={n.en}><Ban aria-hidden="true" /><span>{t(n.zh, n.en)}</span></li>)}</ul>
    </section>

    <section className="hl-dogs-block" aria-labelledby="dogs-all-parks">
      <h2 id="dogs-all-parks">{t(`市内免牵引绳区域 · ${parks.length} 处`, `Off-leash areas in Hamilton city · ${parks.length}`)}</h2>
      <p>{t('很多公园只有一部分划为松绳区，边界看现场标识。点公园名打开地图。', 'In many parks only part of the ground is off lead. Check the signs for the boundary. Select a park to open the map.')}</p>
      <h3>{t('全天可松绳', 'Off lead any time')} · {anyTime.length}</h3>
      <ParkList parks={anyTime} t={t} />
      <h3>{t('限时松绳', 'Off lead at set times')} · {timed.length}</h3>
      <p>{t('平日 16:00–22:00、周末 8:00–17:00 须牵绳，其余时间可松绳。另有说明的，以说明为准。', 'Dogs must be on lead 4pm–10pm on weekdays and 8am–5pm at weekends, and can be off lead at other times, unless noted.')}</p>
      <ParkList parks={timed} t={t} />
    </section>

    <section className="hl-dogs-block" aria-labelledby="dogs-tips">
      <BilingualTitle as="h2" zh="出门前" en="Before you go" t={t} />
      <ul className="hl-dogs-points">{DOGS.tips.map(tip => <li key={tip.en}><Check aria-hidden="true" /><span>{t(tip.zh, tip.en)}</span></li>)}</ul>
    </section>

    <p className="ia-section-note">{t('来源', 'Sources')} · <a href={DOGS.councilUrl} {...out}>Hamilton City Council · Dog exercise areas</a> · <a href={DOGS.policyUrl} {...out}>{t('Dog Control Policy（2025 年 7 月，PDF 30 MB）', 'Dog Control Policy (July 2025, PDF 30 MB)')}</a> · <a href={DOGS.districtUrl} {...out}>Waikato District Council · Walking your dog</a></p>
  </section>;
}
