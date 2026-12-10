import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bracket, hm, isHoursManifest, nzClock, nzInstant, phase, sunAltitude, sunDay } from '../src/lib/hours.ts';

const manifest = JSON.parse(await readFile(new URL('../assets/hours/waikato-river/manifest.json', import.meta.url), 'utf8'));
const frames = ['0000', '0545', '1300', '2045'];

test('bundled manifest is valid; broken ones are rejected', () => {
  assert.ok(isHoursManifest(manifest));
  assert.ok(!isHoursManifest({ ...manifest, frames: ['1300', '0545'] }), 'unsorted');
  assert.ok(!isHoursManifest({ ...manifest, frames: ['0000', '2460'] }), 'bad time');
  assert.ok(!isHoursManifest({ ...manifest, baseUrl: 'http://example.com/' }), 'not https');
  assert.ok(!isHoursManifest({ ...manifest, baseUrl: 'https://example.com/x' }), 'no trailing slash');
  assert.ok(!isHoursManifest('<html>'));
  assert.ok(isHoursManifest({ ...manifest, baseUrl: 'https://hamiltonlocal.nz/app-data/v1/hours/waikato-river/' }));
});

test('bracket picks the frames either side, wrapping past midnight', () => {
  assert.deepEqual(bracket(frames, 0), { a: 0, b: 1, mix: 0 });
  assert.deepEqual(bracket(frames, 345), { a: 1, b: 2, mix: 0 });
  assert.equal(bracket(frames, 780 + (1245 - 780) / 2).mix, 0.5);
  // 20:45 → 00:00 next day spans 195 minutes
  assert.deepEqual(bracket(frames, 1245), { a: 3, b: 0, mix: 0 });
  const late = bracket(frames, 1440 - 1);
  assert.equal(late.a, 3); assert.equal(late.b, 0); assert.ok(Math.abs(late.mix - 194 / 195) < 1e-9);
  assert.deepEqual(bracket(frames, 1440), bracket(frames, 0));
  // frames that do not start at midnight
  const b = bracket(['0600', '1800'], 60);
  assert.equal(b.a, 1); assert.equal(b.b, 0); assert.equal(b.mix, 7 / 12);
});

test('NZ clock handles daylight saving both ways', () => {
  // NZDT (UTC+13) in December, NZST (UTC+12) in July
  assert.equal(nzInstant('2026-12-21', 12 * 60).toISOString(), '2026-12-20T23:00:00.000Z');
  assert.equal(nzInstant('2026-07-01', 12 * 60).toISOString(), '2026-07-01T00:00:00.000Z');
  assert.deepEqual(nzClock(new Date('2026-12-20T23:30:00Z')), { date: '2026-12-21', minutes: 750 });
  assert.deepEqual(nzClock(new Date('2026-07-01T11:59:00Z')), { date: '2026-07-01', minutes: 1439 });
  // Day after DST starts (27 Sep 2026): 08:00 NZDT = 19:00Z the day before
  assert.equal(nzInstant('2026-09-28', 8 * 60).toISOString(), '2026-09-27T19:00:00.000Z');
});

test('sun times for Hamilton look right', () => {
  const s = sunDay('2026-12-21', manifest.lat, manifest.lng);
  // Summer solstice: sunrise ~5:53, sunset ~20:30–20:40 NZDT
  assert.ok(s.sunrise > 5 * 60 + 35 && s.sunrise < 6 * 60, hm(s.sunrise));
  assert.ok(s.sunset > 20 * 60 + 20 && s.sunset < 20 * 60 + 50, hm(s.sunset));
  assert.ok(s.noon > 13 * 60 && s.noon < 13 * 60 + 30, hm(s.noon));
  assert.ok(s.goldenMorningEnd > s.sunrise && s.goldenEveningStart < s.sunset);
  const w = sunDay('2026-06-21', manifest.lat, manifest.lng);
  // Winter solstice: sunrise ~7:30, sunset ~17:10 NZST
  assert.ok(w.sunrise > 7 * 60 + 15 && w.sunrise < 7 * 60 + 45, hm(w.sunrise));
  assert.ok(w.sunset > 17 * 60 && w.sunset < 17 * 60 + 25, hm(w.sunset));
  console.log('Dec 21', hm(s.sunrise), hm(s.noon), hm(s.sunset), '| Jun 21', hm(w.sunrise), hm(w.sunset));
});

test('phase labels follow the sun', () => {
  const { noon } = sunDay('2026-12-21', manifest.lat, manifest.lng);
  const at = m => phase(sunAltitude('2026-12-21', m, manifest.lat, manifest.lng), m, noon);
  assert.equal(at(0), '夜晚');
  assert.equal(at(13 * 60), '白天');
  assert.equal(at(5 * 60 + 50), '黎明');
  assert.equal(at(6 * 60), '日出');
  assert.equal(at(20 * 60 + 40), '暮色');
  assert.equal(hm(1439.6), '0:00');
  assert.equal(hm(345), '5:45');
});
