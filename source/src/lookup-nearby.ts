// 一键查 第二期: GP link, bin-day link and nearby events. Everything here runs in the browser.
import type { LookupIndex } from './lookup-model';
import { distanceKm } from './lookup-model';

// ---------- GP (Healthpoint) ----------
// Healthpoint's own "near" page lists GPs nearest a point, with its own filters.
// We only build a link: nothing is fetched. The point is rounded to 3 decimals (about 100 m),
// so Healthpoint gets a rough location only when the visitor clicks the link, never the address.
export type GpFilter = 'all' | 'enrolling' | 'mandarin';
export function healthpointGpUrl(lat: number, lng: number, filter: GpFilter = 'all'): string {
  const params = new URLSearchParams({ serviceType: 'gp' });
  if (filter === 'enrolling') params.set('options', 'openBooks');
  if (filter === 'mandarin') params.set('language', 'Mandarin Chinese');
  return 'https://www.healthpoint.co.nz/gps-accident-urgent-medical-care/near/' + lat.toFixed(3) + ',' + lng.toFixed(3) + '/?' + params;
}

// ---------- Events ----------
// Venues that have no street number the LINZ address file can match. Coordinates are
// the OpenStreetMap feature for each venue (ODbL, © OpenStreetMap contributors), looked up 2026-12-07.
// Keys are matched case-insensitively against the venue text; the earliest match in the text wins.
export const EVENT_VENUES: { key: string; lat: number; lng: number; osm: string }[] = [
  { key: 'claudelands', lat: -37.77999, lng: 175.28888, osm: 'way/168977923' },
  { key: 'seddon park', lat: -37.78676, lng: 175.2743, osm: 'way/32004924' },
  { key: 'hamilton gardens', lat: -37.80507, lng: 175.3011, osm: 'way/149530738' },
  { key: 'gallagher academy', lat: -37.78646, lng: 175.315, osm: 'way/66211908' },
  { key: 'te rapa racecourse', lat: -37.7662, lng: 175.24626, osm: 'relation/13337344' },
  { key: 'glenview library', lat: -37.82295, lng: 175.28787, osm: 'way/239545226' },
  { key: 'st andrews library', lat: -37.75775, lng: 175.25856, osm: 'way/254461628' },
  { key: 'hillcrest library', lat: -37.79536, lng: 175.32042, osm: 'node/2162392269' },
  { key: 'riverbank lane', lat: -37.7876, lng: 175.28383, osm: 'way/230175365' },
  { key: 'glenview club', lat: -37.80866, lng: 175.30557, osm: 'way/265003668' },
  { key: 'k’aute pasifika', lat: -37.78288, lng: 175.27009, osm: 'node/12580900693' },
  { key: "k'aute pasifika", lat: -37.78288, lng: 175.27009, osm: 'node/12580900693' },
  { key: 'garden place', lat: -37.78751, lng: 175.28251, osm: 'relation/3213991' },
];

export type GeoPoint = { lat: number; lng: number };
const streetCache = new WeakMap<LookupIndex, Map<string, GeoPoint>>();
function streetPoints(index: LookupIndex): Map<string, GeoPoint> {
  let map = streetCache.get(index);
  if (!map) {
    map = new Map();
    const roads = index.data.roads.map(r => r.toLowerCase());
    for (const [number, road, , lat, lng] of index.data.a) {
      const key = number.toLowerCase() + ' ' + roads[road];
      if (!map.has(key)) map.set(key, { lat: lat / 1e5, lng: lng / 1e5 });
    }
    streetCache.set(index, map);
  }
  return map;
}

/** Venue text → point. First a "number street" part found in the LINZ address file, then the venue table. */
export function venuePoint(index: LookupIndex, venue: string): GeoPoint | null {
  const streets = streetPoints(index);
  for (const part of venue.split(/[,;()]/)) {
    const m = part.trim().match(/(?:^|\s)(\d+[a-z]?)\s+([a-z][a-z ’']*?)\s*$/i);
    if (!m) continue;
    const hit = streets.get(m[1].toLowerCase() + ' ' + m[2].toLowerCase().replace(/\s+/g, ' '));
    if (hit) return hit;
  }
  const text = venue.toLowerCase();
  let best: { at: number; v: GeoPoint } | null = null;
  for (const v of EVENT_VENUES) {
    const at = text.indexOf(v.key);
    if (at >= 0 && (!best || at < best.at)) best = { at, v: { lat: v.lat, lng: v.lng } };
  }
  return best ? best.v : null;
}

export type NearbyEvent<E> = { venue: string; km: number; events: { item: E; next: string }[] };
/**
 * Upcoming events (any date from today on), grouped by venue, nearest venues first.
 * Events without a matched venue are left out rather than guessed.
 */
export function nearbyEvents<E extends { id: string; venue: string; dates?: string[] }>(
  index: LookupIndex, events: E[], point: GeoPoint, today: string, limit = 3,
): NearbyEvent<E>[] {
  const groups = new Map<string, NearbyEvent<E>>();
  for (const item of events) {
    const next = (item.dates || []).filter(d => d >= today).sort()[0];
    if (!next) continue;
    const p = venuePoint(index, item.venue);
    if (!p) continue;
    const key = p.lat.toFixed(4) + ',' + p.lng.toFixed(4);
    let g = groups.get(key);
    if (!g) { g = { venue: item.venue, km: distanceKm(point.lat, point.lng, p.lat, p.lng), events: [] }; groups.set(key, g); }
    g.events.push({ item, next });
  }
  for (const g of groups.values()) g.events.sort((a, b) => a.next.localeCompare(b.next) || a.item.id.localeCompare(b.item.id));
  return [...groups.values()].sort((a, b) => a.km - b.km).slice(0, limit);
}

const WEEKDAY_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEKDAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function formatEventDate(iso: string, today: string, chinese: boolean): string {
  const [y, m, d] = iso.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (iso === today) return chinese ? '今天' : 'Today';
  return chinese ? m + '月' + d + '日 ' + WEEKDAY_ZH[w] : WEEKDAY_EN[w] + ' ' + d + ' ' + MONTH_EN[m - 1];
}
