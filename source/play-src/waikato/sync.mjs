// Copies the Waikato Hex Map (its own project, static files, no build) into public/play/waikato, without its dev pages.
// Usage: node sync.mjs <path to the map project's web folder>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const web = path.resolve(process.argv[2] || ''), out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/play/waikato');
if (!process.argv[2] || !fs.existsSync(path.join(web, 'data/world.json'))) throw new Error('Give the path of the map project\'s web folder');
const home = path.join(out, 'home.webp'), keep = fs.existsSync(home) ? fs.readFileSync(home) : null; // the homepage strip's picture belongs to this site
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(web, out, { recursive: true, filter: f => path.relative(web, f).split(path.sep)[0] !== 'dev' });
if (keep) fs.writeFileSync(home, keep);
console.log('Copied to', out);
// Every page of the site carries the same manifest and theme-color tags.
const page = path.join(out, 'index.html'), html = fs.readFileSync(page, 'utf8'), own = '<meta name="theme-color" content="#131e2a">';
if (!html.includes(own)) throw new Error('theme-color tag not found');
fs.writeFileSync(page, html.replace(own, '<link rel="manifest" href="/manifest.webmanifest">\n  <meta name="theme-color" content="#E6DFD5" media="(prefers-color-scheme: light)">\n  <meta name="theme-color" content="#1e1d1a" media="(prefers-color-scheme: dark)">\n  <meta name="apple-mobile-web-app-capable" content="yes">\n  <meta name="mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-title" content="Hamilton Local">'));
