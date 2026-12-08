import type { FoodPlace } from '@/data/types';

// Same list and order as the website: source/src/food-guide.mjs
export const FOOD_OCCASIONS = [
  { id: 'parents', zh: '带爸妈吃饭' },
  { id: 'birthday', zh: '过生日' },
  { id: 'kids', zh: '带娃吃饭' },
  { id: 'date', zh: '约会和纪念日' },
  { id: 'group', zh: '十人以上聚餐' },
  { id: 'client', zh: '请客户吃饭' },
  { id: 'solo', zh: '一个人吃' },
  { id: 'vegetarian', zh: '素食' },
  { id: 'everyday', zh: '日常好吃' },
  { id: 'trending', zh: '网红打卡' },
] as const;
export const PERKS_ID = 'perks';
export const occasionLabel = (id: string) => FOOD_OCCASIONS.find(o => o.id === id)?.zh ?? id;

/** Name order, so no place is ranked above another (same as the website). */
export const placesFor = (places: FoodPlace[], occasion: string) =>
  places.filter(p => p.occasions.some(o => o.id === occasion)).sort((a, b) => a.name.localeCompare(b.name));

/** "Starbucks Chartwell, Hamilton (branch: https://...)" -> "Starbucks Chartwell, Hamilton" */
export const cleanWhere = (text: string) => String(text || '').replace(/\s*\((?:[^()]*https?:\/\/[^()]*)\)/g, '').trim();
