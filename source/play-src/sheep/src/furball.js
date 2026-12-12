import * as THREE from 'three';

// 立方体贴图的六个面：[朝向, 横轴, 纵轴]，顺序和 WebGL 一致
export const FACES = [
  [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]],
  [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]],
];
// 每个格子对应的方向，按 面→行→列 排
export function cubeDirs(n) {
  const out = new Float32Array(6 * n * n * 3);
  let o = 0;
  for (const [F, U, V] of FACES) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const s = (i + .5) / n * 2 - 1, t = (j + .5) / n * 2 - 1, l = 1 / Math.sqrt(1 + s * s + t * t);
    for (let k = 0; k < 3; k++) out[o++] = (F[k] + U[k] * s + V[k] * t) * l;
  }
  return out;
}
export function cubeTex(n, data, ch, format, type) {
  const faces = FACES.map((_, f) => new THREE.DataTexture(data.subarray(f * n * n * ch, (f + 1) * n * n * ch), n, n, format, type));
  const t = new THREE.CubeTexture(faces, THREE.CubeReflectionMapping, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearFilter, format, type);
  t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}

// 单根毛的随机纹理
export function fibreTile(size = 1024) {
  const d = new Uint8Array(size * size), rnd = new Float32Array(size * size), w = (n) => (n + size) % size;
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const s = rnd[y * size + x] * 2 + rnd[y * size + w(x + 1)] + rnd[y * size + w(x - 1)] + rnd[w(y + 1) * size + x] + rnd[w(y - 1) * size + x];
    d[y * size + x] = Math.max(0, Math.min(255, ((s / 6 - .5) * 2.1 + .5) * 255));
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// 毛簇：在椭球表面撒点，每个格子记下到最近一簇的距离和方向。整圈没有接缝
export function clumps(A, cell, n) {
  const key = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + z + 64, grid = new Map(), P = [];
  const near = (x, y, z, fn) => {
    const a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = grid.get(key(a + i, b + j, c + k)); if (l) for (const p of l) fn(p); }
  };
  for (let t = 0; t < 26000; t++) {
    const z = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    const x = r * Math.cos(a) * A[0], y = r * Math.sin(a) * A[1], w = z * A[2];
    let ok = true; const m = (cell * .8) ** 2;
    near(x, y, w, (p) => { if ((p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - w) ** 2 < m) ok = false; });
    if (!ok) continue;
    const k = key(Math.floor(x / cell), Math.floor(y / cell), Math.floor(w / cell)), q = [x, y, w];
    P.push(q); if (grid.has(k)) grid.get(k).push(q); else grid.set(k, [q]);
  }
  const dirs = cubeDirs(n), d = new Uint8Array(6 * n * n * 4);
  for (let i = 0; i < 6 * n * n; i++) {
    const x = dirs[i * 3] * A[0], y = dirs[i * 3 + 1] * A[1], z = dirs[i * 3 + 2] * A[2];
    let best = 9, b = null;
    near(x, y, z, (p) => { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2; if (q < best) { best = q; b = p; } });
    d[i * 4] = Math.min(1, Math.sqrt(best) / cell / 1.25) * 255;
    for (let k = 0; k < 3; k++) d[i * 4 + 1 + k] = b ? ((b[k] - [x, y, z][k]) / cell * .4 + .5) * 255 : 127;
  }
  const t = cubeTex(n, d, 4, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.userData = { cell: new THREE.Vector3(cell / A[0], cell / A[1], cell / A[2]) };
  return t;
}

// 球面网格；shape 可以把它捏成别的样子（毛卷用）
export function ballGeo(seg, shape) {
  const pos = [], nor = [], dir = [], fU = [], fV = [], fN = [], idx = [], n = seg + 1;
  const v = new THREE.Vector3();
  for (const [F, U, V] of FACES) {
    const base = pos.length / 3;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const s = Math.tan((i / seg * 2 - 1) * Math.PI / 4), t = Math.tan((j / seg * 2 - 1) * Math.PI / 4);
      v.set(F[0] + U[0] * s + V[0] * t, F[1] + U[1] * s + V[1] * t, F[2] + U[2] * s + V[2] * t).normalize();
      const [p, q] = shape ? shape(v) : [v, v];
      pos.push(p.x, p.y, p.z); nor.push(q.x, q.y, q.z); dir.push(v.x, v.y, v.z);
      fU.push(...U); fV.push(...V); fN.push(...F);
      if (i < seg && j < seg) { const a = base + j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  for (const [k, a] of [['position', pos], ['normal', nor], ['dir', dir], ['fU', fU], ['fV', fV], ['fN', fN]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return g;
}

// 毛色，所有毛共用：rgb 是颜色，w=1 时变彩虹
export const TINT = { value: new THREE.Vector4(1, 1, 1, 0) };

const vert = /* glsl */`
uniform float uN, uL; uniform vec3 uA;
#ifdef FLEECE
uniform samplerCube uBend, uLen;
#endif
attribute vec3 dir, fU, fV, fN;
varying vec3 vDir, vNor, vPos, vU, vV, vF; varying float vH;
void main(){
  // 从外层往里画，外层先挡住里层，手机省力
  float h = 1. - float(gl_InstanceID) / uN;
  vH = h; vDir = dir; vU = fU; vV = fV; vF = fN;
  vec3 N = normalize(normal / uA), p = position * uA;
  vNor = N;
  #ifdef FLEECE
  vec3 b = texture(uBend, dir).xyz;
  // 切口边上的毛往空的一侧塌一点
  vec3 T = normalize(cross(abs(N.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), N)), B = cross(N, T);
  float l0 = texture(uLen, dir).r;
  vec3 eT = T * .12 / uA, eB = B * .12 / uA;
  b -= (T * (texture(uLen, dir + eT).r - texture(uLen, dir - eT).r) + B * (texture(uLen, dir + eB).r - texture(uLen, dir - eB).r)) * .16 * smoothstep(.2, .8, l0);
  p += b * h * h - N * dot(b, b) * h * .9;
  #endif
  p += N * h * uL; vPos = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;

const frag = /* glsl */`
uniform sampler2D uTile; uniform samplerCube uClump; uniform vec3 uA, uCell, uLight, uCam; uniform float uFib; uniform vec4 uTint;
#ifdef FLEECE
uniform samplerCube uLen;
#endif
varying vec3 vDir, vNor, vPos, vU, vV, vF; varying float vH;
void main(){
  vec3 dir = normalize(vDir);
  float len = 1., cutv = 0.;
  #ifdef FLEECE
  len = texture(uLen, dir).r;
  if (vH > len + .02 || len < .02) discard;
  #endif
  vec4 t = texture(uClump, dir);
  vec3 c = (t.gba - .5) / .4;           // 到毛簇中心，单位是一簇
  float s = 1. - .32 * vH;              // 越往上越收拢成一撮
  float d = t.r * 1.25 / s;
  float top = 1. - .5 * d * d;          // 每撮顶上是圆的
  vec3 pd = dir + c * uCell * (1. - 1. / s);
  vec2 q = vec2(dot(pd, vU), dot(pd, vV)) / dot(pd, vF) * uFib;
  float a = vH * 13. + (q.x + q.y) * 18.; // 毛是卷的：越往上转得越多
  float f = texture2D(uTile, q + vec2(cos(a), sin(a)) * .0046 * (.3 + vH)).r;
  top *= .8 + .32 * f;
  if (vH > top) discard;
  float rel = vH / max(top, .05);
  if (f < mix(.12, .56, rel * rel)) discard;

  vec3 N = normalize(vNor), n = normalize(N - c * 1.15 * vH);
  float dif = clamp(dot(n, uLight) * .62 + .42, 0., 1.);
  float ao = mix(.46, 1., smoothstep(0., .8, vH)) * mix(1., .74, smoothstep(.35, .95, d));
  float tone = .5 + .5 * sin(dir.x * 5. + 1.3 * sin(dir.y * 4.) + dir.z * 3.);
  vec3 root = vec3(.95, .78, .58), tip = mix(vec3(1., .965, .88), vec3(.985, .93, .83), tone);
  #ifdef FLEECE
  // 剪过的地方，被旁边高高的毛挡住光
  vec3 lt = (uLight - N * dot(uLight, N)) / uA; float sh = 0.;
  for (int i = 1; i <= 4; i++) sh += smoothstep(0., .35, texture(uLen, dir + lt * (float(i) * .09)).r - vH - float(i) * .12);
  float lit = 1. - .1 * sh;
  ao = mix(ao * lit, max(ao, .94) * lit, 1. - smoothstep(.1, .45, len));
  // 剪过的短绒：奶白带一点粉
  cutv = 1. - smoothstep(.12, .4, len);
  root = mix(root, mix(vec3(.97, .81, .73), vec3(1., .93, .85), smoothstep(.03, .11, vH)), cutv);
  tip = mix(tip, root, cutv);
  #endif
  vec3 col = mix(root, tip, smoothstep(0., .7, vH));
  col *= ao * mix(vec3(.60, .58, .62), vec3(1.10, 1.07, 1.0), dif) * (.84 + .3 * f);
  vec3 bow = .72 + .34 * cos(6.2832 * (dir.x * .55 + dir.y * .12 + vec3(0., .33, .67)));
  col *= mix(mix(uTint.rgb, bow, uTint.w), vec3(1.), cutv);
  float rim = pow(1. - clamp(dot(N, normalize(uCam - vPos)), 0., 1.), 2.5);
  col += rim * vec3(.16, .15, .10) * vH;
  gl_FragColor = vec4(col, 1.);
}`;

export const LIGHT = new THREE.Vector3(-.45, .75, .62).normalize();
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export function furMesh(geo, o) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  g.instanceCount = o.layers;
  const u = {
    uN: { value: o.layers }, uL: { value: o.length }, uA: { value: new THREE.Vector3(...o.axes) }, uTile: { value: o.tile }, uClump: { value: o.clump },
    uCell: { value: o.clump.userData.cell }, uFib: { value: o.fib }, uTint: TINT, uLight: { value: new THREE.Vector3() }, uCam: { value: new THREE.Vector3() }, ...(o.uniforms || {}),
  };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, defines: o.uniforms ? { FLEECE: 1 } : {}, uniforms: u, toneMapped: false }));
  m.frustumCulled = false;
  m.onBeforeRender = (r, s, cam) => {
    m.getWorldQuaternion(_q).invert(); u.uLight.value.copy(LIGHT).applyQuaternion(_q);
    u.uCam.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(_m.copy(m.matrixWorld).invert());
    m.material.uniformsNeedUpdate = true;
  };
  return m;
}
