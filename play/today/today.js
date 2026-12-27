// 今天去哪儿: press the button and the shop prints a ticket with one place to go and one place to eat.
import { BIRDS, QUIPS } from './birds.js';

const $ = id => document.getElementById(id), root = document.documentElement, stage = $('stage'), paper = $('paper');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const FONT = '"HL Ticket Pixel", "Noto Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif';
const INK = '#1d1b19', PAPER = '#fcfbf7';

// ---------- language: same rule as the site (?lang=, then the saved choice, then the browser)
const asked = new URLSearchParams(location.search).get('lang'), saved = store.get('hl-lang');
let lang = [asked, saved].find(l => l === 'zh' || l === 'en') || (navigator.languages.some(l => /^zh\b/i.test(l)) ? 'zh' : 'en');
const t = (zh, en) => lang === 'zh' ? zh : en;

// ---------- the day the ticket is for: from 5 pm on it plans tomorrow
function ticketDay() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const tomorrow = Number(parts.hour) >= 17;
  const date = new Date(Date.UTC(+parts.year, parts.month - 1, +parts.day + (tomorrow ? 1 : 0)));
  return { tomorrow, date, weekday: date.getUTCDay() };
}
const titleFor = day => day.tomorrow ? t('明天去哪儿', 'Where tomorrow?') : t('今天去哪儿', 'Where today?');

function words() {
  root.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('今天去哪儿', 'Where today?') + ' · Hamilton Local';
  $('title').innerHTML = '<span></span>'; $('title').firstChild.textContent = titleFor(ticketDay());
  $('press').firstElementChild.textContent = t('按', 'GO');
  $('press').setAttribute('aria-label', t('按一下，出一张小票', 'Print a ticket'));
  $('save').lastElementChild.textContent = t('保存', 'Save');
  $('map').lastElementChild.textContent = t('地图', 'Map');
  $('lang').textContent = t('EN', '中文');
  $('sound').setAttribute('aria-label', t('声音', 'Sound'));
  $('close').setAttribute('aria-label', t('关闭', 'Close'));
}

// ---------- drawing the ticket (units are printer dots, 216 across)
const W = 216, M = 14, IN = W - M * 2;
const measure = document.createElement('canvas').getContext('2d');
const width = (s, size) => { measure.font = `${size}px ${FONT}`; return measure.measureText(s).width; };

