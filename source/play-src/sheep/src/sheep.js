import * as THREE from 'three';
import { ballGeo, furMesh } from './furball.js';

// 头、耳朵、腿、尾巴。羊头朝 +X
export function makeLimbs(tile, clump) {
  const g = new THREE.Group();
  const coal = new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: .78, envMapIntensity: .6 });
  const hoof = new THREE.MeshStandardMaterial({ color: 0x1d1918, roughness: .5 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xc98a80, roughness: .8 });
  const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: .25 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0c0a0a, roughness: .12 });
  const ball = new THREE.SphereGeometry(1, 32, 24);
  const put = (p, geo, m, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };
  const fur = (p, axes, length, x, y, z) => { const m = furMesh(ballGeo(10), { tile, clump, layers: 16, length, axes, fib: .16 }); m.position.set(x, y, z); p.add(m); return m; };

  const head = new THREE.Group(); head.position.set(1.62, .42, 0); g.add(head);
  put(head, ball, coal, .02, 0, 0, .46, .42, .38);
  const face = put(head, ball, coal, .4, -.16, 0, .4, .27, .27); face.rotation.z = -.32;
  for (const s of [-1, 1]) put(head, ball, hoof, .745, -.22, s * .085, .03, .022, .03);
  const eyes = [], ears = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(.3, .12, s * .28); e.rotation.y = -s * .75; head.add(e);
    put(e, ball, white, 0, 0, 0, .1, .115, .1); put(e, ball, black, .055, -.005, 0, .062, .075, .062); put(e, ball, white, .108, .035, .02, .017);
    eyes.push(e);
    const r = new THREE.Group(); r.position.set(-.06, .16, s * .34); r.rotation.set(-s * .25, 0, 0); head.add(r);
    put(r, ball, coal, 0, 0, s * .24, .1, .06, .27); put(r, ball, pink, .035, -.015, s * .24, .075, .045, .2); ears.push(r);
  }
  fur(head, [.26, .2, .27], .2, -.04, .34, 0);
  // 圣诞帽
  const hat = new THREE.Group(); hat.position.set(-.06, .6, 0); hat.rotation.z = .16; hat.visible = false; head.add(hat);
  const red = new THREE.MeshStandardMaterial({ color: 0xc4231c, roughness: .85, envMapIntensity: .6, side: THREE.DoubleSide });
  const plush = new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 1 });
  const cone = new THREE.CylinderGeometry(.02, .33, .72, 28, 14, true), cp = cone.attributes.position;
  for (let i = 0; i < cp.count; i++) { const t = cp.getY(i) / .72 + .5; cp.setX(i, cp.getX(i) - t * t * .42); cp.setY(i, (t - t * t * .32) * .72); } // 帽尖往后耷拉
  cone.computeVertexNormals(); hat.add(new THREE.Mesh(cone, red));
  const brim = put(hat, new THREE.TorusGeometry(.33, .085, 14, 36), plush, 0, .02, 0); brim.rotation.x = Math.PI / 2;
  put(hat, ball, plush, -.43, .5, 0, .115);
  const tail = new THREE.Group(); tail.position.set(-1.62, .2, 0); g.add(tail); fur(tail, [.17, .2, .16], .17, -.16, 0, 0);

  const legs = [], shin = new THREE.CylinderGeometry(.135, .105, .85, 20), foot = new THREE.CylinderGeometry(.115, .14, .17, 20);
  for (const x of [.78, -.78]) for (const s of [-1, 1]) {
    const l = new THREE.Group(); l.position.set(x, -.72, s * .48); g.add(l);
    put(l, shin, coal, 0, -.5, 0); put(l, foot, hoof, .02, -.98, 0); legs.push(l);
  }
  let blink = 2, flick = 3, happy = 0;
  return {
    group: g, hat,
    update(dt, t, look, done) {
      happy += ((done ? 1 : 0) - happy) * (1 - Math.exp(-dt * 8));
      blink -= dt; if (blink < -.14) blink = 1.6 + Math.random() * 3.5;
      flick -= dt; if (flick < -.35) flick = 2 + Math.random() * 4;
      const c = Math.max(.1, Math.min(blink < 0 ? .1 : 1, 1 - happy * .85));
      for (const e of eyes) e.scale.y = c;
      ears.forEach((r, i) => { r.rotation.x = (i ? -.25 : .25) + (flick < 0 ? Math.sin(flick * 45) * .22 : 0); });
      // 头会朝推子那边转一点
      head.rotation.y += (look * .32 - head.rotation.y) * (1 - Math.exp(-dt * 3)); head.rotation.z = Math.sin(t * 1.3) * .03 + happy * .12;
      tail.rotation.y = Math.sin(t * (done ? 22 : 2.4)) * (done ? .5 : .12);
      legs.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.5 + i * 1.8) * .05; });
    },
  };
}
