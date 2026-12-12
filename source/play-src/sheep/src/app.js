import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cubeDirs, cubeTex, fibreTile, clumps, ballGeo, furMesh, TINT } from './furball.js';
import { makeSound } from './sound.js';
import { makeClipper } from './clipper.js';
import { makeLimbs } from './sheep.js';

const $ = (id) => document.getElementById(id);
// 语言跟着网站走（网站把选择存在 hl-lang）
let EN = false; try { EN = localStorage.getItem('hl-lang') === 'en'; } catch {}
const T = (zh, en) => EN ? en : zh;
if (EN) { document.documentElement.lang = 'en-NZ'; document.title = document.title.replace('剪羊毛', 'Shear the sheep'); for (const e of document.querySelectorAll('[data-en]')) e.textContent = e.dataset.en; }
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
catch (e) { $('err').style.display = 'grid'; throw e; }

const AX = [1.5, 1.12, 1.12], WOOL = .46, BLADE = .64, STUB = .085, G = 128, B = 20, CNT = 6 * G * G, BN = 6 * B * B;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 60);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .75;
const sun = new THREE.DirectionalLight(0xfff2d8, 2.2);
sun.position.set(-3, 5, 5); scene.add(sun);
const sound = makeSound(), tile = fibreTile(), small = clumps([1, 1, 1], .5, 96);
const V = () => new THREE.Vector3(), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rr = () => Math.random() - .5;
const _a = V(), _b = V(), _c = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

// ---------- 羊 ----------
const sheep = new THREE.Group(); scene.add(sheep);
const limbs = makeLimbs(tile, small); sheep.add(limbs.group);
// 每个格子的位置和毛长
const dirs = cubeDirs(G), len = new Float32Array(CNT), full = new Float32Array(CNT), pos = new Float32Array(CNT * 3), area = new Float32Array(CNT);
const jag = Float32Array.from({ length: CNT }, Math.random);
let total = 0;
for (let k = 0; k < CNT; k++) {
  const x = pos[k * 3] = dirs[k * 3] * AX[0], y = pos[k * 3 + 1] = dirs[k * 3 + 1] * AX[1], z = pos[k * 3 + 2] = dirs[k * 3 + 2] * AX[2];
  const i = k % G, j = ((k / G) | 0) % G, s = (i + .5) / G * 2 - 1, t = (j + .5) / G * 2 - 1;
  area[k] = 4 / (G * G) / Math.pow(1 + s * s + t * t, 1.5) * 1.5;
  // 脖子和腿根不长毛
  const neck = Math.hypot(y - .42, z) < .36 && x > 0, leg = y < 0 && Math.hypot(Math.abs(x) - .78, Math.abs(z) - .48) < .13;
  len[k] = full[k] = neck || leg ? 0 : 1;
  if (full[k]) total += area[k];
}
const lenPix = new Uint8Array(CNT), lenTex = cubeTex(G, lenPix, 1, THREE.RedFormat, THREE.UnsignedByteType);
let lenDirty = true;
// 毛被推歪后的弹性
const bd = cubeDirs(B), bend = new Float32Array(BN * 3), vel = new Float32Array(BN * 3), force = new Float32Array(BN * 3), bendPix = new Uint16Array(BN * 4);
const bendTex = cubeTex(B, bendPix, 4, THREE.RGBAFormat, THREE.HalfFloatType);
for (let o = 0; o < BN; o++) for (let k = 0; k < 3; k++) bd[o * 3 + k] *= AX[k];

let layers = 40;
const fleece = furMesh(ballGeo(24), { tile, clump: clumps(AX, .165, 256), layers, length: WOOL, axes: AX, fib: .52, uniforms: { uLen: { value: lenTex }, uBend: { value: bendTex } } });
const skin = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshStandardMaterial({ color: 0xf0c3a4, roughness: .72, envMapIntensity: .5 }));
skin.scale.set(...AX); sheep.add(skin, fleece);

