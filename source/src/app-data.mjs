// Data for the Hamilton Local phone app, published at /app-data/v1/{events,food,talk,meta}.json.
// The app reads these first and falls back to the copy bundled inside it, so the shape must stay
// compatible with schema v1 (same as mobile-app/scripts/export-data.mjs on the app branch).
// Adding fields is fine: older app versions ignore them. Never export river-talk-drafts.json.
import fs from 'node:fs';
import path from 'node:path';
import { isReleased, releasedLinks } from './river-talk.mjs';

export const APP_DATA_DIR = 'app-data/v1';
export const APP_DATA_FILES = ['events', 'food', 'talk', 'meta'].map(name => `${APP_DATA_DIR}/${name}.json`);

const pick = (item, keys) => Object.fromEntries(keys.filter(key => key in item).map(key => [key, item[key]]));

// Match src/agenda-data.ts: examine reader-facing fields, never URLs.
export const isFestival = item => /festival|fiesta|carnival|节|慶典|庆典/i.test(Object.entries(item).filter(([key]) => /title|description|notes?|summary/i.test(key)).map(([, value]) => typeof value === 'string' ? value : '').join(' '));

export function splitAgenda(events, markets) {
  const unique = items => [...new Map(items.map(item => [item.id, item])).values()];
  const festivals = unique([...events, ...markets].filter(isFestival));
  const first = item => ([...(item.dates || [])].sort()[0] || '9999-99-99') + '\0' + item.id;
  return { picks: unique([...events.filter(item => !isFestival(item)), ...festivals]).sort((a, b) => first(a).localeCompare(first(b))), markets: markets.filter(item => !isFestival(item)), festivals };
}

/** Build the four app-data objects from the website source in srcDir (source/src). */
export function buildAppData(srcDir, now = new Date()) {
  const read = name => JSON.parse(fs.readFileSync(path.join(srcDir, name), 'utf8'));
  const agenda = read('events-and-markets.json');
  const eventKeys = ['id', 'title_zh', 'title_en', 'dates', 'time', 'venue', 'town', 'price_zh', 'price_en', 'source_url', 'family_friendly', 'notes_zh', 'notes_en', 'description_zh', 'description_en'];
  // Classify before trimming: classification uses all website-facing descriptions.
  const groups = splitAgenda(agenda.events_this_week, ['already_on_site', 'hamilton_new', 'waikato_other'].flatMap(key => agenda.markets[key] || []));
  // Frank 2026-12-13: events running 3+ days go last. The app's own sort is stable, so this order
  // reaches installed apps wherever their sort keys tie (the home screen, and the first day of the week).
  groups.picks = [...groups.picks].sort((a, b) => Number((a.dates || []).length >= 3) - Number((b.dates || []).length >= 3));
  const events = { week_label_zh: agenda.week_label_zh, window: agenda.window, ...Object.fromEntries(Object.entries(groups).map(([key, items]) => [key, items.map(item => pick(item, eventKeys))])) };

  const foodSource = read('data/food-guide.json');
  const food = { checked: foodSource.checked, places: foodSource.places.map(item => pick(item, ['id', 'name', 'nameZh', 'cuisineZh', 'cuisineEn', 'cuisines', 'photo', 'photoPosition', 'suburb', 'address', 'website', 'hours', 'price', 'occasions', 'facts'])), perks: foodSource.perks };

  const published = read('data/river-talk.json');
  const bodies = read('data/talk-long.json');
  const articleKeys = ['id', 'board', 'topics', 'format', 'cover', 'coverAltZh', 'published', 'checked', 'validUntil', 'titleZh', 'titleEn', 'answerZh', 'answerEn', 'whoZh', 'factsZh', 'actionsZh', 'noteZh', 'sources', 'statsZh', 'cta', 'prompts', 'factsTitleZh', 'actionsTitleZh', 'kickerZh'];
  const articles = published.articles.filter(item => isReleased(item, now.getTime())).map(item => ({ ...pick(item, articleKeys), ...(item.format === 'long' ? { markdown: releasedLinks(bodies[item.id], published, now.getTime()) } : {}) }));
  const talk = { boards: published.boards, alerts: published.alerts, news: published.news, articles };

  const meta = { schema_version: 1, exported_at: now.toISOString(), week_label_zh: agenda.week_label_zh, window: agenda.window };
  return { events, food, talk, meta };
}

/** Write /app-data/v1/*.json into the build output directory. */
export function writeAppData(srcDir, distDir) {
  const data = buildAppData(srcDir);
  fs.mkdirSync(path.join(distDir, APP_DATA_DIR), { recursive: true });
  for (const [name, value] of Object.entries(data)) fs.writeFileSync(path.join(distDir, APP_DATA_DIR, `${name}.json`), JSON.stringify(value) + '\n');
  return data;
}