function wrap(text, size, max) {
  const lines = []; let line = '';
  for (const token of text.match(/[A-Za-z0-9À-ɏ'’.,;:%()&/–-]+|\s+|./gu) || []) {
    const noStart = /^[，。；：、！？）」》]/.test(token);
    if (line && !noStart && width(line + token, size) > max) { lines.push(line.trimEnd()); line = token.trimStart(); } else line += token;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

/** Names break at a space when they can, so 玫瑰园 is never split in two. */
function wrapName(text, size, max) {
  if (width(text, size) <= max) return [text];
  const cuts = [...text.matchAll(/ /g)].map(m => m.index).filter(i => width(text.slice(0, i), size) <= max && width(text.slice(i + 1), size) <= max);
  if (!cuts.length) return wrap(text, size, max);
  const cut = cuts.at(-1); return [text.slice(0, cut), text.slice(cut + 1)];
}

/** As much of a list ("中餐、点心、烧味") as fits on one line. */
function oneLine(text, max) {
  let out = '';
  for (const part of text.split(/(?=[、;,])/)) { if (out && width(out + part, 12) > max) break; out += part; }
  return out;
}

/** Photo to black dots, the way a thermal head prints it (Atkinson dithering after stretching the levels). */
function dither(img, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }), s = Math.max(w / img.width, h / img.height);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
  const d = g.getImageData(0, 0, w, h), n = w * h, v = new Float32Array(n);
  for (let i = 0; i < n; i++) v[i] = d.data[i * 4] * .3 + d.data[i * 4 + 1] * .59 + d.data[i * 4 + 2] * .11;
  const sorted = Float32Array.from(v).sort(), lo = sorted[n * .02 | 0], hi = sorted[n * .97 | 0] || 1;
  for (let i = 0; i < n; i++) v[i] = 255 * Math.pow(Math.min(1, Math.max(0, (v[i] - lo) / (hi - lo || 1))), .8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, on = v[i] < 128, e = (v[i] - (on ? 0 : 255)) / 8;
    for (const [dx, dy] of [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]]) if (x + dx >= 0 && x + dx < w && y + dy < h) v[i + dy * w + dx] += e;
    d.data.set([29, 27, 25, on ? 255 : 0], i * 4);
  }
  g.putImageData(d, 0, 0);
  return c;
}

/** Lays the ticket out once as a list of drawing steps; paint() then replays them at any size. */
function layout(k) {
  const steps = []; let y = 13;
  const text = (s, x, top, size = 12, align = 'left', color = INK) => steps.push((g, u) => { g.font = `${size * u}px ${FONT}`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x * u, (top + size * 10 / 12) * u); });
  const rule = () => { const at = y; steps.push((g, u) => { g.fillStyle = INK; for (let x = M; x < W - M - 2; x += 6) g.fillRect(x * u, at * u, 3 * u, u); }); y += 9; };
  // A name that only just misses one line, or needs three, is set smaller instead.
  const name = s => { const w = width(s, 24); let size = w > IN && w <= IN * 1.18 ? 20 : 24; if (wrapName(s, size, IN).length > 2) size = 18; for (const l of wrapName(s, size, IN)) { text(l, M, y, size); y += size + 3; } };
  const zh = k.lang === 'zh', p = k.place, f = k.food;

  text('HAMILTON LOCAL', M, y); text(k.date, W - M, y, 12, 'right'); y += 17;
  text(k.title, W / 2, y, zh ? 36 : 24, 'center'); y += zh ? 43 : 31;
  const photoY = y, photoH = 104;
  steps.push((g, u) => { const dot = Math.max(1, Math.round(u * 2 / 3)), w = Math.floor(IN * u / dot), h = Math.floor(photoH * u / dot); g.imageSmoothingEnabled = false; g.drawImage(dither(k.photo, w, h), Math.round(M * u), Math.round(photoY * u), w * dot, h * dot); });
  y += photoH + 8;
  name(zh ? p.zh : p.en);
  if (zh && p.en !== p.zh) for (const l of wrap(p.en, 12, IN)) { text(l, M, y); y += 14; }
  y += 3;
  for (const l of wrap(zh ? p.textZh : p.textEn, 12, IN)) { text(l, M, y); y += 15; }
  const chips = [p.km != null && (zh ? `离市中心约 ${p.km} km` : `${p.km} km from town`), p.free != null && (p.free ? (zh ? '免费' : 'Free') : (zh ? '收费' : 'Paid'))].filter(Boolean);
  if (chips.length) { y += 3; let x = M; for (const c of chips) { const w = Math.ceil(width(c, 12)) + 8, at = y, left = x; steps.push((g, u) => { g.fillStyle = INK; g.fillRect(left * u, at * u, w * u, 15 * u); }); text(c, x + 4, y + 1.5, 12, 'left', PAPER); x += w + 4; } y += 21; } else y += 4;
  rule();
  const label = p.km == null || p.km <= 10 ? (zh ? '玩完吃' : 'Then eat at') : (zh ? '回城吃' : 'Back in town, eat at');
  text(label, M, y); y += 15;
  const eat = zh && f.zh ? f.zh : f.en;
  name(eat);
  if (zh && f.zh) { for (const l of wrap(f.en, 12, IN)) { text(l, M, y); y += 14; } }
  const kind = [oneLine(zh ? f.kindZh : f.kindEn, IN), f.suburb].filter(Boolean), joined = kind.join(' · ');
  for (const part of width(joined, 12) <= IN ? [joined] : kind) for (const l of wrap(part, 12, IN)) if (l) { text(l, M, y); y += 14; }
  y += 5; rule();
  const birdY = y, quip = wrap(k.quip[k.lang], 12, IN - 52), quipH = 14 + quip.length * 15;
  steps.push((g, u) => { g.imageSmoothingEnabled = false; g.drawImage(BIRDS[k.quip.bird].bitmap, M * u, birdY * u, 44 * u, 40 * u); });
  let q = y + Math.max(0, (40 - quipH) / 2); text(BIRDS[k.quip.bird].name + (zh ? '：' : ':'), M + 52, q); q += 14;
  for (const l of quip) { text(l, M + 52, q); q += 15; }
  y += Math.max(40, quipH) + 6; rule();
  text(`No.${String(k.no).padStart(4, '0')}`, M, y); text(zh ? '搜 Hamilton Local' : 'Hamilton Local', W - M, y, 12, 'right'); y += 15;
  text(zh ? '出发前先查开门时间' : 'Check opening hours before you go', M, y, 9); y += 11;
  if (p.credit) { text((zh ? '图 ' : 'Photo ') + p.credit, M, y, 9); y += 11; }
  return { steps, h: Math.ceil(y + 10) };
}

