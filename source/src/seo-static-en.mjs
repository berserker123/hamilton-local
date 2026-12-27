// Build-only: the English counterpart of seo-static.mjs, for the pages under /en/ (Frank 2026-12-27).
// Same data files, English fields. Pages without a body here still get their English title and breadcrumb.
import path from 'node:path';
import { eventLinkLabel } from './event-links.mjs';
import { marketDayEn, marketHoursEn } from './market-days.mjs';
import { formatTalkDate, liveArticles, talkPath } from './river-talk.mjs';
import { allMarkets, dailyPlaces, esc, eventsSorted, list, readJson, withStatic } from './seo-static.mjs';
import { SITE_ORIGIN } from './site-routes.mjs';
import { localPath } from './site-lang.mjs';

const en = url => localPath(url, 'en');
const link = (url, label) => '<a href="' + esc(en(url)) + '">' + esc(label) + '</a>';
const items = rows => '<ul>' + rows.map(row => '<li>' + row + '</li>').join('') + '</ul>';
const strong = text => '<strong>' + esc(text) + '</strong>';
const sentence = text => { const s = String(text || '').trim(); return !s || /[.!?]$/.test(s) ? s : s + '.'; };

const NAV = '<nav>' + [['/', 'Hamilton Local'], ['/whatson/', "What's on"], ['/kids/map/', 'Playgrounds'], ['/kids/places/', 'Family outings'], ['/living/places/', 'Everyday outings'], ['/living/dining/', 'Places to eat'], ['/tools/', 'Tools'], ['/play/waikato/', 'Waikato Hex Map']].map(([url, label]) => link(url, label)).join(' · ') + '</nav>';

const day = date => formatTalkDate(date, 'en');
const dateRange = dates => { const d = [...(dates || [])].sort(); return !d.length ? '' : d.length === 1 ? day(d[0]) : day(d[0]) + ' to ' + day(d[d.length - 1]); };
const source = item => /^https?:/.test(item.source_url || '') ? ' <a href="' + esc(item.source_url) + '">' + eventLinkLabel(item).en + '</a>' : '';
const eventLine = e => strong(e.title_en) + ': ' + esc([dateRange(e.dates), marketHoursEn(e.time || ''), e.venue, e.town, e.price_en].filter(Boolean).join(', ')) + '.' + source(e);
const marketLine = m => strong(m.title_en) + ': ' + esc([marketDayEn(m.day), marketHoursEn(m.hours), m.venue, m.town].filter(Boolean).join(', ')) + '.' + source(m);

function homeBody(events) {
  return '<h1>Hamilton, New Zealand: a local guide</h1>'
    + "<p>Hamilton Local is an independent guide to Hamilton in the Waikato: what's on this week, places to take the kids, where to eat and practical tools for everyday life, with links to official sources.</p>"
    + '<h2>Start here</h2>' + items([link('/whatson/', "What's on this week and weekend"), link('/kids/map/', 'Playground map'), link('/kids/places/', 'Places to take kids'), link('/living/places/', 'Parks, walks, lakes and hot pools'), link('/living/dogs/', 'Dog walks and off-leash areas'), link('/living/upick/', 'Pick-your-own farms'), link('/tools/lookup/', 'School zones and services by address'), link('/tools/rent/', 'Compare a rent with the suburb median'), link('/play/waikato/', 'Waikato Hex Map')])
    + "<h2>What's on, " + esc(events.week_label_en) + '</h2>' + items(eventsSorted(events).slice(0, 10).map(eventLine)) + '<p>' + link('/whatson/', 'See everything on this week') + '</p>';
}

function whatsonBody(events) {
  const all = eventsSorted(events), markets = allMarkets(events);
  return "<h1>What's on in Hamilton, New Zealand: " + esc(events.week_label_en) + '</h1><p>Events in Hamilton and around the Waikato this week and weekend. Organisers set the times and prices, so check with them before you go.</p>'
    + '<h2>Events (' + all.length + ')</h2>' + items(all.map(eventLine)) + marketsList(markets);
}
const marketsList = markets => '<h2>Markets (' + markets.length + ')</h2>' + items(markets.map(marketLine));

