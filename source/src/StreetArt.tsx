import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as L from 'leaflet';
import { ArrowUpRight, Hash, MapPin, Navigation, Palette, Route, X } from 'lucide-react';
import DATA from './street-art.json';
import { DirectoryHeading } from './BilingualTitle';
import { DirectoryCard } from './LocalDirectories';
import { FeedbackLink, useFeedback } from './Feedback';

type T = (zh: string, en: string) => string;
export type Mural = (typeof DATA.murals)[number];
type Area = [string, string, string];
const AREAS = DATA.areas as Area[];
export const HASHTAG = '#汉密尔顿壁画打卡';
const areaLabel = (id: string, t: T) => { const a = AREAS.find(x => x[0] === id); return a ? t(a[1], a[2]) : id; };
const hasPin = (m: Mural) => typeof m.lat === 'number' && typeof m.lng === 'number';
// Handoff 2026-12-15: navigate with lat,lng when known; otherwise the sourced address.
export const muralNav = (m: Mural) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(hasPin(m) ? `${m.lat},${m.lng}` : m.address + ', Hamilton, New Zealand');
// Only verified murals are shown once any are verified; until then all are shown with a 待核实 tag (handoff §3).
export const SHOWN_MURALS: Mural[] = DATA.murals.some(m => m.verified) ? DATA.murals.filter(m => m.verified) : DATA.murals;
const enTitle = (m: Mural) => m.title_en === 'Untitled' ? `Mural by ${m.artist}` : m.title_en;
const credit = (m: Mural, t: T) => [m.artist, m.year, m.festival ? m.festival.replace('Boon Street Art Festival', 'Boon') : ''].filter(Boolean).join(' · ') || t('作者待核', 'Artist to confirm');

// Cards use data-classic: Frank 2026-12-15, same big cards as 日常好去处.
// CBD walk, north to south, using murals that have a location. Frank fills in the café later.
const ROUTE_IDS = ['pauly-b-liverpool-st-2021', 'craig-mcclure-barton-st', 'enox-ward-st-2019', 'ahsin-ward-st', 'ormsby-shirley-garden-place-2019', 'cinzah-caro-st-2023', 'craig-mcclure-collingwood-st-2021', 'flox-collingwood-lane', 'techs-x-alexandra-st', 'pauly-b-the-lighthouse', 'williams-a-love-story-2018'];
const ROUTE = ROUTE_IDS.map(id => SHOWN_MURALS.find(m => m.id === id)).filter((m): m is Mural => !!m && hasPin(m));
const km = (a: Mural, b: Mural) => { const r = Math.PI / 180, x = (b.lng! - a.lng!) * r * Math.cos((a.lat! + b.lat!) * r / 2), y = (b.lat! - a.lat!) * r; return Math.hypot(x, y) * 6371; };
const ROUTE_KM = ROUTE.slice(1).reduce((sum, m, i) => sum + km(ROUTE[i], m), 0);
const routeHref = () => { const p = (m: Mural) => `${m.lat},${m.lng}`; return 'https://www.google.com/maps/dir/?api=1&travelmode=walking&origin=' + p(ROUTE[0]) + '&destination=' + p(ROUTE[ROUTE.length - 1]) + '&waypoints=' + encodeURIComponent(ROUTE.slice(1, -1).map(p).join('|')); };

