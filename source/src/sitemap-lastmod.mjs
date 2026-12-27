// Build-only: <lastmod> for sitemap.xml from when each page's content last changed (Frank 2026-12-13, SEO round 1).
// Talk articles use their own checked/published date. Other pages use the last git commit that touched the
// data files behind them; a file with uncommitted edits counts as changed today (New Zealand date).
// Pages without a mapping get no <lastmod> rather than a made-up date.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { liveArticles, talkHref } from './river-talk.mjs';
import { EN_PATHS } from './site-routes.mjs';

export const PAGE_SOURCES = {
  '/': ['src/events-and-markets.json', 'src/data/river-talk.json', 'src/HomeSections.tsx', 'src/HomeGuide.tsx'],
  '/living/grocers/': ['src/local-data.ts'],
  '/living/dining/': ['src/data/food-guide.json'],
  '/living/places/': ['src/places.json'],
  '/living/dogs/': ['src/dog-walks.json'],
  '/living/street-art/': ['src/street-art.json'],
  '/living/upick/': ['src/upick-v25.json'],
  '/living/stays/': ['src/stays-v25.json'],
  '/whatson/': ['src/events-and-markets.json'],
  '/whatson/picks/': ['src/events-and-markets.json'],
  '/whatson/markets/': ['src/events-and-markets.json'],
  '/kids/map/': ['src/playgrounds.json'],
  '/kids/places/': ['src/kids-outings.ts'],
  '/kids/parties/': ['src/party-venues.json'],
  '/tools/lookup/': ['src/LookupTool.tsx', 'public/lookup'],
  '/tools/checklist/': ['src/data/student-arrival.json'],
  '/tools/pay/': ['src/pay-scales.json'],
  '/tools/benefits/': ['src/benefits-model.ts'],
  '/tools/urgent/': ['src/local-data.ts'],
  '/tools/bins/': ['src/BinGuide.tsx', 'src/bin-model.ts'],
  '/tools/car/': ['src/CarReminders.tsx'],
  '/tools/rent/': ['src/data/rent-suburbs.json'],
  '/services/pets/': ['src/pets-v25.json'],
  '/talk/': ['src/data/river-talk.json'],
  '/travel/auckland/': ['src/TravelAuckland.tsx', 'src/travel-data.mjs'],
  '/play/waikato/': ['public/play/waikato'],
  '/play/today/': ['public/play/today', 'src/today-ticket.mjs'],
  '/wallpapers/': ['public/wallpapers'],
};

const nzToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());

export function computeLastmods(sourceRoot) {
  const git = args => execFileSync('git', args, { cwd: sourceRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const out = {};
  let gitOk = true;
  try { git(['rev-parse', '--is-inside-work-tree']); } catch { gitOk = false; }
  if (gitOk) for (const [page, files] of Object.entries(PAGE_SOURCES)) {
    const existing = files.filter(f => fs.existsSync(path.join(sourceRoot, f)));
    if (!existing.length) continue;
    try {
      if (git(['status', '--porcelain', '--', ...existing])) { out[page] = nzToday(); continue; }
      const date = git(['log', '-1', '--format=%cs', '--', ...existing]);
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) out[page] = date;
    } catch { /* leave this page without lastmod */ }
  }
  const talk = JSON.parse(fs.readFileSync(path.join(sourceRoot, 'src', 'data', 'river-talk.json'), 'utf8'));
  for (const a of liveArticles(talk)) {
    const date = String(a.updated || a.checked || a.published || '').slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) out[talkHref(a.id)] = date;
  }
  for (const zhPath of EN_PATHS) if (out[zhPath]) out['/en' + zhPath] = out[zhPath];
  return out;
}
