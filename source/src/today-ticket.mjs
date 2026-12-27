// Data for the 今天去哪儿 ticket machine (/play/today/), built from the same place and restaurant files as the
// rest of the site, so a new place or restaurant joins the draw on the next build.
import fs from 'node:fs';
import path from 'node:path';

export const TICKET_DATA_FILE = 'play/today/data.json';

// Not drawn: the first has its own page section, the others carry DOC warnings that do not fit on a ticket.
const SKIP_PLACES = new Set(['magical-bridge', 'mangakara', 'nikau-kaniwhaniwha']);
// "Free" only covers part of the visit, so the ticket stays silent about price.
const PART_FREE = new Set(['hamilton-gardens']);

// Weekdays each one is shut (0 = Sunday), read from its published hours in places.json / food-guide.json.
export const CLOSED = {
  'ta-museum': [0], 'firth-tower': [2, 3], 'okoroire-hot-springs': [1, 4],
  'banh-mi-caphe': [0, 1], 'chim-choo-ree': [0], 'chim-thai': [1], 'lai-lai-restaurant': [1], 'cream-eatery': [0],
  'daikoku-hamilton': [1], 'ducky-chinese': [1], 'edo-japanese': [2], 'ethos': [0, 1], 'garden-place-noodle-bar': [0], 'gothenburg': [0],
  'hamilton-hotel-public-bar-bistro': [1], 'hayes-common': [1, 2], 'king-of-skewers-hamilton': [1], 'last-place': [0, 1],
  'little-honey': [1], 'mala-one-hamilton': [2], 'master-house': [3], 'mini-hotpot-hamilton': [1], 'mizzoni-hamilton': [1],
  'on-a-roll-vialou': [0, 1, 6], 'palate': [0, 1], 'regatta': [1, 2], 'saigon-noon-cbd': [0], 'shinjuku': [0],
  'smith-and-mckenzie': [1], 'tasty-garden': [2], 'the-green': [0, 1], 'thyme-square': [0, 1], 'victors-place': [1], 'weave-eatery': [0, 6],
};

/** Whole sentences, then whole clauses, up to `max` characters: a ticket never ends mid-phrase. */
export function shorten(text, max, lang) {
  const zh = lang === 'zh';
  // The ticket prints the distance itself, so a leading "about 1 hour's drive" is dropped.
  const body = text.replace(zh ? /^车程约[^。]*。/ : /^(?:About|A bit over) 1 hour's drive\.\s*/, '');
  const take = (parts) => { let out = ''; for (const p of parts) { const next = out && !zh ? out + ' ' + p : out + p; if (next.length > max) break; out = next; } return out; };
  const out = take(body.split(zh ? /(?<=[。；])/ : /(?<=[.;])\s+/)) || take(body.split(zh ? /(?<=[，。；])/ : /(?<=[,;.])\s+/)) || body;
  return out.replace(/[，；,;\s]+$/, '').replace(/[。.]?$/, zh ? '。' : '.');
}

const bare = name => name.replace(/（.*?）|\s*\(.*?\)/g, '').replace(/\s*—.*$/, '').trim();
const photographer = p => p.photoCredit ? `${p.photoCredit.split(/ from |,| itravelNZ@/)[0]} ${p.photoLicense}` : '';

export function buildTicketData(srcDir) {
  const read = name => JSON.parse(fs.readFileSync(path.join(srcDir, name), 'utf8'));
  const places = read('places.json').filter(p => !SKIP_PLACES.has(p.id) && p.photo).map(p => ({
    id: p.id, zh: bare(p.zh), en: bare(p.name), textZh: shorten(p.description, 46, 'zh'), textEn: shorten(p.en.description, 92, 'en'),
    km: p.km ?? null, free: PART_FREE.has(p.id) ? null : p.free ?? null, photo: p.photo, credit: photographer(p),
    map: `${p.name} ${p.address || p.area}`, closed: CLOSED[p.id] || [],
  }));
  const food = read('data/food-guide.json').places.map(f => ({
    id: f.id, zh: f.nameZh || '', en: bare(f.name), kindZh: f.cuisineZh || '', kindEn: f.cuisineEn || '', suburb: f.suburb || '', closed: CLOSED[f.id] || [],
  }));
  return { places, food };
}

export function writeTicketData(srcDir, distDir) {
  fs.writeFileSync(path.join(distDir, TICKET_DATA_FILE), JSON.stringify(buildTicketData(srcDir)) + '\n');
}
