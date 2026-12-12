import type { Outing } from '@/data/types';

// Same quick filters as the website's 日常好去处 page (source/src/App.tsx, Frank 2026-12-09/10).
export const ALL = 'all';
// Group ids come precomputed in places.json (scripts/export-data.mjs uses the website's rule).
export const PLACE_TYPES: { id: string; zh: string; en: string }[] = [
  { id: 'walk', zh: '步道徒步', en: 'Walks' },
  { id: 'water', zh: '湖边水边', en: 'Lakes & water' },
  { id: 'garden', zh: '花园草地', en: 'Gardens & lawns' },
  { id: 'kids', zh: '亲子遛娃', en: 'With kids' },
  { id: 'spa', zh: '温泉', en: 'Hot pools' },
  { id: 'town', zh: '小镇与博物馆', en: 'Towns & museums' },
];
export const DISTANCES: { id: string; zh: string; en: string; test: (p: Outing) => boolean }[] = [
  { id: ALL, zh: '全部', en: 'All', test: () => true },
  { id: 'free', zh: '免费', en: 'Free', test: p => !!p.free },
  { id: 'city', zh: '市区 10 km 内', en: 'Within 10 km', test: p => p.km != null && p.km <= 10 },
  { id: 'near', zh: '10–30 km', en: '10–30 km', test: p => p.km != null && p.km > 10 && p.km <= 30 },
  { id: 'far', zh: '30 km 以上', en: 'Over 30 km', test: p => p.km != null && p.km > 30 },
];
export const ofType = (places: Outing[], type: string) => (type === ALL ? places : places.filter(p => p.kinds?.includes(type)));
export const ofDistance = (places: Outing[], id: string) => places.filter(DISTANCES.find(d => d.id === id)?.test ?? (() => true));

export const outingPhoto = (p: Outing) => (p.photo ? `https://hamiltonlocal.nz/photos/${p.photo}` : undefined);
export function outingPhotoPosition(p: Outing) {
  const [left, top] = (p.photoPosition ?? '').split(/\s+/);
  return /%$/.test(left ?? '') && /%$/.test(top ?? '') ? { left: left as `${number}%`, top: top as `${number}%` } : ('center' as const);
}
export const distanceLabel = (p: Outing, en = false) => { const area = (en && p.en?.area) || p.area; return p.km != null ? `${area} · ${en ? '~' : '约 '}${p.km} km` : area; };
/** CC BY / BY-SA photos get one small credit line; CC0, public domain and Frank's own photos get none (Frank 2026-12-08). */
export const photoCreditLine = (p: Outing, en = false) => (p.photoCredit && p.photoLicense && !/CC0|public domain|公有领域/i.test(p.photoLicense) ? `${en ? 'Photo: ' : '照片：'}${p.photoCredit} · ${p.photoLicense}` : '');