function outline(g, u, h) {
  const teeth = 36, s = W / teeth;
  g.beginPath(); g.moveTo(0, 3 * u);
  for (let i = 0; i < teeth; i++) { g.lineTo((i + .5) * s * u, 0); g.lineTo((i + 1) * s * u, 3 * u); }
  g.lineTo(W * u, (h - 3) * u);
  for (let i = teeth; i > 0; i--) { g.lineTo((i - .5) * s * u, h * u); g.lineTo((i - 1) * s * u, (h - 3) * u); }
  g.closePath();
}
function paint(k, u) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.round(W * u); c.height = Math.round(k.h * u);
  outline(g, u, k.h); g.fillStyle = PAPER; g.fill();
  for (const step of k.steps || []) step(g, u);
  return c;
}

/** The picture people keep: the ticket on brick red, 3:4. No web address on it. */
function poster(k) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1440; c.height = 1920;
  const u = Math.min(5, 1800 / k.h), tk = paint(k, u);
  g.fillStyle = '#b43f2e'; g.fillRect(0, 0, 1440, 1920);
  g.shadowColor = 'rgba(40,8,2,.4)'; g.shadowBlur = 36; g.shadowOffsetY = 14;
  g.drawImage(tk, Math.round((1440 - tk.width) / 2), Math.round((1920 - tk.height) / 2));
  return c;
}

// ---------- the draw: every place and restaurant once before any repeats, skipping the ones shut that day
const bags = {};
function drawOne(name, all, weekday) {
  const open = all.filter(x => !x.closed.includes(weekday)), ids = new Set(open.map(x => x.id));
  let bag = (bags[name] || []).filter(x => ids.has(x.id));
  if (!bag.length) { bag = [...open]; for (let i = bag.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; } }
  bags[name] = bag; return bag.pop();
}
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

let data, current = null, busy = false, canvas = null;
const ready = Promise.all([fetch('data.json').then(r => r.json()).then(d => { data = d; }), document.fonts.load(`24px "HL Ticket Pixel"`, '按')]);

