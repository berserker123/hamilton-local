import credits from '../../assets/scenes/credits.json';

// The website's licensed "window" photos (source/src/window-scene-credits.json), left half of each 2400×675 strip.
const FILES: Record<string, number> = {
  gardens: require('../../assets/scenes/gardens.jpg'),
  'waikato-river': require('../../assets/scenes/waikato-river.jpg'),
  fairfield: require('../../assets/scenes/fairfield.jpg'),
  claudelands: require('../../assets/scenes/claudelands.jpg'),
  museum: require('../../assets/scenes/museum.jpg'),
  balloons: require('../../assets/scenes/balloons.jpg'),
  lake: require('../../assets/scenes/lake.jpg'),
};

export const SCENES = credits.map(c => ({ ...c, image: FILES[c.id] }));
/** CC0 needs no credit line (Frank's rule, 2026-12-08); CC BY / BY-SA get one small line. */
export const creditLine = (s: (typeof SCENES)[number]) => (s.license === 'CC0' ? '' : `${s.author} · ${s.license}`);
