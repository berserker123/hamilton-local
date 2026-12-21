import events from '../../assets/data/events.json';
import food from '../../assets/data/food.json';
import talk from '../../assets/data/talk.json';
import meta from '../../assets/data/meta.json';
import places from '../../assets/data/places.json';
import type { DataMap } from './types';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { readRemote } from './core';
export const DATA_BASE_URL = 'https://hamiltonlocal.nz/app-data/v1/';
export const bundled: DataMap = { events, food, talk, places, meta };
export { isCurrent, todayNZ, isData } from './core';
export const readData = <K extends keyof DataMap>(key: K) => readRemote(key, bundled[key]);
export function useData<K extends keyof DataMap>(key: K) {
    const [data, setData] = useState<DataMap[K]>(bundled[key]);
    useEffect(() => {
        let active = true;
        const load = () => { readData(key).then(value => { if (active) setData(value); }).catch(() => undefined); };
        load();
        // Re-read when the app comes back to the foreground, so a new week shows without restarting the app.
        const sub = AppState.addEventListener('change', state => { if (state === 'active') load(); });
        return () => { active = false; sub.remove(); };
    }, [key]);
    return data;
}
