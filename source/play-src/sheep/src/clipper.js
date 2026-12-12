import * as THREE from 'three';

// 剪羊毛的电推子，刀口朝 +Y
export function makeClipper(width) {
  const metal = new THREE.MeshStandardMaterial({ color: 0xd9dde0, metalness: 1, roughness: .24 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x8b9297, metalness: 1, roughness: .34 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc9301f, roughness: .34, clearcoat: .8, clearcoatRoughness: .2 });
  const black = new THREE.MeshStandardMaterial({ color: 0x24272a, roughness: .6 });

  const comb = (n, w, l, root, m) => {
    const s = new THREE.Shape(), st = w / n;
    s.moveTo(-w * .36, -root); s.lineTo(-w / 2, 0);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + i * st;
      s.lineTo(x + st * .12, l * .8); s.quadraticCurveTo(x + st * .34, l * 1.1, x + st * .56, l * .8);
      s.lineTo(x + st * .68, 0); s.lineTo(x + st, 0);
    }
    s.lineTo(w * .36, -root);
    return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), m);
  };
  const group = new THREE.Group(), T = new THREE.Group();
  T.position.y = -.1; group.add(T);
  const teeth = comb(11, width, .17, .16, metal); teeth.position.z = .03;
  const cutter = comb(4, width * .74, .1, .14, dark); cutter.position.set(0, -.01, .066);
  T.add(teeth, cutter);

  const add = (parent, geo, m, y, z, rx = 0, sc) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(0, y, z); o.rotation.x = rx; if (sc) o.scale.set(...sc);
    parent.add(o); return o;
  };
  add(T, new THREE.CylinderGeometry(.235, .13, .34, 28), metal, -.27, .12, 0, [1, 1, .5]);
  add(T, new THREE.CylinderGeometry(.035, .035, .16, 16), dark, -.2, .2, Math.PI / 2);
  add(T, new THREE.SphereGeometry(.07, 20, 14), metal, -.2, .28, 0, [1, 1, .6]);

  const h = new THREE.Group();
  h.position.set(0, -.4, .13); h.rotation.x = -.3; T.add(h);
  add(h, new THREE.CylinderGeometry(.142, .13, .09, 28), black, -.03, 0);
  const pr = [[.13, 0], [.15, -.08], [.162, -.3], [.15, -.62], [.168, -.95], [.16, -1.1], [.1, -1.18], [.001, -1.19]].reverse().map((a) => new THREE.Vector2(...a));
  const pts = new THREE.SplineCurve(pr).getPoints(40).map((p) => new THREE.Vector2(Math.max(.001, p.x), p.y));
  add(h, new THREE.LatheGeometry(pts, 32), red, -.07, 0);
  for (let i = 0; i < 4; i++) add(h, new THREE.TorusGeometry(.158, .008, 8, 32), black, -.6 - i * .07, 0, Math.PI / 2);
  const path = new THREE.CatmullRomCurve3([[0, -1.22, 0], [0, -1.5, .02], [.08, -1.9, -.2], [0, -2.8, -.9]].map((a) => new THREE.Vector3(...a)));
  h.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, .03, 8), black));
  return { group, cutter };
}