// ---------- 推子 ----------
const clipper = makeClipper(BLADE); scene.add(clipper.group);
const tool = { p: V().set(0, 0, AX[2]), n: V().set(0, 0, 1), d: V().set(0, 1, 0), side: V(), lift: 1, cut: 0 }; // 羊身上的坐标
const wp = V(), wn = V(), wd = V(), ws = V(); // 同样的东西，画面里的坐标
// 射线碰到羊身的哪一点；碰不到就取最近的边缘
function pick(nx, ny, grow, out) {
  _a.set(nx, ny, .5).unproject(cam); _b.copy(cam.position); sheep.worldToLocal(_a); sheep.worldToLocal(_b); _a.sub(_b);
  const X = AX[0] + grow, Y = AX[1] + grow, Z = AX[2] + grow;
  _a.set(_a.x / X, _a.y / Y, _a.z / Z); _b.set(_b.x / X, _b.y / Y, _b.z / Z);
  const a = _a.lengthSq(), b = _a.dot(_b), D = b * b - a * (_b.lengthSq() - 1);
  out.copy(_b).addScaledVector(_a, (-b - Math.sqrt(Math.max(0, D))) / a).normalize();
  return D > 0; // out 是单位球上的方向
}

// ---------- 毛卷 ----------
const RL = 14, rolls = [];
const rGeo = ballGeo(9, (v) => {
  // 把球捏成圆角圆柱，轴是 X
  const r = Math.hypot(v.y, v.z) || 1e-4, k = Math.pow(Math.pow(Math.abs(v.x), 5) + Math.pow(r, 5), -1 / 5), p = v.clone().multiplyScalar(k);
  const R = Math.pow(Math.hypot(p.y, p.z), 4);
  return [p, new THREE.Vector3(Math.sign(p.x) * Math.pow(Math.abs(p.x), 4), v.y / r * R, v.z / r * R).normalize()];
});
function newRoll() {
  let r = rolls.find((o) => !o.live);
  if (!r) {
    if (rolls.length > 9) return null;
    r = { mesh: furMesh(rGeo, { tile, clump: small, layers: RL, length: .1, axes: [1, 1, 1], fib: .16 }), vel: V(), spin: V() };
    scene.add(r.mesh); rolls.push(r);
  }
  r.live = r.held = r.mesh.visible = true; r.vol = r.ang = 0; r.rad = .05;
  return r;
}

// ---------- 飘起来的小碎毛 ----------
const DN = 90, dp = new Float32Array(DN * 3).fill(-99), dv = new Float32Array(DN * 3);
let di = 0;
const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dc = document.createElement('canvas'); dc.width = dc.height = 64;
{
  const x = dc.getContext('2d'); x.strokeStyle = 'rgba(255,250,232,.9)'; x.lineWidth = 2.2; x.lineCap = 'round';
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3; x.beginPath(); x.arc(32 + Math.cos(a) * 8, 32 + Math.sin(a) * 8, 7 + Math.random() * 11, a, a + 1.6 + Math.random()); x.stroke(); }
}
const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dc), size: .13, transparent: true, depthWrite: false }));
dust.frustumCulled = false; scene.add(dust);
function fluff(p, n, d) {
  di = (di + 1) % DN; const o = di * 3;
  for (let k = 0; k < 3; k++) { dp[o + k] = p.getComponent(k) + n.getComponent(k) * .25 + rr() * .5; dv[o + k] = n.getComponent(k) * (.7 + Math.random() * .7) + d.getComponent(k) * .5 + rr() * 1.2; }
  dv[o + 1] += .4;
}

