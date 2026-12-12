import events from '../../assets/data/events.json';
import food from '../../assets/data/food.json';
import talk from '../../assets/data/talk.json';
import meta from '../../assets/data/meta.json';
import places from '../../assets/data/places.json';
import type { DataMap } from './types';
import { useEffect, useState } from 'react';
import { readRemote } from './core';
export const DATA_BASE_URL = 'https://hamiltonlocal.nz/app-data/v1/';
export const bundled: DataMap = { events, food, talk, places, meta };
export { isCurrent, todayNZ, isData } from './core';
export const readData = <K extends keyof DataMap>(key: K) => readRemote(key, bundled[key]);
export function useData<K extends keyof DataMap>(key: K) {
    const [data, setData] = useState<DataMap[K]>(bundled[key]);
    useEffect(() => { let active = true; readData(key).then(value => { if (active)
        setData(value); }); return () => { active = false; }; }, [key]);
    return data;
}
