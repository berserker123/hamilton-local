const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const at = day => Date.parse(day + 'T12:00:00+13:00');

test('the January notice shows until 31 January 2027 and then goes away', async () => {
  const { noticeOn } = await import('../src/site-notice.mjs');
  for (const day of ['2026-12-28', '2027-01-11', '2027-01-31']) assert.equal(noticeOn(at(day)), true, day);
  for (const day of ['2026-12-27', '2027-02-01']) assert.equal(noticeOn(at(day)), false, day);
});

test('the notice uses the same contact email as the footer', async () => {
  const { NOTICE_EMAIL } = await import('../src/site-notice.mjs');
  assert.ok(fs.readFileSync('src/ContactCard.tsx', 'utf8').includes(`EMAIL='${NOTICE_EMAIL}'`));
});