// ---------- 操作：羊身上拖是剪毛，空地上拖是转羊，两指转动加缩放 ----------
const ptrs = new Map(), ptr = { x: 0, y: 0, seen: false, touch: false, fresh: false };
let mode = '', yaw = -.72, pitch = .16, vy = 0, vp = 0, zoom = 1, pinch = 0;
const setPtr = (e) => {
  const r = canvas.getBoundingClientRect();
  ptr.x = (e.clientX - r.left) / r.width * 2 - 1; ptr.y = 1 - (e.clientY - r.top) / r.height * 2;
  ptr.touch = e.pointerType !== 'mouse'; ptr.seen = true;
};
const spread = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault(); sound.start(); try { canvas.setPointerCapture(e.pointerId); } catch {}
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size === 2) { release(); mode = 'turn'; pinch = spread(); return; }
  if (ptrs.size > 2) return;
  setPtr(e); vy = vp = 0;
  mode = pick(ptr.x, ptr.y, .24, _c) ? 'cut' : 'turn'; ptr.fresh = true;
});
canvas.addEventListener('pointermove', (e) => {
  const o = ptrs.get(e.pointerId);
  if (!o) { if (!ptrs.size) setPtr(e); return; }
  const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY;
  if (mode === 'cut') { setPtr(e); return; }
  const s = .0075 / ptrs.size; vy = dx * s; vp = dy * s; yaw += vy; pitch += vp;
  if (ptrs.size === 2) { const n = spread(); setZoom(zoom * n / (pinch || n)); pinch = n; }
});
const up = (e) => { if (!ptrs.delete(e.pointerId)) return; if (mode === 'cut') release(); if (!ptrs.size) mode = ''; };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * .001)); }, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('touchend', () => sound.start()); // iPhone 要在松手时才肯出声
$('snd').onclick = (e) => { const on = sound.toggle(); e.target.textContent = on ? T('静音', 'Mute') : T('开声音', 'Sound on'); };
$('grow').onclick = () => { sound.start(); grow(); };
// 换装
const LOOKS = [['原色', [1, 1, 1, 0]], ['圣诞', [1, 1, 1, 0]], ['粉色', [1, .66, .74, 0]], ['彩虹', [1, 1, 1, 1]]];
let look = 0;
$('look').onclick = () => {
  look = (look + 1) % LOOKS.length; TINT.value.set(...LOOKS[look][1]); limbs.hat.visible = look === 1;
  if (!calm) shake = .45; sound.start(); sound.puff(.5);
};
// 拍照：收起推子，连背景一起存成一张图
$('snap').onclick = () => {
  const seen = clipper.group.visible; clipper.group.visible = false; renderer.render(scene, cam);
  const w = canvas.width, h = canvas.height, s = Math.min(w, h * .8), t = Math.min(h, s * 1.25), k = document.createElement('canvas'), x = k.getContext('2d');
  k.width = 1080; k.height = Math.round(1080 * t / s);
  const g = x.createRadialGradient(540, k.height * .42, 0, 540, k.height * .42, k.height * .75);
  g.addColorStop(0, '#9dbb6c'); g.addColorStop(.62, '#6f9549'); g.addColorStop(1, '#547a38'); x.fillStyle = g; x.fillRect(0, 0, k.width, k.height);
  x.drawImage(canvas, (w - s) / 2, (h - t) / 2, s, t, 0, 0, k.width, k.height);
  clipper.group.visible = seen;
  $('pic').src = k.toDataURL('image/jpeg', .9); $('shot').hidden = false; $('close').focus();
};
$('close').onclick = () => { $('shot').hidden = true; };
const buzz = (ms) => { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms); };

let held = null, growing = 0, done = false, left = 1, shake = 0, started = false;
function grow() { release(); growing = .0001; done = false; $('grow').classList.remove('go'); $('grow').textContent = T('重新长毛', 'Regrow'); sound.puff(.7); }
function release() {
  if (!held) return;
  const r = held; held = null; r.held = false;
  if (r.rad < .1) { r.live = r.mesh.visible = false; return; }
  r.vel.copy(wd).multiplyScalar(.7).addScaledVector(wn, 1.6); r.vel.x += rr() * .5; r.vel.y += .5;
  r.spin.set(rr() * 2, rr() * 2, rr() * 2.5); sound.puff(Math.min(1, r.rad * 2.4)); buzz(12);
}
function finish() {
  done = true; release();
  for (let k = 0; k < CNT; k++) if (len[k] > .12) { len[k] = STUB; if (Math.random() < .02) fluff(sheep.localToWorld(_c.set(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])), wn, wd); }
  lenDirty = true; if (!calm) shake = 1.1; sound.puff(1);
  $('grow').textContent = T('再长一次', 'Again'); $('grow').classList.add('go');
}

