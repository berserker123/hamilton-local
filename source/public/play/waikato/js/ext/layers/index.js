// Map-art extension: tile improvements (Interstates and major highways, railroads, ports, airports),
// military forts and restricted ground, wonders and protected land, and freight trade routes, each as a static layer
// drawn into the cached map (nothing animates; an idle map draws no frames), with a switch in the "Map" menu.
//
// Data: infrastructure.json, military.json, wonders.json and trade.json (loaded eagerly by main.js right after the
// first frame; app.loadData returns the same promise). A missing file (null) leaves its layers off and their switches
// harmless. Defaults: roads, rail, ports & airports, military and wonders on (roads, rail and hubs only from the region
// view in: see each layer's minRpx), trade routes off.
import { createModel } from "./model.js";
import { makeLayers } from "./layers.js";
import { tips } from "./tips.js";

// Layers with no data on this map (the US map's DoD forts and FAF5 freight routes): kept in the code, left out of
// the Map menu and never requested.
const HIDDEN = new Set(["military", "trade"]);

const ALL_TOGGLES = [
  { id: "roads", label: "Roads", icon: "t-road", def: true, title: "Major roads and highways, as map art", layers: ["roads"] },
  { id: "rail", label: "Railroads", icon: "t-rail", def: true, title: "Main rail lines, as map art", layers: ["rail"] },
  { id: "hubs", label: "Ports & airports", icon: "d-harbor", def: true, title: "The main ports and airports", layers: ["hubs"] },
  { id: "military", label: "Military", icon: "m-army", def: true, title: "DoD installations as forts, the largest ranges as restricted ground", layers: ["forts", "restricted", "plates"] },
  { id: "wonders", label: "Landmarks", icon: "w-landmark", def: true, title: "Landmarks, parks and universities, each picked by a published rule", layers: ["wonders", "protected", "plates"] },
  { id: "trade", label: "Trade routes", icon: "t-trade", def: false, title: "The 40 largest freight flows between states (FAF5 estimates)", layers: ["trade"] },
];
const TOGGLES = ALL_TOGGLES.filter((t) => !HIDDEN.has(t.id));

export function install(app) {
  const model = createModel(app.w);
  const on = Object.fromEntries(ALL_TOGGLES.map((t) => [t.id, t.def && !HIDDEN.has(t.id)]));
  const layers = makeLayers(model, on, { tips, app });
  for (const l of layers) app.registerStaticLayer(l);

  for (const t of TOGGLES) {
    app.ui.addMapToggle({
      id: t.id, label: t.label, icon: t.icon, title: t.title, default: t.def,
      get: () => on[t.id],
      set: (v) => {
        on[t.id] = !!v;
        app.requestDraw();
      },
    });
  }

  const apply = (name, data) => {
    model.setData(name, data);
    app.requestDraw();
  };
  for (const name of ["infrastructure", "military", "wonders", "trade"].filter((n) => !HIDDEN.has(n))) {
    if (app.data[name] !== undefined) apply(name, app.data[name]);
    else app.loadData(name).then((d) => apply(name, d), (err) => console.warn(`map layers: ${name} failed to load`, err));
  }

  // For debugging and the gallery: the model and switches.
  app.mapArt = { model, on, layers };
}
