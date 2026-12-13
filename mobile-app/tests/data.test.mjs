import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { splitAgenda } from '../scripts/export-data.mjs';
import { readRemote, isCurrent, todayNZ } from '../src/data/core.ts';
const json = async path => JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
test('agenda matches the website implementation and excludes skipped markets', async () => {
  const source = await json('../../source/src/events-and-markets.json');
  const website = await readFile(new URL('../../source/src/agenda-data.ts',import.meta.url),'utf8');
  const ts = await import('typescript');
  const moduleText = ts.transpile(website.replace("import DATA from './events-and-markets.json';",'').split('export const AGENDA')[0], { target:ts.ScriptTarget.ESNext, module:ts.ModuleKind.ESNext });
  const original = await import('data:text/javascript;base64,'+Buffer.from(moduleText).toString('base64'));
  const markets=['already_on_site','hamilton_new','waikato_other'].flatMap(key => source.markets[key]);
  assert.deepEqual(splitAgenda(source.events_this_week,markets),original.splitAgenda(source.events_this_week,markets));
  const fixture=[{ id:'regular',title_zh:'市集' },{ id:'festival',title_zh:'庆典',dates:['2026-12-09'] }];
  assert.deepEqual(splitAgenda([],fixture).picks.map(x => x.id),['festival']);
  assert.deepEqual(splitAgenda([],fixture).markets.map(x => x.id),['regular']);
});
test('bundled data preserves published content and never exports draft bodies',async () => {
  const source=await json('../../source/src/data/river-talk.json');
  const long=await json('../../source/src/data/talk-long.json');
  const output=await json('../assets/data/talk.json');
  assert.deepEqual(output.articles.map(x => x.id),source.articles.filter(x => !x.draft).map(x => x.id));
  for(const article of output.articles) if(article.format === 'long') assert.equal(article.markdown,long[article.id]);
  const food=await json('../assets/data/food.json');
  assert.deepEqual(food.places,(await json('../../source/src/data/food-guide.json')).places);
});
test('remote succeeds; HTTP, malformed JSON, invalid schema and offline fall back',async () => {
  const local=await json('../assets/data/events.json');
  const remote={ ...local,week_label_zh:'test-only fixture' };
  const successful=async (url,options) => { assert.equal(url,'https://hamiltonlocal.nz/app-data/v1/events.json');assert.ok(options.signal); return new Response(JSON.stringify(remote)); };
  assert.deepEqual(await readRemote('events',local,successful),remote);
  for(const fetcher of [async () => new Response('',{status:404}), async () => new Response('<html>'),async () => new Response('{}'),async () => {throw Error('offline');}]) assert.equal(await readRemote('events',local,fetcher),local);
});
test('expiry uses New Zealand date and includes the final day',() => {
  assert.equal(todayNZ(new Date('2026-12-08T11:30:00Z')),'2026-12-09');
  assert.equal(isCurrent('2026-12-09','2026-12-09'),true);
  assert.equal(isCurrent('2026-12-08','2026-12-09'),false);
  assert.equal(isCurrent(undefined,'2026-12-09'),true);
});
test('online talk articles keep the app-only English fields from the bundled copy', async () => {
  const { withBundledFields } = await import('../src/data/core.ts');
  const bundledTalk = { boards: [], alerts: [], news: [], articles: [{ id: 'a', titleZh: '旧', markdownEn: 'English' }] };
  const remote = { boards: [], alerts: [], news: [], articles: [{ id: 'a', titleZh: '新' }, { id: 'b', titleZh: '另一篇' }] };
  const merged = withBundledFields('talk', remote, bundledTalk);
  assert.equal(merged.articles[0].titleZh, '新');
  assert.equal(merged.articles[0].markdownEn, 'English');
  assert.equal(merged.articles[1].markdownEn, undefined);
  assert.equal(withBundledFields('food', remote, bundledTalk), remote);
});
test('events running 3+ days sort after one-off events', async () => {
  const { ongoingLast } = await import('../src/lib/dates.ts');
  const items=[{id:'daily',dates:['2026-12-14','2026-12-15','2026-12-16']},{id:'once',dates:['2026-12-18']},{id:'two',dates:['2026-12-19','2026-12-20']}];
  assert.deepEqual([...items].sort(ongoingLast).map(x=>x.id),['once','two','daily']);
});
