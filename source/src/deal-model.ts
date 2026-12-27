export type Deal = { art: string; zh: string; en: string; store: string; price: number; unit?: string; vsZh?: string; vsEn?: string; vs?: number; until?: string; long?: boolean; url?: string; cat?: string };

/** The chain behind a shop name: only New World is priced at a named branch. */
export const chainOf = (store: string) => (store.startsWith('New World') ? 'New World' : store);

/** Name to show beside the dearer price. */
export const vsLabel = (deal: Deal, zh: boolean) => (zh ? (deal.vsZh ?? '').replace(/ ?卖$/, '') : deal.vsEn ?? '');

/** Dollars saved, only when the other price is another shop's price for the same pack.
 *  Labels that name a pack size, an earlier price or another model ("PAK'nSAVE 18 个", "黑五价", "近 3 个月最低")
 *  are not a like-for-like saving, so they give null. */
export function saving(deal: Deal): number | null {
  if (deal.vs == null || deal.vsZh == null) return null;
  const label = vsLabel(deal, true);
  // 2026-12-28: a Woolworths-only week compares with the mailer's own "was" price (price + the printed Save).
  if (label === '传单原价' || label === '特价前') { const c = Math.round(deal.vs * 100) - Math.round(deal.price * 100); return c > 0 ? c / 100 : null; }
  const shop = /^[A-Za-z' ]+$/.test(label) || label === 'Mitre 10' || label === '别家';
  const cents = Math.round(deal.vs * 100) - Math.round(deal.price * 100);
  return shop && cents > 0 ? cents / 100 : null;
}

/** Shops in a list of deals, the one with the most deals first. */
export function chainsIn(deals: Deal[]) {
  const count = new Map<string, number>();
  for (const deal of deals) count.set(chainOf(deal.store), (count.get(chainOf(deal.store)) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}