function MuralDetail({ m, t, close }: { m: Mural; t: T; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const dialog = ref.current!; const old = document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; dialog.close(); opener.current?.focus({ preventScroll: true }); };
  }, []);
  const rows: [string, string][] = [[t('拍照建议', 'Photo tip'), m.photo_tip_zh], [t('停车', 'Parking'), m.parking_zh], [t('附近吃喝', 'Food nearby'), m.nearby_zh]].filter(r => r[1]) as [string, string][];
  return <dialog ref={ref} className="sb-modal ia-dialog sb-dark hl-sa-detail" aria-labelledby="sa-detail-title" data-mural-detail={m.id} onCancel={e => { e.preventDefault(); close(); }}>
    <div className="sb-modal-heading"><h2 id="sa-detail-title">{t(m.title_zh, enTitle(m))}</h2><button autoFocus className="sb-action" aria-label={t('关闭', 'Close')} onClick={close}><X /></button></div>
    <p className="ia-secondary-name">{t(enTitle(m), m.title_zh)}</p>
    {!m.verified && <p><span className="hl-sa-pending">{t('待核实', 'To be verified')}</span></p>}
    <dl className="hl-sa-facts">
      <dt>{t('作者', 'Artist')}</dt><dd>{m.artist}</dd>
      {m.year && <><dt>{t('年份', 'Year')}</dt><dd>{m.year}</dd></>}
      {m.festival && <><dt>{t('来自', 'Festival')}</dt><dd>{m.festival}</dd></>}
      <dt>{t('区域', 'Area')}</dt><dd>{areaLabel(m.area, t)}</dd>
      {m.kid_friendly !== null && <><dt>{t('带娃', 'With kids')}</dt><dd>{m.kid_friendly ? t('适合', 'Good for kids') : t('不太适合', 'Not ideal')}</dd></>}
    </dl>
    {(m.description_zh || m.description_en) && <p>{t(m.description_zh, m.description_en)}</p>}
    {rows.map(([k, v]) => <p key={k}><strong>{k}</strong> · {v}</p>)}
    <p className="sb-icon-line"><MapPin aria-hidden="true" />{m.address}</p>
    {!hasPin(m) && <p className="hl-sa-note">{t('这幅还没有精确定位，导航按地址搜索，到了附近再找找。', 'No exact pin yet, so directions search by address.')}</p>}
    <a className="sb-action" href={muralNav(m)} target="_blank" rel="noopener noreferrer"><Navigation aria-hidden="true" />{t('在 Google 地图中导航', 'Open in Google Maps')}<ArrowUpRight aria-hidden="true" /></a>
    <p className="hl-sa-note">{t('资料来源', 'Sources')} · {m.sources.map((s, i) => <React.Fragment key={s}>{i > 0 && ' · '}<a href={s} target="_blank" rel="noopener noreferrer">{new URL(s).hostname.replace(/^www\./, '')}</a></React.Fragment>)}</p>
    <FeedbackLink section={'壁画 · ' + m.id} />
  </dialog>;
}

function pinIcon(m: Mural, n?: number) {
  return L.divIcon({ className: 'hl-sa-pin', html: `<span data-area="${m.area}">${n ?? ''}</span>`, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -12] });
}

function MuralMap({ murals, t, onOpen }: { murals: Mural[]; t: T; onOpen: (m: Mural) => void }) {
  const box = useRef<HTMLDivElement>(null), map = useRef<L.Map | null>(null);
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    try {
      const m = L.map(box.current, { scrollWheelZoom: false, zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false }).setView([-37.787, 175.281], 14);
      m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
      const layer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' });
      let loaded = false; layer.on('tileload', () => { loaded = true; setFailed(false); });
      const timer = window.setTimeout(() => { if (!loaded) setFailed(true); }, 12000);
      layer.addTo(m); map.current = m; setReady(true);
      const resize = new ResizeObserver(() => m.invalidateSize({ pan: false })); resize.observe(box.current);
      return () => { clearTimeout(timer); resize.disconnect(); m.remove(); map.current = null; setReady(false); };
    } catch { setFailed(true); return undefined; }
  }, []);
  useEffect(() => {
    const m = map.current; if (!m || !ready) return;
    const group = L.layerGroup().addTo(m);
    const pins = murals.filter(hasPin);
    pins.forEach(mural => {
      const pop = document.createElement('div'); pop.className = 'hl-sa-popup';
      const add = (tag: string, text: string) => { const el = document.createElement(tag); el.textContent = text; pop.append(el); return el; };
      add('span', areaLabel(mural.area, t)); add('h3', t(mural.title_zh, enTitle(mural))); add('p', credit(mural, t));
      const more = add('button', t('查看详情', 'Details')) as HTMLButtonElement; more.type = 'button'; more.addEventListener('click', () => onOpen(mural));
      const go = add('a', t('导航 ↗', 'Directions ↗')) as HTMLAnchorElement; go.href = muralNav(mural); go.target = '_blank'; go.rel = 'noopener noreferrer';
      L.marker([mural.lat!, mural.lng!], { title: t(mural.title_zh, enTitle(mural)), alt: t(mural.title_zh, enTitle(mural)), icon: pinIcon(mural) }).bindPopup(pop, { maxWidth: 260, minWidth: 180 }).addTo(group);
    });
    if (pins.length) m.fitBounds(L.latLngBounds(pins.map(p => [p.lat!, p.lng!] as L.LatLngTuple)), { padding: [28, 28], maxZoom: 16, animate: false });
    return () => { m.removeLayer(group); };
  }, [murals, ready, t]);
  const unpinned = murals.length - murals.filter(hasPin).length;
  return <div className="hl-sa-map-wrap">
    <div ref={box} className="hl-sa-map" role="region" aria-label={t('壁画位置地图', 'Mural map')} data-testid="street-art-map" />
    {failed && <p className="hl-sa-note" role="status">{t('地图暂时打不开，下面的列表和导航照样能用。', 'The map is unavailable; the list and directions still work.')}</p>}
    <p className="hl-sa-legend">{AREAS.map(([id, zh, en]) => <span key={id}><i data-area={id} aria-hidden="true" />{t(zh, en)}</span>)}{unpinned > 0 && <em>{t(`另有 ${unpinned} 幅暂无精确定位，只在列表里`, `${unpinned} more have no exact pin and appear in the list only`)}</em>}</p>
  </div>;
}