async function newTicket() {
  const day = ticketDay(), no = Number(store.get('hl-ticket-no') || 0) + 1;
  const place = drawOne('places', data.places, day.weekday), food = drawOne('food', data.food, day.weekday), quip = drawOne('quips', QUIPS.map(q => ({ ...q, id: q.zh, closed: [] })), 0);
  const photo = await loadImage('/photos/' + place.photo);
  store.set('hl-ticket-no', String(no));
  const d = day.date, k = { lang, place, food, quip, no, photo, title: titleFor(day), date: lang === 'zh' ? `${d.getUTCMonth() + 1}月${d.getUTCDate()}日 周${'日一二三四五六'[day.weekday]}` : new Intl.DateTimeFormat('en-NZ', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(d) };
  return Object.assign(k, layout(k));
}

// ---------- sizes: the shop and a whole ticket always fit on one screen
function resize() {
  const vh = stage.clientHeight, vw = stage.clientWidth, ground = current ? Math.max(16, Math.min(56, vh * .05)) : vh * .16;
  const ratio = (current ? current.h : 420) / W, room = vh - 60 - ground;
  const shop = Math.min(vw * .94, 430, (vh - 60) * .9);
  // Paper comes out under the awning and climbs over the shop front, so only the lower third sits below it.
  const tk = Math.min(shop * .86, (room - shop * .316) / ratio);
  root.style.setProperty('--ground', ground + 'px'); root.style.setProperty('--shop', shop + 'px'); root.style.setProperty('--ticket', tk + 'px');
}
const onScreen = k => paint(k, Math.max(2, Math.ceil(devicePixelRatio)) * 1.5);
function show(c, k) { canvas?.remove(); canvas = c; paper.append(c); c.onclick = () => k && enlarge(k); }
const lift = px => { canvas.style.transform = `translateY(${-px}px)`; };
function blank() { show(paint({ h: 60 }, 3), null); canvas.style.cursor = 'default'; lift(paper.clientWidth * .05); }

// ---------- sound
let audio = null, loud = store.get('hl-ticket-sound') !== 'off';
const showSound = () => $('sound').setAttribute('aria-pressed', String(loud));
function noise(at, length, freq, gain) {
  const n = audio.sampleRate * length | 0, buf = audio.createBuffer(1, n, audio.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = gain;
  s.connect(f).connect(g).connect(audio.destination); s.start(at);
}
function sound(kind, seconds = 0) {
  if (!loud) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
    const now = audio.currentTime + .01;
    if (kind === 'press') noise(now, .06, 320, .5);
    if (kind === 'tear') { noise(now, .16, 3600, .22); }
    if (kind === 'print') for (let s = 0; s < seconds; s += .05) noise(now + s, .036, 1500 + (Math.round(s / .05) % 4) * 260, .11);
  } catch {}
}

// ---------- printing, tearing, hanging
function print() {
  const full = canvas.getBoundingClientRect().height;
  if (still) { lift(full); return Promise.resolve(); }
  const time = 2300, line = full / 46, start = performance.now();
  sound('print', time / 1000);
  return new Promise(done => (function frame(now) {
    const p = Math.min(1, Math.max(0, (now - start) / time));
    // The head moves line by line and hesitates after the photo and before the last lines.
    const eased = p + Math.sin(p * Math.PI * 4) * .025;
    lift(p === 1 ? full : Math.min(full, Math.floor(eased * full / line) * line));
    p < 1 ? requestAnimationFrame(frame) : done();
  })(start));
}

const HOOKS = [[7, -4], [23, 3], [71, -3], [87, 4]], hung = [];
const wireY = x => 86 + Math.sin(x / 100 * Math.PI) * 34;
function tear() {
  const k = current, box = canvas.getBoundingClientRect(), old = canvas;
  sound('tear');
  const wide = getComputedStyle($('line')).display !== 'none';
  let to = { x: innerWidth * (k.no % 2 ? .9 : -.9), y: -60, s: 1, r: k.no % 2 ? 24 : -24, o: 0 }, item = null;
  if (wide) {
    $('line').classList.add('on');
    const i = (k.no - 1) % HOOKS.length, [left, r] = HOOKS[i];
    hung[i]?.remove();
    item = document.createElement('button'); item.type = 'button'; item.className = 'hung'; item.style.cssText = `left:${left}%;top:${wireY(left + 4)}px;rotate:${r}deg;visibility:hidden`;
    item.setAttribute('aria-label', k.lang === 'zh' ? k.place.zh : k.place.en);
    const img = new Image(); img.alt = ''; img.src = paint(k, 124 * Math.max(2, Math.ceil(devicePixelRatio)) / W).toDataURL(); item.append(img); item.onclick = () => enlarge(k);
    $('line').append(item); hung[i] = item;
    to = { x: stage.clientWidth * left / 100 - box.left, y: wireY(left + 4) - box.top, s: 124 / box.width, r, o: 1 };
  }
  old.className = 'torn'; document.body.append(old); canvas = null;
  Object.assign(old.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', transform: '', transformOrigin: '0 0' });
  const end = () => { old.remove(); if (item) item.style.visibility = ''; };
  if (still) return end();
  old.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-1.5deg)', offset: .2 }, { transform: `translate(${to.x}px,${to.y}px) rotate(${to.r}deg) scale(${to.s})`, opacity: to.o }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.then(end, end);
}

async function press() {
  if (busy) return; busy = true;
  sound('press'); navigator.vibrate?.(18);
  stage.classList.add('printing');
  try {
    await ready;
    const next = await newTicket();
    stage.classList.remove('has-ticket');
    if (current) tear();
    current = next; resize(); show(onScreen(next), next);
    $('map').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(next.place.map); $('map').removeAttribute('aria-disabled');
    await print();
    stage.classList.add('has-ticket'); $('save').disabled = false;
    const z = next.lang === 'zh', p = next.place, f = next.food;
    $('say').textContent = z ? `${p.zh}。${p.textZh}吃饭去 ${f.zh || f.en}。${BIRDS[next.quip.bird].name}：${next.quip.zh}` : `${p.en}. ${p.textEn} Eat at ${f.en}. ${BIRDS[next.quip.bird].name}: ${next.quip.en}`;
  } catch (e) {
    console.error(e);
    $('say').textContent = t('没连上网，再按一下试试。', 'No connection. Press again.');
  }
  stage.classList.remove('printing'); busy = false;
}

// ---------- keeping a ticket
const fileName = k => `Hamilton-Local-${String(k.no).padStart(4, '0')}.png`;
const blobOf = k => new Promise(ok => poster(k).toBlob(ok, 'image/png'));
function download(blob, k) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName(k); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }
async function enlarge(k) {
  const blob = await blobOf(k), file = new File([blob], fileName(k), { type: 'image/png' }), canShare = touch && navigator.canShare?.({ files: [file] });
  URL.revokeObjectURL($('shot').src); $('shot').src = URL.createObjectURL(blob); $('shot').alt = k.lang === 'zh' ? `小票：${k.place.zh}` : `Ticket: ${k.place.en}`;
  $('hold').textContent = touch ? t('长按图片保存', 'Press and hold the picture to save it') : '';
  $('share').hidden = touch && !canShare; $('share').textContent = canShare ? t('发给朋友', 'Share') : t('保存图片', 'Save picture');
  $('share').onclick = () => canShare ? navigator.share({ files: [file] }).catch(() => {}) : download(blob, k);
  $('big').showModal();
}
$('save').onclick = async () => { if (!current) return; touch ? enlarge(current) : download(await blobOf(current), current); };
$('close').onclick = () => $('big').close();
$('big').onclick = e => { if (e.target === $('big')) $('big').close(); };

$('press').onclick = press;
$('lang').onclick = () => { lang = t('en', 'zh'); store.set('hl-lang', lang); words(); };
$('sound').onclick = () => { loud = !loud; store.set('hl-ticket-sound', loud ? 'on' : 'off'); showSound(); };

// Scalloped awning: 12 stripes, dark and light in turn.
$('awning').innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="M${6 + i * 29} 54h29v34a14.5 9 0 0 1-29 0z" fill="var(--${i % 2 ? 'cream' : 'awning'})"/>`).join('') + '<path d="M4 51h352v5H4z" fill="var(--brick-edge)"/>';
const wire = () => { $('line').innerHTML = `<svg aria-hidden="true"><path d="M0 86${Array.from({ length: 50 }, (_, i) => `L${stage.clientWidth * (i + 1) / 50} ${wireY((i + 1) * 2)}`).join('')}"/></svg>`; hung.forEach(b => b && $('line').append(b)); };
addEventListener('resize', () => { resize(); wire(); if (busy) return; current ? lift(canvas.getBoundingClientRect().height) : lift(paper.clientWidth * .05); });
words(); showSound(); resize(); wire(); blank();
