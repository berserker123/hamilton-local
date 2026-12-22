// The newest official figures for the whole region. They are typed in by hand from the Stats NZ tables named below and
// shown beside the map, never mixed into it: the map compares towns, and only the census covers every town.
// To update: change the figures, dates, table notes and links together, and CHECKED.
export const CHECKED = "19 December 2026";

export const LATEST = {
  population: {
    text: "536,100 people", when: "June 2026",
    // "Subnational population estimates: At 30 June 2026 (provisional)", table 1.
    detail: "Estimated resident population at 30 June 2026, provisional. It adds people the census missed, so it is not "
      + "directly comparable with the 2023 Census count used on the map.",
    source: "Stats NZ, Subnational population estimates",
    url: "https://www.stats.govt.nz/information-releases/subnational-population-estimates-at-30-june-2026/",
  },
  unemployment: {
    text: "6.3% unemployed", when: "September 2026 quarter",
    // "Household labour force survey: September 2026 quarter", table 6.
    detail: "Household Labour Force Survey, not seasonally adjusted (6.2% a year earlier). It is a sample survey, so it is "
      + "not directly comparable with the 2023 Census rate used on the map.",
    source: "Stats NZ, Labour market statistics",
    url: "https://www.stats.govt.nz/information-releases/labour-market-statistics-september-2026-quarter/",
  },
  gold: {
    text: "NZ$38.3B GDP", when: "year to March 2025",
    // The file the pipeline already uses (statsnz_rgdp), series RNAA.SG01NAC34B0103ZZB.
    detail: "Current prices, provisional. The map uses the year to March 2024, the latest with full industry detail.",
    source: "Stats NZ, Regional gross domestic product",
    url: "https://www.stats.govt.nz/information-releases/regional-gross-domestic-product-year-ended-march-2025/",
  },
};
