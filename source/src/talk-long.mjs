// Long-form Tron Talk articles are written as Markdown in src/data/talk-long/<id>.md.
// The build (and `node src/talk-long.mjs`) packs them into src/data/talk-long.json,
// which the app imports like any other data file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const LONG_DIR = path.join(here, 'data', 'talk-long');
export const LONG_JSON = path.join(here, 'data', 'talk-long.json');

export const DRAFTS_JSON = path.join(here, 'data', 'river-talk-drafts.json');

/** Drafts stay out of the bundle, so their text is not public before release. */
export function packLongReads(dir = LONG_DIR) {
  const pending = fs.existsSync(DRAFTS_JSON) ? JSON.parse(fs.readFileSync(DRAFTS_JSON, 'utf8')).articles || [] : [];
  const drafts = new Set(pending.map(a => a.id));
  const out = {};
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.md') && !drafts.has(n.slice(0, -3))).sort()) {
    out[name.slice(0, -3)] = fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n');
  }
  return JSON.stringify(out, null, 2) + '\n';
}

export function writeLongReads() {
  fs.writeFileSync(LONG_JSON, packLongReads());
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) writeLongReads();
