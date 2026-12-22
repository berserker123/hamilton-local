// The Almanac's "Licences" page: the notices the code and the data licences ask a public copy to show.
// The Stats NZ sentence is its own wording for adapted data (stats.govt.nz/about-us/copyright); keep it as it is.
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

const CC_BY = "https://creativecommons.org/licenses/by/4.0/";
const OSM = "https://www.openstreetmap.org/copyright";
const ODBL = "https://opendatacommons.org/licenses/odbl/1-0/";

export const licencesHtml = () => `
  <h4>Stats NZ</h4>
  <p>This work is based on/includes Stats NZ’s data which are licensed by Stats NZ for reuse under the
  ${link(CC_BY, "Creative Commons Attribution 4.0 International")} licence.</p>
  <p>The data were changed for this map: areas were added up into towns and districts, medians were estimated inside
  income and age bands, and boundaries were simplified onto hexes. <b>GDP below the regional level is this map's own
  estimate, not an official Stats NZ figure.</b> Stats NZ has not reviewed or endorsed this map.</p>
  <h4>OpenStreetMap</h4>
  <p>Rivers and land cover © ${link(OSM, "OpenStreetMap contributors")}, available under the
  ${link(ODBL, "Open Database Licence (ODbL) 1.0")}. The river lines and land-cover values worked out from OpenStreetMap
  are offered under the same licence: they are in ${link("data/world.json", "world.json")} and
  ${link("data/lenses.json", "lenses.json")}, explained in ${link("data/README.txt", "the data notes")}.</p>
  <h4>NOAA</h4>
  <p>Elevation and sea depth come from NOAA's ETOPO1 model, which is in the public domain.</p>
  <h4>Code and artwork</h4>
  <p>Adapted from ${link("https://karpathy.ai/usaciv/", "usaciv")}, © 2026 Andrej Karpathy, under the
  ${link("LICENSE.txt", "MIT licence")}. Andrej Karpathy is not involved in this version.</p>
  <p>The look is inspired by strategy games, but the icons and map art are drawn in code. This map is not affiliated with or
  endorsed by any game publisher.</p>`;
