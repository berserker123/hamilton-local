import type { DataMap } from './types';
export const DATA_BASE_URL = 'https://hamiltonlocal.nz/app-data/v1/';
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
// Lightweight boundary checks reject HTML/error responses and incompatible API versions.
export function isData<K extends keyof DataMap>(key: K, value: unknown): value is DataMap[K] {
    if (!object(value))
        return false;
    const list = (field: string, title: string) => Array.isArray(value[field]) && value[field].every((item: unknown) => object(item) && typeof item.id === 'string' && typeof item[title] === 'string');
    switch (key) {
        case 'events': return list('picks', 'title_zh') && list('markets', 'title_zh') && list('festivals', 'title_zh') && typeof value.week_label_zh === 'string' && object(value.window) && typeof value.window.start === 'string' && typeof value.window.end === 'string';
        case 'food': return list('places', 'name') && Array.isArray(value.perks) && typeof value.checked === 'string';
        case 'talk': return list('articles', 'titleZh') && list('news', 'titleZh') && list('boards', 'zh') && list('alerts', 'zh');
        case 'places': return list('places', 'zh');
        case 'meta': return value.schema_version === 1 && typeof value.exported_at === 'string' && object(value.window);
        default: return false;
    }
}
// The website's talk.json may not carry the app-only English fields (e.g. markdownEn for long reads).
// Fill any field an online article lacks from the bundled copy with the same id.
export function withBundledFields<K extends keyof DataMap>(key: K, remote: DataMap[K], fallback: DataMap[K]): DataMap[K] {
    if (key !== 'talk')
        return remote;
    const own = new Map((fallback as DataMap['talk']).articles.map(item => [item.id, item]));
    const data = remote as DataMap['talk'];
    return { ...data, articles: data.articles.map(item => ({ ...own.get(item.id), ...item })) } as DataMap[K];
}
export async function readRemote<K extends keyof DataMap>(key: K, fallback: DataMap[K], fetcher: typeof fetch = fetch): Promise<DataMap[K]> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
        const response = await fetcher(`${DATA_BASE_URL}${key}.json`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        const data: unknown = await response.json();
        if (!isData(key, data))
            throw new Error('Invalid app-data/v1 schema');
        return withBundledFields(key, data, fallback);
    }
    catch {
        return fallback;
    }
    finally {
        clearTimeout(timer);
    }
}
export function todayNZ(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-NZ', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const part = (type: string) => parts.find(item => item.type === type)?.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
}
export const isCurrent = (until?: string, today = todayNZ()) => !until || until >= today;