const placesBody = places => '<h1>Things to do in and around Hamilton, New Zealand</h1>'
  + items(places.map(p => strong(p.name) + ', ' + esc(p.en.area) + ': ' + esc(p.en.description) + (p.en.hours ? ' Hours: ' + esc(sentence(p.en.hours)) : '') + (p.en.price ? ' Price: ' + esc(sentence(p.en.price)) : '')));

const playgroundsBody = parks => '<h1>Playgrounds in Hamilton, New Zealand</h1>'
  + items(parks.map(p => strong(p.name) + ', ' + esc(p.area) + ': ' + esc(p.address) + '. ' + esc(p.highlightEn || '')));

const outingsBody = places => '<h1>Places to take kids in Hamilton, New Zealand</h1>'
  + items(places.map(p => strong(p.name) + ' (' + esc(p.categoryEn) + '), ' + esc(p.en.area) + (p.en.description ? ': ' + esc(p.en.description) : '.') + (p.en.price ? ' Price: ' + esc(sentence(p.en.price)) : '')));

const diningBody = food => '<h1>Where to eat in Hamilton, New Zealand</h1>'
  + items(food.places.map(p => strong(p.name) + (p.cuisineEn ? ' (' + esc(p.cuisineEn) + ')' : '') + ', ' + esc(p.address) + '. ' + esc((p.occasions || []).map(o => sentence(o.whyEn)).filter(Boolean).join(' '))));

const grocersBody = (stores, checked) => '<h1>Asian supermarkets and grocers in Hamilton, New Zealand</h1><p>Hours can change, so check before you go.' + (checked ? ' Checked ' + esc(day(checked)) + '.' : '') + '</p>'
  + items(stores.map(s => strong(s.name) + ', ' + esc(s.address || s.suburb) + '. ' + (s.hours?.en ? esc(sentence(s.hours.en)) + ' ' : '') + (s.phone ? 'Phone ' + esc(s.phone) + '. ' : '') + 'Good for: ' + esc(sentence(s.goodFor.en)) + ' ' + s.uni.km + ' km from the University of Waikato, about ' + s.uni.min + ' minutes by car.'
    + (s.verificationStatus === 'verified' ? '' : ' Brand unconfirmed.')));

const upickBody = farms => '<h1>Pick-your-own farms near Hamilton, New Zealand</h1>'
  + items(farms.map(f => strong(f.name) + ' (' + esc(f.fruitEn) + '), ' + esc(f.area) + '. ' + esc(sentence(f.seasonEn)) + ' ' + esc(f.introEn)));

const staysBody = stays => '<h1>Places for visiting family to stay in Hamilton, New Zealand</h1>'
  + items(stays.map(s => strong(s.name) + ' (' + esc(s.type) + '), ' + esc(s.area) + ': ' + esc(s.introEn)));

const checklistBody = steps => '<h1>International student arrival checklist for Hamilton, New Zealand</h1><ol>'
  + steps.map(s => '<li><h2>' + esc(s.en) + '</h2><p>' + esc(s.noteEn) + '</p></li>').join('') + '</ol>';

function dogsBody(d) {
  const times = { all: 'off-leash all day', timed: 'on leash weekdays 4pm–10pm and weekends 8am–5pm, off-leash at other times', mixed: 'time limits in some areas' };
  return '<h1>Dog walks in Hamilton, New Zealand</h1><p>Council rules checked ' + esc(day(d.checkedAt)) + '.</p>'
    + items(d.picks.map(p => strong(p.name) + ', ' + esc(p.area) + ' (' + esc(p.labelEn) + '): ' + esc(p.introEn) + ' ' + esc(p.noteEn)))
    + '<h2>Off-leash areas in the city (' + d.parks.length + ')</h2>' + items(d.parks.map(p => esc(p.name) + ' (' + esc(p.area) + '): ' + esc(times[p.rule]) + '.' + (p.noteEn ? ' ' + esc(p.noteEn) : '')))
    + '<h2>Where dogs cannot go</h2>' + items(d.noGo.map(n => esc(n.en)));
}