export function StreetArt({ t }: { t: T }) {
  const [area, setArea] = useState('all');
  const [open, setOpen] = useState<Mural | null>(null);
  const { open: feedback } = useFeedback();
  const shown = useMemo(() => SHOWN_MURALS.filter(m => area === 'all' || m.area === area), [area]);
  const anyPending = SHOWN_MURALS.some(m => !m.verified);
  const out = { target: '_blank', rel: 'noopener noreferrer' };
  return <section id="street-art" className="v25-directory hl-sa">
    <div className="hl-sa-hero" aria-hidden="true"><Palette /><span>{t('头图待实拍', 'Header photo coming')}</span></div>
    <DirectoryHeading zh={`壁画打卡 · ${SHOWN_MURALS.length} 幅`} en={`Street art · ${SHOWN_MURALS.length}`} introZh="汉密尔顿街头已经有 100 多幅壁画，大多出自每年的 Boon 街头艺术节。按区找一面墙，走过去拍一张。" introEn="Hamilton has more than 100 murals, most painted for the yearly Boon Street Art Festival. Pick a wall by area and go and see it." t={t} />
    {anyPending && <p className="hl-sa-note">{t('位置和作者来自 Street Art Cities 和新闻报道，还没和 Boon 官方地图逐一核对，标「待核实」。有的墙可能已重刷，去之前可以先看看地图街景。', 'Locations and artists come from Street Art Cities and news reports and are not yet checked against the Boon map, so each is marked “to be verified”. Some walls may have been repainted.')}</p>}

    <MuralMap murals={shown} t={t} onOpen={setOpen} />

    <div className="hl-filter-chips" role="group" aria-label={t('按区筛选壁画', 'Filter murals by area')}>
      <button type="button" aria-pressed={area === 'all'} onClick={() => setArea('all')}>{t('全部', 'All')}<span>{SHOWN_MURALS.length}</span></button>
      {AREAS.map(([id, zh, en]) => <button key={id} type="button" data-area={id} aria-pressed={area === id} onClick={() => setArea(id)}>{t(zh, en)}<span>{SHOWN_MURALS.filter(m => m.area === id).length}</span></button>)}
    </div>
    {shown.length === 0
      ? <p className="hl-sa-empty">{t('这一区的壁画还在按 Boon 官方地图整理，核对好再放上来。', 'Murals in this area are still being checked against the Boon map.')}</p>
      : <div className="hl-spot-grid" data-accent="living" data-classic="">{shown.map((m, i) => <DirectoryCard key={m.id} classic kind="place" icon={Palette} t={t} placeholderIndex={i} label={areaLabel(m.area, t)} labelOnly onDetails={() => setOpen(m)}
          item={{ id: m.id, name: enTitle(m), zh: m.title_zh, area: areaLabel(m.area, t), address: m.address, introZh: m.description_zh, introEn: m.description_en, url: muralNav(m) }}>
          <p className="hl-sa-artist"><span>{t('作者', 'Artist')} · {credit(m, t)}</span>{!m.verified && <span className="hl-sa-pending">{t('待核实', 'To be verified')}</span>}</p>
        </DirectoryCard>)}</div>}

    {ROUTE.length > 1 && <section className="hl-sa-block" aria-labelledby="sa-route">
      <h2 id="sa-route"><Route aria-hidden="true" />{t('市中心壁画散步', 'Central city mural walk')}</h2>
      <p>{t(`从北边的 Liverpool 街一路往南，走到河边的巨型隼，串起 ${ROUTE.length} 处壁画。各点之间直线距离合计约 ${ROUTE_KM.toFixed(1)} 公里，实际走路会更长一点。`, `From Liverpool Street in the north down to the giant falcon by the river: ${ROUTE.length} stops, about ${ROUTE_KM.toFixed(1)} km in straight lines between them; the walk itself is a little longer.`)}</p>
      <ol className="hl-sa-route">{ROUTE.map(m => <li key={m.id}><button type="button" onClick={() => setOpen(m)}>{t(m.title_zh, enTitle(m))}</button><span>{m.artist} · {m.address.replace(/, Hamilton Central$/, '')}</span></li>)}</ol>
      <a className="hl-sa-go" href={routeHref()} {...out}><Navigation aria-hidden="true" />{t('用 Google 地图走这条路线', 'Walk this route in Google Maps')}<ArrowUpRight aria-hidden="true" /></a>
    </section>}

    <section className="hl-sa-block" aria-labelledby="sa-share">
      <h2 id="sa-share"><Hash aria-hidden="true" />{t('晒出你的打卡照', 'Share your photos')}</h2>
      {/* The hashtag stays outside t(), which would add “Hamilton” after 汉密尔顿. */}
      <p>{t('在小红书发壁画照片时带上话题', 'Posting on Xiaohongshu? Add')} <strong className="hl-sa-tag">{HASHTAG}</strong> {t('并 @Hamilton Local；或者通过本站留言告诉我们墙在哪里。我们看过、核对后会加进来，并写上拍摄者。', 'and tag Hamilton Local, or tell us about a wall through the site. We check each one before adding it, with your name as the photographer.')}</p>
      <button type="button" className="hl-sa-go" aria-haspopup="dialog" onClick={e => feedback('壁画投稿', e.currentTarget, 'recommendation', t('我想推荐一幅壁画：\n位置：\n作者（如果知道）：\n', 'I’d like to suggest a mural:\nWhere:\nArtist (if known):\n'))}>{t('推荐一幅壁画', 'Suggest a mural')}<ArrowUpRight aria-hidden="true" /></button>
    </section>

    <section className="hl-sa-block hl-sa-credits" aria-labelledby="sa-credits">
      <h2 id="sa-credits">{t('版权与致谢', 'Copyright and thanks')}</h2>
      <p>{t('每幅壁画的版权归原作者所有。感谢 Boon Arts 多年来把这些作品带到汉密尔顿的街头。本页照片待我们自己实拍，不使用其他网站的图片。', 'Each mural is the copyright of its artist. Thanks to Boon Arts for bringing these works to Hamilton’s streets. Photos on this page will be our own; we do not use images from other sites.')}</p>
      <p className="hl-sa-note">{t('资料来源', 'Sources')} · <a href="https://streetartcities.com/cities/hamilton" {...out}>Street Art Cities · Hamilton</a> · <a href="https://www.nzherald.co.nz/waikato-news/" {...out}>Waikato Herald</a> · <a href="https://waikatoindependent.co.nz/" {...out}>Waikato Independent</a> · <a href="https://creativewaikato.co.nz/" {...out}>Creative Waikato</a> · {t('核对日期', 'Checked')} {DATA.checkedAt}</p>
    </section>
    {open && <MuralDetail m={open} t={t} close={() => setOpen(null)} />}
  </section>;
}
