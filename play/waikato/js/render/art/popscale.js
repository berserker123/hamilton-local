// Population as the art and the banners see it. The city art classes, metro spill and banner floors were tuned on
// US metros (a metropolis starts at 1.5 million; the national view shows banners for 2 million+). A regional map
// sets world.json `pop_scale` so its towns land in the same art classes (Hamilton, ~175k, as a metropolis) and
// `banner_pop_scale` so the banner floors fit its towns (the whole-region view shows towns of ~8k+: 2 million ÷ 250). Only
// comparisons with those thresholds use these; every number shown to people is the real population.

let K = 1;
let KB = 1;

/** Set from world.json `pop_scale` and `banner_pop_scale` (default 1: the original US map). */
export function setPopScale(k, bannerK = k) {
  K = Number.isFinite(k) && k > 0 ? k : 1;
  KB = Number.isFinite(bannerK) && bannerK > 0 ? bannerK : K;
}

/** The art scale in use (pseudo-cities built at art scale divide by it). */
export const popScale = () => K;

/** A real population scaled for the art thresholds; non-numbers pass through unchanged. */
export const artPop = (p) => (typeof p === "number" ? p * K : p);

/** A real population scaled for the banner floors; non-numbers pass through unchanged. */
export const bannerPop = (p) => (typeof p === "number" ? p * KB : p);
