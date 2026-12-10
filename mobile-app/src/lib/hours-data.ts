import { useEffect, useState } from 'react';
import { Image, type ImageSource } from 'expo-image';
import { DATA_BASE_URL } from '@/data/core';
import { bracket, isHoursManifest, type HoursManifest } from '@/lib/hours';
import bundledManifest from '../../assets/hours/waikato-river/manifest.json';

// Placeholder frames bundled with the app, so the page works offline and before the renders are published.
const BUNDLED: Record<string, number> = {
  'clear/0000': require('../../assets/hours/waikato-river/clear/0000.webp'),
  'clear/0545': require('../../assets/hours/waikato-river/clear/0545.webp'),
  'clear/1300': require('../../assets/hours/waikato-river/clear/1300.webp'),
  'clear/2045': require('../../assets/hours/waikato-river/clear/2045.webp'),
};

export const BUNDLED_MANIFEST = bundledManifest as HoursManifest;
/** Publish real renders here (manifest + frames); the app picks them up without a new version. */
export const MANIFEST_URL = `${DATA_BASE_URL}hours/waikato-river/manifest.json`;

export function frameSource(m: HoursManifest, weather: string, frame: string): ImageSource | number {
  if (!m.baseUrl) return BUNDLED[`${weather}/${frame}`];
  return { uri: `${m.baseUrl}${weather}/${frame}.webp`, cacheKey: `hours/${m.id}/${m.renderDate}/${weather}/${frame}` };
}

let cached: HoursManifest | undefined;
let pending: Promise<HoursManifest> | undefined;

export async function readManifest(fetcher: typeof fetch = fetch): Promise<HoursManifest> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetcher(MANIFEST_URL, { signal: controller.signal, cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data: unknown = await response.json();
    if (!isHoursManifest(data) || !data.baseUrl) throw new Error('Invalid hours manifest');
    return data;
  } catch {
    return BUNDLED_MANIFEST;
  } finally {
    clearTimeout(timer);
  }
}

/** Bundled manifest first, swapped for the published one once it loads (fetched once per app run). */
export function useHoursManifest() {
  const [m, setM] = useState<HoursManifest>(cached ?? BUNDLED_MANIFEST);
  useEffect(() => {
    let active = true;
    pending ??= readManifest().then(v => (cached = v));
    pending.then(v => { if (active) setM(v); });
    return () => { active = false; };
  }, []);
  return m;
}

/** Download the frames around minute t first, then the rest of the day, into the disk cache. */
export function prefetchFrames(m: HoursManifest, weather: string, t: number) {
  if (!m.baseUrl) return;
  const { a, b } = bracket(m.frames, t);
  const n = m.frames.length;
  const near = [a, b, (a - 1 + n) % n, (b + 1) % n];
  const order = [...new Set([...near, ...m.frames.map((_, i) => i)])];
  const urls = order.map(i => (frameSource(m, weather, m.frames[i]) as { uri: string }).uri);
  void Image.prefetch(urls.slice(0, 4), 'disk').then(() => Image.prefetch(urls.slice(4), 'disk'));
}
