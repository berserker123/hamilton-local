const { test } = require('node:test');
const assert = require('node:assert/strict');

test('festive window uses NZ dates and a localhost-only preview hook', async () => {
  const w = await import('../src/festive-window.mjs');
  const before = Date.parse('2026-11-29T23:15:00+13:00');
  const start = Date.parse('2026-12-02T00:00:00+13:00');
  const mid = Date.parse('2026-12-26T23:59:00+13:00');
  const after = Date.parse('2026-12-27T00:00:00+13:00');
  assert.equal(w.nzDateString(before), '2026-11-29');
  assert.equal(w.isFestivePeriod(before), false);
  assert.equal(w.isFestivePeriod(start), true);
  assert.equal(w.isFestivePeriod(mid), true);
  assert.equal(w.isFestivePeriod(after), false);
  assert.equal(w.isEnded('2026-11-27', before), true);
  assert.equal(w.isEnded('2026-12-02', start), false);
  assert.equal(w.isEnded(null, before), false);
  assert.equal(w.showFestive({ now: before, hostname: '127.0.0.1', search: '?preview=festive' }), true);
  assert.equal(w.showFestive({ now: before, hostname: 'hamiltonlocal.nz', search: '?preview=festive' }), false);
  assert.equal(w.showFestive({ now: before }), false);
  assert.equal(w.showDealsTab({ now: after }), false);
  assert.equal(w.showDealsTab({ now: after, hostname: '127.0.0.1', search: '?preview=festive' }), true);
});
