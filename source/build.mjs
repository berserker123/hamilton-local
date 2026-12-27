import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
import {renderFeed} from './src/feed.mjs';
import {EN_PAGES,PAGES,renderDocument,renderNotFound,renderSitemap} from './src/site-routes.mjs';
import {renderGoPage,GOSPLIT_GO_PATH,GOSPLIT_EXTRA} from './src/gosplit-config.mjs';
import {writeLongReads} from './src/talk-long.mjs';
import {APP_DATA_FILES,writeAppData} from './src/app-data.mjs';
import {APP_LANDING_FILES,renderAppLanding} from './src/app-landing.mjs';
import {createSeoStatic} from './src/seo-static.mjs';
import {createSeoStaticEn} from './src/seo-static-en.mjs';
import {localPath} from './src/site-lang.mjs';
import {computeLastmods} from './src/sitemap-lastmod.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
// Pack long-form Tron Talk Markdown into src/data/talk-long.json before bundling.
writeLongReads();
const dist=path.resolve(root,'dist');
if(path.dirname(dist)!==root || path.basename(dist)!=='dist')throw new Error('Unsafe build target');
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(path.join(dist,'photos'),{recursive:true});
fs.cpSync('public/photos',path.join(dist,'photos'),{recursive:true});
fs.copyFileSync('public/favicon.svg',path.join(dist,'favicon.svg'));
for (const name of ['favicon-32.png','apple-touch-icon.png','icon-512.png','icon-192.png','icon-512-maskable.png']) fs.copyFileSync(path.join('public',name),path.join(dist,name));
fs.cpSync('public/brand',path.join(dist,'brand'),{recursive:true});
for(const name of ['robots.txt','og-image.jpg','og-travel-auckland.jpg','manifest.webmanifest','sw.js'])fs.copyFileSync(path.join('public',name),path.join(dist,name));
fs.writeFileSync(path.join(dist,'.nojekyll'),'');
// Article cover images (also used as share images).
// Drafts (src/data/river-talk-drafts.json) keep their cover private until release.
const draftIds=new Set(JSON.parse(fs.readFileSync('src/data/river-talk-drafts.json','utf8')).articles.map(a=>a.id));
const coverFiles=fs.readdirSync('public/covers').filter(name=>/\.(png|jpe?g|webp)$/.test(name)&&!draftIds.has(name.replace(/\.[a-z]+$/,''))).map(name=>'covers/'+name);
fs.mkdirSync(path.join(dist,'covers'),{recursive:true});
for(const name of coverFiles)fs.copyFileSync(path.join('public',name),path.join(dist,name));
// 一键查 address data, fetched only when the lookup tool opens.
const lookupFiles=fs.readdirSync('public/lookup').filter(name=>name.endsWith('.json')).map(name=>'lookup/'+name);
fs.mkdirSync(path.join(dist,'lookup'),{recursive:true});
for(const name of lookupFiles)fs.copyFileSync(path.join('public',name),path.join(dist,name));
await build({entryPoints:['src/main.tsx'],bundle:true,minify:true,format:'iife',loader:{'.css':'empty'},define:{'process.env.NODE_ENV':'"production"'},outfile:path.join(dist,'app.js')});
// Scroll scene of the new student guide, fetched by that page only (src/StudentJourney.tsx).
await build({entryPoints:['src/student-journey.ts'],bundle:true,minify:true,format:'iife',outfile:path.join(dist,'journey.js')});
execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-c','tailwind.config.js','-i','src/styles.css','-o',path.join(dist,'app.css'),'--minify'],{stdio:'inherit'});
fs.writeFileSync(path.join(dist,'app.css'),fs.readFileSync('node_modules/leaflet/dist/leaflet.css','utf8')+'\n'+fs.readFileSync(path.join(dist,'app.css'),'utf8')+'\n'+fs.readFileSync('src/page-experience.css','utf8'));
fs.cpSync('node_modules/leaflet/dist/images',path.join(dist,'images'),{recursive:true});
fs.mkdirSync(path.join(dist,'licenses'),{recursive:true});
fs.cpSync('public/licenses',path.join(dist,'licenses'),{recursive:true});
fs.copyFileSync('node_modules/leaflet/LICENSE',path.join(dist,'licenses/Leaflet.txt'));
const template=fs.readFileSync('index.html','utf8');
// Page text and structured data written into the static HTML for search engines (src/seo-static.mjs).
// The grocer list lives in a TS module: bundle it in memory so the static HTML uses the same records as the app.
const loadTs=async file=>{const out=await build({entryPoints:[file],bundle:true,format:'esm',platform:'node',write:false});return import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));};
const {SUPERMARKETS,GROCERS_CHECKED}=await loadTs('src/local-data.ts');
const {familyOutings}=await loadTs('src/kids-outings.ts');
const lookupVersion=lookupFiles.length?JSON.parse(fs.readFileSync(path.join('public',lookupFiles[lookupFiles.length-1]),'utf8')).version:'';
const seoStatic=createSeoStatic(path.join(root,'src'),{supermarkets:SUPERMARKETS,grocersChecked:GROCERS_CHECKED,lookupVersion});
const seoStaticEn=createSeoStaticEn(path.join(root,'src'),{supermarkets:SUPERMARKETS,grocersChecked:GROCERS_CHECKED,familyOutings:familyOutings()});
const pageFile=(page,lang)=>localPath(page.path,lang).slice(1)+'index.html';
const repoRoot=path.resolve(root,'..');
const generated=['app.js','journey.js','manifest.webmanifest','sw.js','icon-192.png','icon-512-maskable.png','app.css','404.html','sitemap.xml','feed.xml','og-travel-auckland.jpg',GOSPLIT_GO_PATH.slice(1)+'index.html',...Object.values(GOSPLIT_EXTRA).map(e=>e.path.slice(1)+'index.html'),...lookupFiles,...coverFiles,...PAGES.map(page=>pageFile(page,'zh')),...EN_PAGES.map(page=>pageFile(page,'en'))];
const writePage=(page,lang,fill)=>{
  const file=path.join(dist,pageFile(page,lang));
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,fill(renderDocument(template,page,lang),page));
};
for(const page of PAGES)writePage(page,'zh',seoStatic);
for(const page of EN_PAGES)writePage(page,'en',seoStaticEn);
fs.writeFileSync(path.join(dist,'404.html'),renderNotFound(template));
// GoSplit click counter: a static page outside the SPA routes (see src/gosplit-config.mjs).
fs.mkdirSync(path.join(dist,GOSPLIT_GO_PATH.slice(1)),{recursive:true});
fs.writeFileSync(path.join(dist,GOSPLIT_GO_PATH.slice(1),'index.html'),renderGoPage(template));
for(const [key,extra] of Object.entries(GOSPLIT_EXTRA)){fs.mkdirSync(path.join(dist,extra.path.slice(1)),{recursive:true});fs.writeFileSync(path.join(dist,extra.path.slice(1),'index.html'),renderGoPage(template,key));}
// 剪羊毛: a prebuilt standalone page outside the SPA routes (source in play-src/sheep).
// Waikato Hex Map: copied in by play-src/waikato/sync.mjs from its own project.
// Wallpapers: Frank's standalone download page.
const playFiles=['play','wallpapers'].flatMap(dir=>fs.readdirSync('public/'+dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative('public',path.join(f.parentPath,f.name)).split(path.sep).join('/'))).sort();
for(const dir of ['play','wallpapers'])fs.cpSync('public/'+dir,path.join(dist,dir),{recursive:true});
// Same visit counter as every other page; the snippet stays in index.html.
const counter=template.match(/<!-- Cloudflare Web Analytics[\s\S]*?<\/script>/)[0];
for(const name of playFiles.filter(name=>name.endsWith('/index.html'))){const file=path.join(dist,name),html=fs.readFileSync(file,'utf8'),end=html.lastIndexOf('</body>');fs.writeFileSync(file,html.slice(0,end)+counter+'\n'+html.slice(end));}
generated.push(...playFiles);
// /app/: where the footer QR code points; sends phones on to the right store.
fs.mkdirSync(path.join(dist,'app'),{recursive:true});
fs.writeFileSync(path.join(dist,APP_LANDING_FILES[0]),renderAppLanding(counter));
fs.copyFileSync('public/app-qr.svg',path.join(dist,'app-qr.svg'));
generated.push(...APP_LANDING_FILES,'app-qr.svg');
const sitemap=renderSitemap(computeLastmods(root));
fs.writeFileSync(path.join(dist,'sitemap.xml'),sitemap);
fs.writeFileSync(path.join(root,'public','sitemap.xml'),sitemap);
fs.writeFileSync(path.join(dist,'feed.xml'),renderFeed(root));
// Phone app data (/app-data/v1/*.json): the app reads these so content updates need no new app version.
writeAppData(path.join(root,'src'),dist);
generated.push(...APP_DATA_FILES);
// The deployed repository serves its root. Copy only generated code/HTML/XML;
// keep the existing assets, CNAME and README exactly as they are.
// The daily briefing was retired: remove its old article folders from the deployed root.
fs.rmSync(path.join(repoRoot,'news'),{recursive:true,force:true});
for(const name of generated){
  const target=path.join(repoRoot,name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(dist,name),target);
}
console.log('BUILD_OK: dist + root deployment files ('+PAGES.length+' pages, '+EN_PAGES.length+' in English)');