function shear(p0, dist) {
  const { d, side: s } = tool, hw = BLADE / 2 + .01, R2 = (hw + dist + .15) ** 2;
  let vol = 0;
  for (let k = 0, o = 0; k < CNT; k++, o += 3) {
    const x = pos[o] - p0.x, y = pos[o + 1] - p0.y, z = pos[o + 2] - p0.z;
    if (x * x + y * y + z * z > R2) continue;
    const al = x * d.x + y * d.y + z * d.z, pe = x * s.x + y * s.y + z * s.z; // 顺着推的方向 / 横着
    if (al < -.1 || al > dist + .05 || Math.abs(pe) > hw - .05 * jag[k]) continue;
    const to = STUB + .012 * Math.sin(pe * 62) + .012 * (jag[k] - .5); // 留下一道道梳齿印
    if (len[k] > to) { if (len[k] > .3) vol += (len[k] - to) * area[k]; len[k] = to; lenDirty = true; }
  }
  return vol;
}
function push(p, d, amt, rad, out) {
  for (let o = 0; o < BN * 3; o += 3) {
    const x = bd[o] - p.x, y = bd[o + 1] - p.y, z = bd[o + 2] - p.z, q = x * x + y * y + z * z;
    if (q > 4 * rad * rad) continue;
    const f = Math.exp(-q / (rad * rad) * 1.6), e = f * out / (Math.sqrt(q) + .05);
    force[o] += f * d.x * amt + x * e; force[o + 1] += f * d.y * amt + y * e; force[o + 2] += f * d.z * amt + z * e;
  }
}