const streetArtBody = d => '<h1>Street art and murals in Hamilton, New Zealand</h1><p>Locations and artists come from Street Art Cities and news reports, checked ' + esc(day(d.checkedAt)) + '.</p>'
  + items(d.murals.map(m => strong(m.title_en) + ' by ' + esc(m.artist) + (m.year ? ' (' + m.year + ')' : '') + ', ' + esc(m.address) + '.' + (m.description_en ? ' ' + esc(m.description_en) : '')));

const talkIndex = articles => '<h1>Tron Talk: Hamilton schools, council news and life guides</h1>' + items(articles.map(a => link(talkPath(a.id), a.titleEn) + ': ' + esc(a.answerEn)));

const articleBody = a => '<article><h1>' + esc(a.titleEn) + '</h1><p><time datetime="' + esc(a.published) + '">' + esc(day(a.published)) + '</time></p><p>' + esc(a.answerEn) + '</p>'
  + (a.whoEn ? '<h2>Who this affects</h2><p>' + esc(a.whoEn) + '</p>' : '') + (a.noteEn ? '<p>' + esc(a.noteEn) + '</p>' : '')
  + (a.factsEn ? '<h2>' + esc(a.factsTitleEn || 'The details') + '</h2>' + list(a.factsEn) : '')
  + (a.actionsEn ? '<h2>' + esc(a.actionsTitleEn || 'What to do') + '</h2>' + list(a.actionsEn) : '')
  + '<h2>Sources</h2>' + items(a.sources.map(s => '<a href="' + esc(s.url) + '">' + esc(s.label) + '</a>')) + '</article>';

const BREADCRUMB_NAMES = { talk: 'Tron Talk', living: 'Local Living', whatson: "What's On", kids: 'Kids & Family', tools: 'Daily Essentials', services: 'Local Services', travel: 'Getting around' };

export function createSeoStaticEn(srcDir, { supermarkets, grocersChecked, familyOutings }) {
  const read = (...name) => readJson(path.join(srcDir, ...name));
  const events = read('events-and-markets.json');
  const articles = [...liveArticles(read('data', 'river-talk.json'))].sort((a, b) => b.published.localeCompare(a.published));
  const byPath = new Map(articles.map(a => [talkPath(a.id), a]));
  const bodies = {
    '/': () => homeBody(events),
    '/whatson/': () => whatsonBody(events),
    '/whatson/markets/': () => '<h1>Weekend markets and farmers markets in Hamilton, New Zealand</h1>' + marketsList(allMarkets(events)),
    '/kids/map/': () => playgroundsBody(read('playgrounds.json')),
    '/kids/places/': () => outingsBody(familyOutings),
    '/living/places/': () => placesBody(dailyPlaces(read('places.json'))),
    '/living/dining/': () => diningBody(read('data', 'food-guide.json')),
    '/living/grocers/': () => grocersBody(supermarkets, grocersChecked),
    '/living/dogs/': () => dogsBody(read('dog-walks.json')),
    '/living/street-art/': () => streetArtBody(read('street-art.json')),
    '/living/upick/': () => upickBody(read('upick-v25.json')),
    '/living/stays/': () => staysBody(read('stays-v25.json')),
    '/tools/checklist/': () => checklistBody(read('data', 'student-arrival.json')),
    '/talk/': () => talkIndex(articles),
  };
  return function apply(html, page) {
    const article = byPath.get(page.path);
    const body = article ? articleBody(article) : bodies[page.path]?.();
    return withStatic(html, { page, lang: 'en', article, body, nav: NAV, breadcrumbNames: BREADCRUMB_NAMES });
  };
}
