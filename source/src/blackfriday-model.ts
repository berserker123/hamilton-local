export type Verdict = '真优惠' | '一般' | '先别急' | '待核实';
export type TaxFreeOffer = {
  price: number;
  storeZh: string;
  storeEn: string;
  url: string;
  includesSurcharge?: boolean;
};
export type Deal = {
  id: string; name: string; nameZh: string; category: string; store: string;
  salePrice: number; typicalPrice: number | null; lowestPrice90d: number | null;
  historyVerified: boolean; raisedBeforeSale?: boolean; regularPromo?: boolean;
  historyScope?: 'market' | 'retailer';
  currentPriceRecheck?: { status: string }; offerNote?: string; offerNoteEn?: string;
  taxFreeOffer?: TaxFreeOffer;
  blackFridayConfirmed: boolean; saleEnds: string | null; checkedAt: string; addedAt: string;
  productUrl: string; priceSpyUrl: string | null; sources: string[]; historyNote: string;
  gift?: boolean;
};
export const CATEGORIES = [
  ['数码', 'Tech'], ['家电', 'Appliances'], ['家居家具', 'Home & furniture'], ['美妆个护', 'Beauty & care'],
  ['母婴玩具', 'Baby & toys'], ['收藏潮玩', 'Collectibles'], ['户外运动', 'Outdoors & sport'], ['其他', 'Other'],
] as const;
// Festive page (Frank, 2026-12-10/11): home, tech and toys, plus Christmas gifts by price band.
export const FESTIVE_CATEGORIES = [['家居', 'Home'], ['数码', 'Tech'], ['玩具', 'Toys']] as const;
export type GiftBand = '10-20' | '20-50' | '50-100' | '100+';
export const GIFT_BANDS: ReadonlyArray<readonly [GiftBand, string, string]> = [
  ['10-20', '$10–20', '$10–20'], ['20-50', '$20–50', '$20–50'], ['50-100', '$50–100', '$50–100'], ['100+', '$100 以上', '$100+'],
];
// Bands include the upper bound: $20 is in 10–20, $50 in 20–50, $100 in 50–100. Under $10 is not a gift band.
export function giftBand(price: number): GiftBand | null {
  if (!(price >= 10)) return null;
  if (price <= 20) return '10-20';
  if (price <= 50) return '20-50';
  if (price <= 100) return '50-100';
  return '100+';
}

const DEAL_SYNONYMS: Array<[RegExp, string]> = [
  [/\bplaystation\b/i, 'ps5'],
  [/\bair\s*pods?\b/i, 'airpods'],
  [/\bmac\s*book\b/i, 'macbook'],
  [/\bpokemon\b|宝可梦/i, 'pokemon'],
  [/\bdewalt\b|得伟/i, 'dewalt'],
  [/\bkarcher\b|凯驰/i, 'karcher'],
  [/\bdyson\b|戴森/i, 'dyson'],
  [/\blego\b|乐高/i, 'lego'],
  [/\bsony\b|索尼/i, 'sony'],
  [/\bapple\b|苹果/i, 'apple'],
];

export function matchesDealQuery(deal: Pick<Deal, 'id' | 'name' | 'nameZh' | 'store' | 'category'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = `${deal.nameZh} ${deal.name} ${deal.store} ${deal.category} ${deal.id}`.toLowerCase();
  if (hay.includes(q)) return true;
  for (const [pattern, canonical] of DEAL_SYNONYMS) {
    if (pattern.test(q) && hay.includes(canonical)) return true;
  }
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.length > 1 && tokens.every(tok => hay.includes(tok));
}

export function realDiscount(deal: Deal): number | null {
  if (!deal.historyVerified || deal.typicalPrice == null || deal.typicalPrice <= 0) return null;
  return Math.round((1 - deal.salePrice / deal.typicalPrice) * 1000) / 10;
}
export function verdict(deal: Deal): Verdict {
  const discount = realDiscount(deal);
  if (discount == null || deal.lowestPrice90d == null) return '待核实';
  if (deal.salePrice >= deal.typicalPrice!) return '先别急';
  if (deal.salePrice <= deal.lowestPrice90d + 1) return '真优惠';
  if (deal.raisedBeforeSale && deal.salePrice >= deal.typicalPrice! - 1) return '先别急';
  return '一般';
}
export function selectDeals<T extends Deal>(deals: T[], category: string, store: string, sort: string, query = ''): T[] {
  const trimmed = query.trim();
  return deals.filter(d =>
    (category === 'all' || d.category === category)
    && (store === 'all' || d.store === store)
    && (!trimmed || matchesDealQuery(d, trimmed)),
  ).sort((a, b) => {
    if (sort === 'price') return a.salePrice - b.salePrice;
    if (sort === 'newest') return b.addedAt.localeCompare(a.addedAt);
    return (realDiscount(b) ?? -Infinity) - (realDiscount(a) ?? -Infinity) || a.id.localeCompare(b.id);
  });
}