// ---------- 每一帧 ----------
let time = 0, buzzT = 0;
const prev = V(), mv = V(), want = V(), Zv = V(), Xv = V(), Yv = V();
function step(dt) {
  time += dt; force.fill(0);
  const cutting = mode === 'cut' && !growing;
  // 转羊：松手后带点惯性；剪到边缘时羊自己慢慢转过来
  if (mode !== 'turn') { yaw += vy; pitch += vp; const k = Math.exp(-dt * 4); vy *= k; vp *= k; }
  if (cutting) { const e = clamp((.8 - wn.z) / .5, 0, 1); yaw -= wn.x * e * 1.5 * dt; pitch += wn.y * e * 1.3 * dt; }
  pitch = clamp(pitch, -1.45, 1.45);
  let s = 0;
  if (shake > 0) { shake -= dt; s = Math.sin(shake * 36) * clamp(shake * 1.6, 0, 1); }
  sheep.rotation.set(pitch, yaw, s * .09, 'XYZ'); sheep.position.x = -.3 * Math.cos(yaw); sheep.position.y = .12 + (calm ? 0 : Math.sin(time * 1.7) * .02);
  sheep.updateMatrixWorld();

  // 推子跟手；手指会挡住画面，所以触屏时推子在手指上方一点
  tool.lift += ((cutting ? 0 : 1) - tool.lift) * (1 - Math.exp(-dt * 18));
  const jump = ptr.fresh; ptr.fresh = false; prev.copy(tool.p);
  if (!ptr.seen) pick(.1, -.12, WOOL, _c);
  else if (mode !== 'turn') pick(ptr.x, ptr.y + (ptr.touch ? .9 / viewH : 0), .1 + tool.lift * WOOL, _c);
  else _c.set(tool.p.x / AX[0], tool.p.y / AX[1], tool.p.z / AX[2]);
  _b.set(tool.p.x / AX[0], tool.p.y / AX[1], tool.p.z / AX[2]).lerp(_c, jump ? 1 : 1 - Math.exp(-dt * 26)).normalize();
  tool.p.set(_b.x * AX[0], _b.y * AX[1], _b.z * AX[2]); tool.n.set(_b.x / AX[0], _b.y / AX[1], _b.z / AX[2]).normalize();
  mv.copy(tool.p).sub(prev);
  const dist = mv.length();
  if (dist > .0015 && !jump && mode !== 'turn') {
    want.copy(mv).divideScalar(dist);
    if (tool.d.dot(want) < -.95) tool.d.addScaledVector(tool.side, .2); // 正好掉头时先偏一点
    tool.d.lerp(want, 1 - Math.exp(-dist * (cutting ? 9 : 3.5)));
  }
  tool.d.addScaledVector(tool.n, -tool.d.dot(tool.n));
  if (tool.d.lengthSq() < 1e-5) tool.d.set(tool.n.y, -tool.n.x, .01);
  tool.d.normalize(); tool.side.crossVectors(tool.d, tool.n);

  let cutNow = 0;
  if (cutting) {
    if (!jump && dist > .0004) {
      const n = Math.ceil(dist / .14); let vol = 0; // 分小段剪，甩快了也不漏
      for (let i = 0; i < n; i++) {
        _c.copy(prev).addScaledVector(mv, i / n); _c.divideScalar(Math.hypot(_c.x / AX[0], _c.y / AX[1], _c.z / AX[2]) || 1);
        vol += shear(_c, dist / n);
      }
      if (vol > 0) {
        cutNow = Math.min(1, vol / (BLADE * Math.max(dist, .004)));
        if (!held) held = newRoll();
        if (held) { held.vol += vol; held.rad = .06 + Math.sqrt(held.vol / BLADE * .06); }
        if (Math.random() < cutNow * .5) fluff(wp, wn, wd);
        if (time - buzzT > .09) { buzzT = time; buzz(7); }
        started = true;
      }
    }
    push(_c.copy(tool.p).addScaledVector(tool.d, .22), tool.d, 42, .42, 15);
  } else if (ptr.seen && !mode) push(tool.p, mv, 6 / dt, .4, 3 * Math.min(1, dist / dt));
  tool.cut += (cutNow - tool.cut) * (1 - Math.exp(-dt * 14)); sound.set(cutting, tool.cut);

  // 摆推子
  wn.copy(tool.n).applyQuaternion(sheep.quaternion); wd.copy(tool.d).applyQuaternion(sheep.quaternion); ws.crossVectors(wd, wn);
  sheep.localToWorld(wp.copy(tool.p));
  Zv.copy(wn).multiplyScalar(.7).add(_a.set(0, 0, .3)).normalize(); Xv.crossVectors(wd, Zv).normalize(); Yv.crossVectors(Zv, Xv);
  const g = clipper.group;
  g.quaternion.setFromRotationMatrix(_m.makeBasis(Xv, Yv, Zv)); g.rotateX(tool.lift * .12);
  g.position.copy(wp).addScaledVector(wn, .05 + tool.lift * (WOOL + .12)).addScaledVector(Xv, cutting ? Math.sin(time * 190) * .004 : 0);
  g.visible = mode !== 'turn';
  clipper.cutter.position.x = cutting ? Math.sin(time * 120) * .035 : 0;

  // 毛卷：先在推子前面越滚越大，松手或太大就掉下去
  for (const r of rolls) {
    if (!r.live) continue;
    const m = r.mesh, R = r.rad;
    if (r.held) {
      r.ang -= dist / (R + .1);
      m.position.copy(wp).addScaledVector(wd, .2 + R * 1.15).addScaledVector(wn, .2 + R * .95);
      m.quaternion.setFromRotationMatrix(_m.makeBasis(ws, wd, wn)).multiply(_q.setFromAxisAngle(_a.set(1, 0, 0), r.ang));
      if (R > .33) release();
    } else {
      r.vel.y -= 7.5 * dt; m.position.addScaledVector(r.vel, dt);
      // 碰到羊身就滑开
      sheep.worldToLocal(_c.copy(m.position));
      const e = R * .9, l = Math.hypot(_c.x / (AX[0] + e), _c.y / (AX[1] + e), _c.z / (AX[2] + e));
      if (l < 1) {
        m.position.copy(sheep.localToWorld(_c.divideScalar(l || 1)));
        _b.copy(m.position).sub(sheep.position).normalize();
        const vn = r.vel.dot(_b); if (vn < 0) r.vel.addScaledVector(_b, -vn * 1.25);
        r.vel.z += 2.5 * dt;
      }
      r.spin.x += dt * 5; const w = r.spin.length();
      m.quaternion.premultiply(_q.setFromAxisAngle(_a.copy(r.spin).divideScalar(w || 1), w * dt));
      if (m.position.y < -viewH / 2 - 1.5) r.live = m.visible = false;
    }
    m.material.uniforms.uA.value.set(BLADE * .42, R, R);
  }
  for (let o = 0; o < DN * 3; o += 3) {
    if (dp[o + 1] < -90) continue;
    dv[o + 1] -= 1.1 * dt;
    for (let k = 0; k < 3; k++) { dv[o + k] *= 1 - 1.4 * dt; dp[o + k] += dv[o + k] * dt; }
    if (dp[o + 1] < -viewH) dp[o + 1] = -99;
  }
  dGeo.attributes.position.needsUpdate = true;

  // 长毛：从肚子往背上一阵一阵冒出来
  if (growing) {
    growing += dt; let all = true;
    for (let k = 0; k < CNT; k++) if (len[k] < full[k]) { all = false; if (growing * 1.1 > (dirs[k * 3 + 1] * .5 + .5) * .9) len[k] = Math.min(1, len[k] + dt * 1.9); }
    push(_c.set(rr() * 2.4, (growing / .9 - 1) * 1.1, rr() * 2.2), _b.set(rr(), .8, rr()), 22, .9, 12);
    lenDirty = true; if (all) growing = 0;
  }
  const damp = Math.exp(-5.2 * dt);
  for (let o = 0; o < BN * 3; o++) { vel[o] = (vel[o] + (force[o] - 190 * bend[o]) * dt) * damp; bend[o] = clamp(bend[o] + vel[o] * dt, -.4, .4); }
  for (let o = 0; o < BN; o++) for (let k = 0; k < 3; k++) bendPix[o * 4 + k] = THREE.DataUtils.toHalfFloat(bend[o * 3 + k]);
  bendTex.needsUpdate = true;
  if (lenDirty) {
    lenDirty = false; let tall = 0;
    for (let k = 0; k < CNT; k++) { lenPix[k] = len[k] * 255; if (len[k] > .3) tall += area[k]; }
    lenTex.needsUpdate = true; left = tall / total;
    // 只剩零星几撮就自动掉光，不用追着边角找
    if (left < .035 && !growing && !done) finish();
    if (started) $('hint').textContent = done ? T('剪干净了', 'All done') : growing ? T('长回来了', 'Growing back') : T('还剩 ', '') + Math.ceil(left * 100) + T('%', '% left');
  }
  limbs.update(dt, time, clamp(-tool.p.z, -1, 1), done);
}

