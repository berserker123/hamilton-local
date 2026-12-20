// Prosperity advisor: personal incomes, weekly rents and unemployment. Home values, rent burden and poverty have their own sections when the
// data model has them (the Waikato map has none yet).
import { esc, fin, colorScale, RAMPS } from "../core/util.js";
import { money, dollars, pct, int, count3, fmtShort } from "../core/fmt.js";
import { barList, histogram, rampLegend } from "../core/charts.js";
import { createTable } from "../core/table.js";
import { createScatter } from "../core/scatter.js";
import { section, tiles, segmented, lensButton, sourcesHtml, topBy, bothEnds, frameBtn, minPop } from "../core/view.js";
import { rowsHighlight } from "../core/data.js";
import { T } from "../../../terms.js";

export function mount(ctx) {
  const { app, data, el, link } = ctx;
  const n = data.nat;
  const { metros, counties } = data.levels;
  const METRO_MIN = minPop(250000), BIG_METRO = minPop(500000);

  el.insertAdjacentHTML("beforeend", tiles([
    { label: "Median income", value: dollars(n.median_income), sub: "per person, 15 and over" },
    ...(fin(n.home_value) ? [{ label: "Median home", value: money(n.home_value), sub: `${(n.home_value / n.median_income).toFixed(1)}× income` }] : []),
    ...(fin(n.median_rent) ? [{ label: "Median rent", value: dollars(n.median_rent), sub: "a week, March 2023" }] : []),
    { label: "Unemployment", value: pct(n.unemployment), sub: data.vintage },
  ]));

  // --- incomes and unemployment: both ends of the ranking, by district or town ------------------------------------
  function ranking({ title, note, key, fmt, tone = () => null, ends: [highLabel, lowLabel] }) {
    const body = section(el, { title, note });
    const host = document.createElement("div");
    let lvKey = "states";
    segmented(body, { label: "Areas", value: lvKey, options: [{ value: "states", label: T.states }, { value: "metros", label: `${T.cities} of ${count3(BIG_METRO)}+` }], onChange: (v) => { lvKey = v; draw(); } });
    body.appendChild(host);
    function draw() {
      host.innerHTML = "";
      const lvR = data.levels[lvKey];
      const { high, low } = bothEnds(lvR.rows, (r) => r.v[key], { min: lvKey === "states" ? 0 : BIG_METRO });
      const mk = (list) => list.map((x) => ({ key: x.r.key, label: x.r.name, sub: lvKey === "metros" ? x.r.sub : `${count3(x.r.v.population)} people`, value: x.v, text: fmt(x.v), tone: tone(x.v), row: x.r }));
      const o = { max: Math.max(...high.map((x) => x.v)), onHover: (r) => link.hover(r ? rowsHighlight(lvR, [r.row]) : null), onClick: (r) => lvR.focus(r.row) };
      host.insertAdjacentHTML("beforeend", `<h4 class="adv-h4">${highLabel}</h4>`);
      barList(host, { ...o, rows: mk(high), ariaLabel: `${title}: ${highLabel.toLowerCase()}` });
      host.insertAdjacentHTML("beforeend", `<h4 class="adv-h4">${lowLabel}</h4>`);
      barList(host, { ...o, rows: mk(low), ariaLabel: `${title}: ${lowLabel.toLowerCase()}` });
    }
    draw();
  }
  ranking({
    title: "Personal income", key: "median_income", fmt: dollars, ends: ["Highest", "Lowest"],
    note: `Median personal income of people 15 and over (${esc(data.vintage)}): half earn more, half less. It counts everyone, including students and retired people, so it is not a wage, nor what a household earns.`,
  });
  if (metros.field("median_rent")) ranking({
    title: "Weekly rent", key: "median_rent", fmt: dollars, ends: ["Highest", "Lowest"],
    note: `Median weekly rent that renting households were paying in March 2023 (${esc(data.vintage)}). It includes long-standing and social-housing tenancies, so a new tenancy today usually costs more.`,
  });
  ranking({
    title: "Unemployment", key: "unemployment", fmt: pct, ends: ["Highest", "Lowest"],
    tone: (v) => (v > n.unemployment * 1.03 ? "bad" : v < n.unemployment * 0.97 ? "good" : null),
    note: `Unemployed ÷ labour force (${esc(data.vintage)}). Green is below the ${T.region} rate of ${pct(n.unemployment)}, red above it.`,
  });

  // --- income vs home value -------------------------------------------------------------------------------------
  const homes = [metros, counties].some((l) => l?.field("home_value")) ? homeCosts() : null;
  function homeCosts() {
    const aBody = section(el, { title: "What a home costs", note: "Median home value against median personal income. The dashed lines mark 3, 5 and 8 years of income: above them, homes are harder to afford. Drag a rectangle to select places; hover the map to find one here." });
    const aCtl = document.createElement("div");
    aCtl.className = "adv-row";
    aBody.appendChild(aCtl);
    let level = counties ? "counties" : "metros";
    segmented(aCtl, { label: "Places", value: level, options: [...(counties ? [{ value: "counties", label: T.counties }] : []), { value: "metros", label: T.cities }], onChange: (v) => { level = v; drawAfford(); } });
    for (const [id, label] of [["income", "Income lens"], ["home", "Home value lens"]]) {
      const b = lensButton(app, id, label);
      if (b) aCtl.appendChild(b);
    }
    const ratioDomain = [2, 10];
    const ratioColor = colorScale({ type: "seq", domain: ratioDomain, ramp: RAMPS.heat });
    const lv = () => data.levels[level];
    const inc = (r) => (level === "counties" ? r.v.income : r.v.median_income);
    const ratioOf = (r) => (fin(r.v.home_value) && fin(inc(r)) && inc(r) > 0 ? r.v.home_value / inc(r) : null);
    const scatter = createScatter(aBody, {
      height: 310, points: [],
      x: { label: "Median personal income", fmt: money, log: true },
      y: { label: "Median home value", fmt: money, log: true },
      size: { label: "Population", fmt: count3, max: 14, min: 1.4 },
      refLines: [{ k: 3, label: "3×" }, { k: 5, label: "5×" }, { k: 8, label: "8×" }],
      color: (c) => ratioColor(c), colorLabel: "Home ÷ income", colorFmt: (v) => `×${(+v).toFixed(1)}`,
      onHover: (p) => { link.hover(p ? rowsHighlight(lv(), [p.row]) : null); affTable.setHot(p ? p.key : null, false); },
      onClick: (p) => lv().focus(p.row),
      onBrush: (set) => {
        const sel = set ? lv().rows.filter((r) => set.has(r.key)) : [];
        link.base(sel.length ? rowsHighlight(lv(), sel, { dim: true }) : null, { frame: sel.length > 1 });
        affTable.setSelected(set);
        selInfo.innerHTML = sel.length ? `<b>${int(sel.length)}</b> ${lv().label.toLowerCase()} selected · ${count3(sel.reduce((a, r) => a + (r.v.population || 0), 0))} people ${frameBtn()}<button type="button" class="adv-mini" data-clear>Clear</button>` : "";
      },
    });
    aBody.insertAdjacentHTML("beforeend", rampLegend({ ramp: RAMPS.heat, domain: ratioDomain, fmt: (v) => `×${v}`, label: "Home value ÷ income" }));
    const selInfo = document.createElement("div");
    selInfo.className = "adv-brushinfo";
    aBody.appendChild(selInfo);
    const clearSel = () => { scatter.setSelected(null); affTable.setSelected(null); link.base(null); selInfo.innerHTML = ""; };
    selInfo.addEventListener("click", (e) => { if (e.target.closest("[data-clear]")) clearSel(); });
    aBody.insertAdjacentHTML("beforeend", `<h4 class="adv-h4">Affordability table</h4>`);
    const affTable = createTable(aBody, {
      caption: "Home value to income", rank: true, maxHeight: 260, rows: [], search: "Search places",
      columns: [
        { key: "name", label: "Place", align: "l", value: (r) => r.name, html: (r) => `${esc(r.name)} <span class="sub">${esc(r.sub)}</span>` },
        { key: "inc", label: "Income", value: inc, text: (r) => money(inc(r)) },
        { key: "home", label: "Home", value: (r) => r.v.home_value, text: (r) => money(r.v.home_value) },
        { key: "ratio", label: "Ratio", value: (r) => ratioOf(r), html: (r) => fin(ratioOf(r)) ? `<span class="dot" style="background:${ratioColor(ratioOf(r))}"></span>×${ratioOf(r).toFixed(1)}` : "–" },
      ],
      sort: { key: "ratio", dir: "desc" },
      onHover: (r) => { link.hover(r ? rowsHighlight(lv(), [r]) : null); scatter.setHot(r ? r.key : null); },
      onClick: (r) => lv().focus(r),
    });
    function drawAfford() {
      clearSel();
      const rows = lv().rows.filter((r) => fin(ratioOf(r)));
      scatter.update({
        points: rows.map((r) => ({ key: r.key, x: inc(r), y: r.v.home_value, s: r.v.population, c: ratioOf(r), label: r.name, sub: r.sub, row: r })),
        labels: topBy(rows, (r) => r.v.population, { n: 6 }).map((x) => x.r.key),
      });
      affTable.setRows(rows);
    }
    drawAfford();
    return { scatter, affTable, clearSel, lv };
  }

  // --- poverty --------------------------------------------------------------------------------------------------
  let povHist = null;
  if (counties?.field("poverty")) {
    const pBody = section(el, { title: "Poverty", note: "Census areas by the share of people below the poverty line. Hover a bar to outline those areas; the table lists them all." });
    const pCtl = document.createElement("div");
    pCtl.className = "adv-row";
    pBody.appendChild(pCtl);
    const lb = lensButton(app, "poverty", "Poverty lens");
    if (lb) pCtl.appendChild(lb);
    const pHost = document.createElement("div");
    pBody.appendChild(pHost);
    const regionPov = (() => {
      let a = 0, w = 0;
      for (const r of counties.rows) if (fin(r.v.poverty) && fin(r.v.population)) { a += r.v.poverty * r.v.population; w += r.v.population; }
      return w ? a / w : null;
    })();
    povHist = histogram(pHost, {
      values: counties.rows.map((r) => ({ key: r.key, v: r.v.poverty, w: r.v.population })), bins: 30, domain: [0, 0.45], height: 120,
      fmt: (v) => fmtShort("pct", v), unitLabel: "areas", label: "Histogram of poverty rates by census area",
      colorOf: (_, t) => colorScale({ type: "seq", domain: [0, 1], ramp: RAMPS.heat })(t),
      markers: fin(regionPov) ? [{ v: regionPov, label: `${T.region} ${pct(regionPov)}` }] : [],
      onHover: (bin) => link.hover(bin ? rowsHighlight(counties, bin.keys.map((k) => counties.byKey.get(k)), { dim: true }) : null),
    });
    const povTable = createTable(pBody, {
      caption: "Poverty rates by census area", rank: true, maxHeight: 240, rows: counties.rows.filter((r) => fin(r.v.poverty)), search: "Search areas",
      columns: [
        { key: "name", label: T.county, align: "l", value: (r) => r.name, html: (r) => `${esc(r.name)} <span class="sub">${esc(r.sub)}</span>` },
        { key: "population", label: "People", value: (r) => r.v.population, text: (r) => count3(r.v.population) },
        { key: "poverty", label: "Poverty", value: (r) => r.v.poverty, text: (r) => pct(r.v.poverty), bar: { max: 0.5, color: "rgba(232,119,74,.4)" } },
        { key: "income", label: "Income", value: (r) => r.v.income, text: (r) => money(r.v.income) },
      ],
      sort: { key: "poverty", dir: "desc" },
      onHover: (r) => link.hover(r ? rowsHighlight(counties, [r]) : null),
      onClick: (r) => counties.focus(r),
    });
    ctx.cleanup(() => povTable.destroy());
  }

  // --- rent -----------------------------------------------------------------------------------------------------
  if (metros.field("rent_burden")) {
    const rBody = section(el, { title: "Rent burden by town", note: `Median yearly rent ÷ median personal income, for towns of ${count3(METRO_MIN)}+ people. A ratio of two medians: a rough guide, not the share of renters who struggle.` });
    const rentRows = (list) => list.map((x) => ({ key: x.r.key, label: x.r.name, sub: dollars(x.r.v.median_rent), value: x.v, text: pct(x.v), row: x.r }));
    const rOpts = { onHover: (r) => link.hover(r ? rowsHighlight(metros, [r.row]) : null), onClick: (r) => metros.focus(r.row) };
    const hi = topBy(metros.rows, (r) => r.v.rent_burden, { n: 10, min: METRO_MIN });
    const lo = topBy(metros.rows, (r) => r.v.rent_burden, { n: 5, min: METRO_MIN, asc: true });
    const rmax = Math.max(...hi.map((x) => x.v));
    rBody.insertAdjacentHTML("beforeend", `<h4 class="adv-h4">Heaviest</h4>`);
    barList(rBody, { ...rOpts, rows: rentRows(hi), max: rmax, ariaLabel: "Heaviest rent burden" });
    rBody.insertAdjacentHTML("beforeend", `<h4 class="adv-h4">Lightest</h4>`);
    barList(rBody, { ...rOpts, rows: rentRows(lo), max: rmax, ariaLabel: "Lightest rent burden" });
  }

  el.insertAdjacentHTML("beforeend", sourcesHtml(data, ["statsnz_census", "statsnz_households"], [
    "Rotorua, Taupō, Waitomo and Ōtorohanga districts reach into neighbouring regions: only their Waikato part is counted, so their figures differ from those of the whole district.",
    "Median incomes are estimated inside the census income bands, so treat small gaps between places as ties.",
    "Unemployment is the census figure for March 2023, counted where people live. It differs from Stats NZ's quarterly labour force survey.",
    "Median rents are estimated inside the census rent bands and rounded to $10, except in towns that are a single census area, where Stats NZ publishes the figure.",
    "Home prices and what households earn are not on this map yet.",
  ]));

  return {
    onMapHover(h) {
      const r = homes && h.cell >= 0 ? homes.lv().rowAtCell(h.cell) : null;
      homes?.scatter.setHot(r ? r.key : null);
      homes?.affTable.setHot(r ? r.key : null);
      if (povHist && counties) {
        const c = h.cell >= 0 ? counties.rowAtCell(h.cell) : null;
        povHist.setHot(c ? povHist.binOf(c.v.poverty)?.i ?? null : null);
      }
    },
    onEscape() {
      if (homes?.scatter.selected) { homes.clearSel(); return true; }
      return false;
    },
  };
}
