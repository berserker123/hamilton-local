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
/** 「全部餐厅」sits first in the occasion row; the default stays 带爸妈吃饭 (same as the website). */
export const ALL_RESTAURANTS_ID = 'all';
export const occasionLabel = (id: string) => (id === ALL_RESTAURANTS_ID ? '全部餐厅' : FOOD_OCCASIONS.find(o => o.id === id)?.zh ?? id);

// Cuisine row under the occasion row, same list and order as the website.
export const FOOD_CUISINES = [
  { id: 'chinese', zh: '中餐' },
  { id: 'southeast-asian', zh: '东南亚' },
  { id: 'japanese-korean', zh: '日料和韩餐' },
  { id: 'cafe-dessert', zh: '咖啡馆、早午餐和甜品' },
  { id: 'burgers-pizza-pub', zh: '汉堡、披萨和酒馆' },
  { id: 'western-steak', zh: '西餐和牛排' },
] as const;
export const ALL_CUISINES_ID = 'all';
export const inCuisine = (places: FoodPlace[], cuisine: string) =>
  cuisine === ALL_CUISINES_ID ? places : places.filter(p => (p.cuisines ?? []).includes(cuisine));

/** Name order, so no place is ranked above another (same as the website). */
export const placesFor = (places: FoodPlace[], occasion: string) =>
  places.filter(p => occasion === ALL_RESTAURANTS_ID || p.occasions.some(o => o.id === occasion)).sort((a, b) => a.name.localeCompare(b.name));

/** Restaurant photos live on the website, e.g. https://hamiltonlocal.nz/photos/food-banh-mi-caphe.webp */
export const photoUrl = (p: FoodPlace) => (p.photo ? `https://hamiltonlocal.nz/photos/${p.photo}` : undefined);
/** Website object-position "72% 50%" -> expo-image contentPosition. */
export function photoPosition(p: FoodPlace) {
  const [left, top] = (p.photoPosition ?? '').split(/\s+/);
  return /%$/.test(left ?? '') && /%$/.test(top ?? '') ? { left: left as `${number}%`, top: top as `${number}%` } : ('center' as const);
}

/** "Starbucks Chartwell, Hamilton (branch: https://...)" -> "Starbucks Chartwell, Hamilton" */
export const cleanWhere = (text: string) => String(text || '').replace(/\s*\((?:[^()]*https?:\/\/[^()]*)\)/g, '').trim();