// ---------- 尺寸和流畅度 ----------
const maxDpr = Math.min(2, window.devicePixelRatio || 1), LEVELS = [[2, 40], [1.5, 34], [1.25, 26], [1, 20]];
let dpr = maxDpr, level = 0, base = 0, settled = false, viewH = 5, last = 0, frames = 0, slow = 0, fps = 0;
function size() {
  const w = innerWidth, h = innerHeight, asp = w / h;
  if (!w || !h) return;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  viewH = Math.max(4.7, 4.1 / asp) / zoom;
  cam.aspect = asp; cam.position.z = viewH / 2 / Math.tan(cam.fov * Math.PI / 360) + .6; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function setZoom(z) { zoom = clamp(z, .8, 1.9); size(); }
addEventListener('resize', size); size();
function setLevel(n) {
  level = n; dpr = Math.min(maxDpr, LEVELS[n][0]); layers = LEVELS[n][1];
  fleece.material.uniforms.uN.value = layers; fleece.geometry.instanceCount = layers; size();
}
// 卡了才降；如果降了也没变快（比如省电模式锁 30 帧），就还原，不白白牺牲画质
function tune() {
  if (settled) return;
  if (base && fps < base * 1.12) { setLevel(level - 1); settled = true; return; }
  if (fps < 43 && level < LEVELS.length - 1) { base = fps; setLevel(level + 1); } else base = 0;
}
function loop(t) {
  const raw = (t - last) / 1000; last = t;
  step(clamp(raw, .001, .034)); renderer.render(scene, cam);
  if (raw < .2) { frames++; slow += raw; if (frames === 50) { fps = Math.round(50 / slow); tune(); frames = slow = 0; } }
  requestAnimationFrame(loop);
}
requestAnimationFrame((t) => { last = t; requestAnimationFrame(loop); });

window.__shear = {
  info: () => ({ left, fps, dpr, layers, level, yaw, pitch, mode, rolls: rolls.filter((r) => r.live).length, tris: renderer.info.render.triangles }),
  step, render: () => renderer.render(scene, cam), turn: (y, p) => { yaw = y; pitch = p; vy = vp = 0; },
  hat: (v) => { limbs.hat.visible = v; },
  aim: (x, y, z) => tool.d.set(x, y, z).applyQuaternion(_q.copy(sheep.quaternion).invert()), // 录动图时锁住推子朝向
};
