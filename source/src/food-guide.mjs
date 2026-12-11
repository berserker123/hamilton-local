// 屯里食堂 Tron Eats: places to eat in Hamilton, grouped by occasion.

export const FOOD_OCCASIONS = [
  { id: 'parents', zh: '带爸妈吃饭', en: 'With parents' },
  { id: 'birthday', zh: '过生日', en: 'Birthdays' },
  { id: 'kids', zh: '带娃吃饭', en: 'With kids' },
  { id: 'date', zh: '约会和纪念日', en: 'Date night' },
  { id: 'group', zh: '十人以上聚餐', en: 'Groups of 10+' },
  { id: 'client', zh: '请客户吃饭', en: 'Client meals' },
  { id: 'solo', zh: '一个人吃', en: 'Eating solo' },
  { id: 'vegetarian', zh: '素食', en: 'Vegetarian' },
  { id: 'everyday', zh: '日常好吃', en: 'Everyday eats' },
  { id: 'trending', zh: '网红打卡', en: 'Trending' },
];

/** Cuisine row (Frank 2026-12-11): a place can sit in several; hot pot and malatang count as Chinese. */
export const FOOD_CUISINES = [
  { id: 'chinese', zh: '中餐', en: 'Chinese' },
  { id: 'southeast-asian', zh: '东南亚', en: 'Southeast Asian' },
  { id: 'japanese-korean', zh: '日料和韩餐', en: 'Japanese & Korean' },
  { id: 'cafe-dessert', zh: '咖啡馆、早午餐和甜品', en: 'Cafes, brunch & dessert' },
  { id: 'burgers-pizza-pub', zh: '汉堡、披萨和酒馆', en: 'Burgers, pizza & pubs' },
  { id: 'western-steak', zh: '西餐和牛排', en: 'Western & steak' },
];
export const DEFAULT_CUISINE = 'all';

export function isCuisine(id) {
  return id === DEFAULT_CUISINE || FOOD_CUISINES.some(c => c.id === id);
}

/** Places in one cuisine; "all" keeps every place, including those with no cuisine group. */
export function inCuisine(places, cuisineId) {
  return cuisineId === DEFAULT_CUISINE ? places : places.filter(p => (p.cuisines || []).includes(cuisineId));
}

/** Counts for the cuisine row, computed on the places the occasion row already picked. */
export function cuisineCounts(places) {
  return Object.fromEntries([[DEFAULT_CUISINE, places.length], ...FOOD_CUISINES.map(c => [c.id, inCuisine(places, c.id).length])]);
}

export const PERKS_ID = 'perks';
/** "全部餐厅" (Frank 2026-12-11): first button in the occasion row on the dining page only; not a real occasion,
 *  so it stays out of FOOD_OCCASIONS and the homepage / LivingHub / search that read that list. */
export const ALL_RESTAURANTS_ID = 'all';
export const DEFAULT_OCCASION = 'parents';

export function isOccasion(id) {
  return id === PERKS_ID || id === ALL_RESTAURANTS_ID || FOOD_OCCASIONS.some(o => o.id === id);
}

/** Places tagged with this occasion, in name order so no place is ranked above another. "all" keeps every place. */
export function placesFor(places, occasionId) {
  return places
    .filter(p => occasionId === ALL_RESTAURANTS_ID || p.occasions.some(o => o.id === occasionId))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function reasonFor(place, occasionId) {
  return place.occasions.find(o => o.id === occasionId) || null;
}

/** "Starbucks Chartwell, Hamilton (branch: https://...)" -> "Starbucks Chartwell, Hamilton" */
export function cleanWhere(text) {
  return String(text || '').replace(/\s*\((?:[^()]*https?:\/\/[^()]*)\)/g, '').trim();
}

export function occasionCounts(places) {
  return Object.fromEntries(FOOD_OCCASIONS.map(o => [o.id, placesFor(places, o.id).length]));
}

/** Random pick for the ��ҡһ���� button; never repeats the last pick when there is a choice. */
export function pickRandom(places, lastId, rnd = Math.random) {
  const pool = places.length > 1 ? places.filter(p => p.id !== lastId) : places;
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : null;
}
