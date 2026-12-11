import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const source = new URL('../../source/src/', import.meta.url);
const output = new URL('../assets/data/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, source), 'utf8'));
const pick = (item, keys) => Object.fromEntries(keys.filter(key => key in item).map(key => [key, item[key]]));
// Match source/src/agenda-data.ts: examine reader-facing fields, never URLs.
export const isFestival = item => /festival|fiesta|carnival|节|慶典|庆典/i.test(Object.entries(item).filter(([key]) => /title|description|notes?|summary/i.test(key)).map(([, value]) => typeof value === 'string' ? value : '').join(' '));
export function splitAgenda(events, markets) {
  const unique = items => [...new Map(items.map(item => [item.id, item])).values()];
  const festivals = unique([...events, ...markets].filter(isFestival));
  const first = item => ([...(item.dates || [])].sort()[0] || '9999-99-99') + '\0' + item.id;
  return { picks: unique([...events.filter(item => !isFestival(item)), ...festivals]).sort((a,b) => first(a).localeCompare(first(b))), markets: markets.filter(item => !isFestival(item)), festivals };
}
export async function exportData() {
  const agenda = await read('events-and-markets.json');
  const eventKeys = ['id','title_zh','title_en','dates','time','venue','town','price_zh','price_en','source_url','family_friendly','notes_zh','notes_en','description_zh','description_en'];
  // Classify before trimming: classification uses all website-facing descriptions.
  const groups = splitAgenda(agenda.events_this_week, ['already_on_site','hamilton_new','waikato_other'].flatMap(key => agenda.markets[key]));
  const events = { week_label_zh: agenda.week_label_zh, window: agenda.window, ...Object.fromEntries(Object.entries(groups).map(([key, items]) => [key, items.map(item => pick(item,eventKeys))])) };
  const foodSource = await read('data/food-guide.json');
  const food = { checked: foodSource.checked, places: foodSource.places.map(item => pick(item,['id','name','nameZh','cuisineZh','cuisineEn','cuisines','photo','photoPosition','suburb','address','website','hours','price','occasions','facts'])), perks: foodSource.perks };
  const published = await read('data/river-talk.json');
  const bodies = await read('data/talk-long.json');
  const articleKeys = ['id','board','topics','format','cover','coverAltZh','published','checked','validUntil','titleZh','titleEn','answerZh','answerEn','whoZh','factsZh','actionsZh','noteZh','sources','statsZh','cta','prompts','factsTitleZh','actionsTitleZh','kickerZh'];
  const articles = published.articles.filter(item => !item.draft).map(item => ({ ...pick(item,articleKeys), ...(item.format === 'long' ? { markdown: bodies[item.id] || '' } : {}) }));
  const talk = { boards: published.boards, alerts: published.alerts, news: published.news, articles };
  await mkdir(output, { recursive:true });
  for (const [name,data] of Object.entries({ events,food,talk,meta:{ schema_version:1, exported_at:new Date().toISOString(), week_label_zh:agenda.week_label_zh, window:agenda.window } })) await writeFile(new URL(name+'.json',output),JSON.stringify(data,null,2)+'\n');
  console.log(`Exported ${events.picks.length} events, ${events.markets.length} markets, ${food.places.length} places, ${articles.length} articles to ${fileURLToPath(output)}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await exportData();
