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
  const articleKeys = ['id','board','topics','format','cover','coverAltZh','coverAltEn','published','checked','validUntil','titleZh','titleEn','answerZh','answerEn','whoZh','whoEn','factsZh','factsEn','actionsZh','actionsEn','noteZh','noteEn','sources','statsZh','statsEn','cta','prompts','factsTitleZh','factsTitleEn','actionsTitleZh','actionsTitleEn','kickerZh','kickerEn'];
  // English bodies for long reads: translated for the app only (mobile-app/content/talk-long-en/<id>.md).
  const longEn = async id => { try { return await readFile(new URL(`../content/talk-long-en/${id}.md`, import.meta.url), 'utf8'); } catch { return ''; } };
  const articles = await Promise.all(published.articles.filter(item => !item.draft).map(async item => ({ ...pick(item,articleKeys), ...(item.format === 'long' ? { markdown: bodies[item.id] || '', markdownEn: await longEn(item.id) } : {}) })));
  const talk = { boards: published.boards, alerts: published.alerts, news: published.news, articles };
  // 日常好去处: same list as the website's Everyday outings page (source/src/App.tsx DAILY_PLACES).
  const placeKeys = ['id','name','zh','area','address','indoor','free','hours','price','tag','description','url','source','km','photo','photoAlt','photoPosition','photoCredit','photoLicense','en'];
  const placesSource = await read('places.json');
  // Kind groups use the website's own rule (tag + English tag + English description), so counts match the site.
  const PLACE_KINDS = { walk: /步道|环线|步行|栈道|山顶|观景|悬索桥|森林|丛林/, water: /湖|海滩|瀑布|海边|溪|清泉/, garden: /花园|草地|野餐|庄园/, kids: /游乐场|动物|奇异鸟|亲子|小小孩|kids|children|family|toddler/i, spa: /温泉/, town: /博物馆|历史|小镇|电影|茶园|遗址/ };
  const kinds = p => Object.entries(PLACE_KINDS).filter(([, re]) => re.test(`${p.tag} ${p.en?.tag ?? ''} ${p.en?.description ?? ''}`)).map(([id]) => id);
  const places = { places: placesSource.filter(p => p.id !== 'magical-bridge' && (!p.indoor || (p.km != null && p.km > 10))).map(p => ({ ...pick(p, placeKeys), kinds: kinds(p) })) };
  await mkdir(output, { recursive:true });
  for (const [name,data] of Object.entries({ events,food,talk,places,meta:{ schema_version:1, exported_at:new Date().toISOString(), week_label_zh:agenda.week_label_zh, window:agenda.window } })) await writeFile(new URL(name+'.json',output),JSON.stringify(data,null,2)+'\n');
  console.log(`Exported ${events.picks.length} events, ${events.markets.length} markets, ${food.places.length} places, ${articles.length} articles, ${places.places.length} outings to ${fileURLToPath(output)}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await exportData();
