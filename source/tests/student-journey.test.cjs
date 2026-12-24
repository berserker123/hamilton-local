const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

test('the road has one stop for each numbered section of the student guide, in order', () => {
  const headings = [...read('src/data/talk-long/hamilton-student-start-2027.md').matchAll(/^## [一二三四五六七八九]、(.+)$/gm)].map(m => m[1]);
  const block = /export const STOPS = \[([\s\S]*?)\n\];/.exec(read('src/StudentJourney.tsx'))[1];
  const stops = [...block.matchAll(/\{ zh: '([^']+)'/g)].map(m => m[1]);
  assert.equal(stops.length, headings.length);
  // The short stop name shares its key words with the section title.
  stops.forEach((stop, i) => assert.ok(headings[i].includes(stop) || headings[i].includes(stop.slice(-2)), stop + ' / ' + headings[i]));
});

test('the scroll scene ships in its own file and never hides article content', () => {
  const player = read('src/student-journey.ts');
  assert.ok(!/ScrollTrigger/.test(read('src/StudentJourney.tsx') + read('src/gsap-motion.ts')), 'other pages do not load ScrollTrigger');
  assert.match(read('build.mjs'), /generated=\['app\.js','journey\.js'/);
  const body = player.slice(player.indexOf('if (!body) return;'));
  assert.ok(!/opacity|autoAlpha|display|visibility/i.test(body), 'cards in the article only move');
  assert.match(read('src/StudentJourney.tsx'), /reducedMotion\(\)/);
});
