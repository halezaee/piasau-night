import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAP } from './mapdata.js';

export const HX = MAP.half[0], HZ = MAP.half[1];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();

// geometry part with baked transform + vertex colour
function P(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  g.applyMatrix4(_m);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const box = (w, h, d, c, x, y, z, rx = 0, ry = 0, rz = 0) => P(B(w, h, d), c, x, y, z, rx, ry, rz);
const merge = parts => mergeGeometries(parts, false);
function prism(w, h, len) { // gable roof, ridge along z
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }); g.translate(0, 0, -len / 2); return g;
}

export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

// ---------- prototype geometries ----------
function houseGeo() {
  const p = [], wood = 0x7d6b55, post = 0x3a2c20;
  for (const x of [-3.2, 0, 3.2]) for (const z of [-2.6, 2.6]) p.push(box(0.22, 1.8, 0.22, post, x, 0.9, z));
  p.push(box(7, 2.8, 5.6, wood, 0, 3.2, 0));
  p.push(box(7.4, 0.15, 6.2, 0x4a3a2a, 0, 1.8, 0.2));
  p.push(box(1.0, 2.0, 0.06, 0x24180f, 0.6, 2.9, 2.83));
  p.push(box(1.1, 0.9, 0.06, 0x0c0f12, -2.2, 3.3, 2.83));
  p.push(box(1.1, 0.9, 0.06, 0x0c0f12, 2.4, 3.3, 2.83));
  p.push(box(0.06, 0.9, 1.1, 0x0c0f12, 3.53, 3.3, 0));
  p.push(box(1.0, 0.12, 2.4, 0x4a3a2a, 0.6, 0.95, 3.8, -0.62));
  p.push(P(new THREE.ConeGeometry(5.6, 2.2, 4), 0x80868c, 0, 5.7, 0, 0, Math.PI / 4, 0, 1, 1, 0.86));
  return merge(p);
}
function treeGeo() {
  return merge([P(new THREE.CylinderGeometry(0.18, 0.32, 4.4, 5), 0x2b2118, 0, 2.2, 0),
    P(new THREE.IcosahedronGeometry(2.5, 0), 0x1b2d16, 0, 5.4, 0, 0, 0, 0, 1, 0.8, 1),
    P(new THREE.IcosahedronGeometry(1.9, 0), 0x213819, 0.9, 6.8, 0.4),
    P(new THREE.IcosahedronGeometry(1.6, 0), 0x18281a, -1.0, 6.1, -0.6)]);
}
function palmGeo() {
  const p = [P(new THREE.CylinderGeometry(0.13, 0.22, 8.6, 5), 0x4a3c2c, 0.25, 4.3, 0, 0, 0, -0.06)];
  const top = new THREE.Vector3(0.52, 8.6, 0);
  for (let i = 0; i < 8; i++) {
    const g = new THREE.ConeGeometry(0.5, 4.4, 3).toNonIndexed(); g.translate(0, 2.2, 0); g.scale(1, 1, 0.22);
    g.rotateZ(-(Math.PI / 2 + 0.25 + (i % 2) * 0.25)); g.rotateY(i * Math.PI / 4 + 0.3); g.translate(top.x, top.y, top.z);
    p.push(P(g, i % 2 ? 0x22381b : 0x2a4220));
  }
  p.push(P(new THREE.IcosahedronGeometry(0.45, 0), 0x3a2e1a, 0.5, 8.2, 0.2));
  return merge(p);
}
function bananaGeo() {
  const p = [P(new THREE.CylinderGeometry(0.14, 0.2, 2.3, 5), 0x3c4628, 0, 1.15, 0)];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.BoxGeometry(0.9, 0.04, 2.6).toNonIndexed(); g.translate(0, 0, 1.3); g.rotateX(-0.5 - (i % 3) * 0.2); g.rotateY(i * 1.05); g.translate(0, 2.2, 0);
    p.push(P(g, i % 2 ? 0x2c4a1e : 0x35541f));
  }
  return merge(p);
}
const bushGeo = () => P(new THREE.IcosahedronGeometry(1.2, 0), 0x1a2a15, 0, 0.6, 0, 0, 0, 0, 1.3, 0.8, 1.3);

function instanced(scene, geo, mat, list, opts = {}) {
  const tiles = new Map(), T = 100;
  for (const it of list) { const k = Math.floor(it[0] / T) + ',' + Math.floor(it[1] / T); (tiles.get(k) || tiles.set(k, []).get(k)).push(it); }
  const out = [];
  for (const arr of tiles.values()) {
    const im = new THREE.InstancedMesh(geo, mat, arr.length);
    arr.forEach((it, i) => {
      const s = opts.scale === false ? 1 : (it[2] ?? 1), r = opts.rotIdx != null ? it[opts.rotIdx] : (it[3] ?? 0);
      _m.compose(_v.set(it[0], 0, it[1]), _q.setFromEuler(_e.set(0, r, 0)), _s.set(s, s, s)); im.setMatrixAt(i, _m);
      if (opts.color) im.setColorAt(i, opts.color(it));
    });
    im.computeBoundingSphere(); scene.add(im); out.push(im);
  }
  return out;
}

// canvas sign
function signTex(text, sub, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 112; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 112); x.fillStyle = fg; x.textAlign = 'center';
  let fs = 58; do { x.font = `bold ${fs}px Arial, sans-serif`; fs -= 2; } while (x.measureText(text).width > 470 && fs > 16); x.fillText(text, 256, sub ? 62 : 74);
  if (sub) { x.font = '24px Arial, sans-serif'; x.fillText(sub, 256, 96); }
  x.strokeStyle = fg; x.lineWidth = 4; x.strokeRect(6, 6, 500, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function signMesh(text, sub, w, h, bg = '#14202c', fg = '#e8f0f4', bright = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, sub, bg, fg), color: new THREE.Color(bright, bright, bright) }));
  return m;
}
function pageTex(seed) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 168; const x = c.getContext('2d');
  x.fillStyle = '#e9e4d6'; x.fillRect(0, 0, 128, 168);
  x.strokeStyle = '#222'; x.lineWidth = 2;
  let r = seed * 9301 + 49297; const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(10, 18 + i * 9); for (let k = 0; k < 8; k++) x.lineTo(14 + k * 13, 18 + i * 9 + rnd() * 4 - 2); x.stroke(); }
  // tall figure
  x.lineWidth = 3; x.beginPath(); const cx = 40 + rnd() * 50;
  x.moveTo(cx, 160); x.lineTo(cx + 4, 90); x.lineTo(cx + 8, 160); x.moveTo(cx + 4, 90); x.lineTo(cx + 4, 78);
  x.moveTo(cx + 4, 92); x.lineTo(cx - 10, 140); x.moveTo(cx + 4, 92); x.lineTo(cx + 18, 140); x.stroke();
  x.beginPath(); x.ellipse(cx + 4, 72, 5, 8, 0, 0, 7); x.stroke();
  for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(rnd() * 128, 100 + rnd() * 60); x.lineTo(rnd() * 128, 100 + rnd() * 60); x.stroke(); }
  x.fillStyle = 'rgba(80,40,20,0.25)'; x.beginPath(); x.arc(rnd() * 128, rnd() * 168, 18, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- world ----------
export function buildWorld(scene, onProgress) {
  const W = { colliders: [], grid: new Map(), pageSpots: [], flicker: [], lights: [] };
  const addCol = (x, z, r, big = false) => {
    const c = { x, z, r, big }; W.colliders.push(c);
    const x0 = Math.floor((x - r) / 8), x1 = Math.floor((x + r) / 8), z0 = Math.floor((z - r) / 8), z1 = Math.floor((z + r) / 8);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 1000 + j; (W.grid.get(k) || W.grid.set(k, []).get(k)).push(c); }
  };

  // ground
  const tex = new THREE.TextureLoader().load('assets/ground.jpg');
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const S = MAP.texHalf * 2;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // outer dark ground so the edge never shows
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: 0x0b0f09 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05; scene.add(outer);

  // water
  for (const poly of MAP.water) {
    const sh = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1])));
    const wm = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshPhongMaterial({ color: 0x07101a, specular: 0x334455, shininess: 90 }));
    wm.rotation.x = -Math.PI / 2; wm.position.y = 0.05; scene.add(wm);
  }

  // rasters: road distance + water (2 m cells, covering bounds + 20 m)
  const C = 2, RX = Math.ceil((HX + 20) * 2 / C), RZ = Math.ceil((HZ + 20) * 2 / C);
  const road = new Uint8Array(RX * RZ), wat = new Uint8Array(RX * RZ);
  const ox = -(HX + 20), oz = -(HZ + 20);
  for (const r of MAP.roads) {
    const p = r.p, half = r.w / 2 + 0.8;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-9;
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - half - ox) / C)), i1 = Math.min(RX - 1, Math.floor((Math.max(ax, bx) + half - ox) / C));
      const j0 = Math.max(0, Math.floor((Math.min(az, bz) - half - oz) / C)), j1 = Math.min(RZ - 1, Math.floor((Math.max(az, bz) + half - oz) / C));
      for (let ii = i0; ii <= i1; ii++) for (let jj = j0; jj <= j1; jj++) {
        const x = ox + (ii + 0.5) * C, z = oz + (jj + 0.5) * C;
        let t = ((x - ax) * dx + (z - az) * dz) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (Math.hypot(x - ax - t * dx, z - az - t * dz) < half) road[jj * RX + ii] = 1;
      }
    }
  }
  for (const poly of MAP.water) {
    for (let jj = 0; jj < RZ; jj++) {
      const z = oz + (jj + 0.5) * C, xs = [];
      for (let i = 0, n = poly.length; i < n; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % n]; if ((z1 > z) !== (z2 > z)) xs.push(x1 + (z - z1) / (z2 - z1) * (x2 - x1)); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const i0 = Math.max(0, Math.ceil((xs[k] - ox) / C - 0.5)), i1 = Math.min(RX - 1, Math.floor((xs[k + 1] - ox) / C - 0.5)); for (let ii = i0; ii <= i1; ii++) wat[jj * RX + ii] = 1; }
    }
  }
  const idx = (x, z) => { const i = Math.floor((x - ox) / C), j = Math.floor((z - oz) / C); return (i < 0 || j < 0 || i >= RX || j >= RZ) ? -1 : j * RX + i; };
  W.onRoad = (x, z) => { const k = idx(x, z); return k >= 0 && road[k] === 1; };
  W.inWater = (x, z) => { const k = idx(x, z); return k >= 0 && wat[k] === 1; };
  W.walkable = (x, z) => Math.abs(x) < HX - 1.5 && Math.abs(z) < HZ - 1.5 && (!W.inWater(x, z) || W.onRoad(x, z));

  // vegetation + houses (instanced, tiled)
  const tint = [new THREE.Color(1, 1, 1), new THREE.Color(0.78, 0.86, 1), new THREE.Color(0.85, 1, 0.82), new THREE.Color(1, 0.88, 0.75)];
  instanced(scene, houseGeo(), MAT, MAP.houses, { scale: false, rotIdx: 2, color: h => tint[h[3]] });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffa95a });
  const winGeo = new THREE.PlaneGeometry(1.0, 0.8); winGeo.translate(-2.2, 3.3, 2.87);
  instanced(scene, winGeo, winMat, MAP.houses.filter(h => h[4]), { scale: false, rotIdx: 2 });
  instanced(scene, treeGeo(), MAT, MAP.trees);
  instanced(scene, palmGeo(), MAT, MAP.palms);
  instanced(scene, bananaGeo(), MAT, MAP.bananas);
  instanced(scene, bushGeo(), MAT, MAP.bush);
  for (const h of MAP.houses) addCol(h[0], h[1], 4.1, true);
  const inside = t => Math.abs(t[0]) < HX && Math.abs(t[1]) < HZ;
  for (const t of MAP.trees) if (inside(t)) addCol(t[0], t[1], 0.38 * t[2]);
  for (const t of MAP.palms) if (inside(t)) addCol(t[0] + 0.25 * t[2], t[1], 0.28);
  for (const t of MAP.bananas) if (inside(t)) addCol(t[0], t[1], 0.3);

  // bridge (from OSM bridge way)
  for (const r of MAP.roads.filter(r => r.b)) {
    for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], L = Math.hypot(bx - ax, bz - az) + 6, ry = Math.atan2(bx - ax, bz - az);
      const parts = [box(r.w + 1.4, 0.5, L, 0x55554f, 0, 0.0, 0)];
      for (const sx of [-1, 1]) {
        parts.push(box(0.25, 0.18, L, 0x77766e, sx * (r.w / 2 + 0.5), 1.0, 0));
        parts.push(box(0.25, 0.18, L, 0x77766e, sx * (r.w / 2 + 0.5), 0.55, 0));
        for (let k = -L / 2; k <= L / 2; k += 3) parts.push(box(0.3, 1.1, 0.3, 0x6c6b64, sx * (r.w / 2 + 0.5), 0.6, k));
      }
      for (let k = -L / 2 + 12; k < L / 2 - 6; k += 18) parts.push(box(r.w * 0.7, 3, 1.2, 0x3a3a36, 0, -1.6, k));
      const m = new THREE.Mesh(merge(parts), MAT); m.position.set((ax + bx) / 2, 0.15, (az + bz) / 2); m.rotation.y = ry; scene.add(m);
      const lw = (lx, lz) => [m.position.x + lx * Math.cos(ry) + lz * Math.sin(ry), m.position.z - lx * Math.sin(ry) + lz * Math.cos(ry)];
      const xr = r.w / 2 + 0.33;
      const a = lw(xr, -L / 2 + 8), b2 = lw(-xr, 6);
      W.pageSpots.push({ lm: 'bridge', spots: [{ x: a[0], y: 1.05, z: a[1], ry: ry - Math.PI / 2 }, { x: b2[0], y: 1.05, z: b2[1], ry: ry + Math.PI / 2 }] });
    }
  }

  // landmarks
  const LM = MAP.landmarks;
  const place = (key, parts, cols, spots, extra) => {
    const [x, z, ry] = LM[key]; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    if (parts.length) g.add(new THREE.Mesh(merge(parts), MAT));
    if (extra) extra(g);
    scene.add(g);
    const lw = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    for (const [lx, lz, r] of cols) { const w = lw(lx, lz); addCol(w[0], w[1], r, r > 2); }
    W.pageSpots.push({ lm: key, spots: spots.map(([lx, y, lz, r]) => { const w = lw(lx, lz); return { x: w[0], y, z: w[1], ry: ry + r }; }) });
    return g;
  };
  const light = (g, color, intensity, dist, x, y, z) => { const l = new THREE.PointLight(color, intensity, dist, 1.6); l.position.set(x, y, z); g.add(l); W.lights.push(l); return l; };

  // Bee Tech + Piasau Auto cafe
  place('beetech', [
    box(10, 4, 7, 0x8d8a80, 0, 2, 0), box(10.8, 0.3, 7.8, 0x4d5256, 0, 4.15, 0),
    box(10, 0.12, 2.4, 0x2f4a66, 0, 3.25, 4.6, 0.12), box(4.2, 3, 0.08, 0x6e7276, -2.3, 1.5, 3.53),
    ...[0.5, 1, 1.5, 2, 2.5].map(y => box(4.2, 0.05, 0.1, 0x55595d, -2.3, y, 3.58)),
    box(3, 2.5, 0.06, 0x0b151c, 2.6, 1.3, 3.53), box(0.15, 3.2, 0.15, 0x333333, -4.9, 1.6, 5.7), box(0.15, 3.2, 0.15, 0x333333, 4.9, 1.6, 5.7),
    box(12, 3.6, 8, 0x6e5a48, 11.4, 1.8, -0.3), box(12.8, 0.3, 8.8, 0x5a5f63, 11.4, 3.75, -0.3), box(10, 2.6, 0.1, 0x120c08, 11.4, 1.4, 3.72),
    ...[[8, 6], [12, 6.5], [15, 5.8]].flatMap(([x, z]) => [P(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 8), 0x9a2a22, x, 0.75, z), P(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 4), 0x777777, x, 0.37, z)]),
  ], [[-3, 0, 4.2], [3, 0, 4.2], [8.5, 0, 4.4], [14.2, 0, 4.4]], [[-2.3, 1.6, 3.66, 0], [-5.04, 1.6, 0.5, -Math.PI / 2]], g => {
    const s = signMesh('BEE TECH', 'Servis Komputer & Printer', 6, 1.3, '#0d2a4a', '#ffd34a', 1.3); s.position.set(0, 3.55, 5.85); s.rotation.x = -0.12; g.add(s); W.flicker.push({ m: s, base: 1.3, kind: 'sign' });
    const s2 = signMesh('PIASAU AUTO CAFE', null, 7, 1.0, '#3a0f0a', '#f4e2c8', 0.8); s2.position.set(11.4, 3.2, 3.8); g.add(s2);
    light(g, 0xff9a40, 18, 24, 3, 3.4, 7);
  });

  // Gereja SIB Piasau
  place('church', [
    box(12, 6, 22, 0xc8c4b8, 0, 3, -2), P(prism(14, 4.2, 23.4), 0x5a3a32, 0, 6, -2),
    box(4.4, 11, 4.4, 0xd0ccc0, 0, 5.5, 10.6), P(new THREE.ConeGeometry(3.4, 3.4, 4), 0x5a3a32, 0, 12.7, 10.6, 0, Math.PI / 4, 0),
    box(2.2, 3.2, 0.1, 0x2a1a10, 0, 1.6, 12.85), box(6, 0.25, 3, 0x9a968c, 0, 0.12, 14.2),
    ...[-7, -2, 3].flatMap(z => [box(0.06, 2.2, 1.4, 0x0d1218, 6.03, 3.4, z), box(0.06, 2.2, 1.4, 0x0d1218, -6.03, 3.4, z)]),
  ], [[0, -10, 6.5], [0, -4, 6.5], [0, 2, 6.5], [0, 7, 6.5], [0, 10.6, 3.1]], [[1.7, 1.5, 12.83, 0], [-6.1, 1.6, 0, -Math.PI / 2]], g => {
    const cm = new THREE.MeshBasicMaterial({ color: 0xcfe2ff });
    const cross = new THREE.Mesh(merge([box(0.28, 2.6, 0.28, 0xffffff, 0, 0, 0), box(1.5, 0.28, 0.28, 0xffffff, 0, 0.45, 0)]), cm);
    cross.position.set(0, 15.8, 10.6); g.add(cross);
    const s = signMesh('GEREJA SIB PIASAU', null, 3.8, 0.8, '#f0ece0', '#1a2a5a', 0.6); s.position.set(0, 7.4, 12.83); g.add(s);
    const l = light(g, 0x9fc7ff, 10, 18, 0, 4, 15); W.flicker.push({ l, base: 10, kind: 'tube' });
  });

  // bus stop
  place('busstop', [
    box(4.2, 2.3, 0.12, 0x3a6a8a, 0, 1.25, -0.9), box(4.8, 0.12, 2.6, 0x2c5470, 0, 2.5, -0.1),
    ...[[-2.1, -0.9], [2.1, -0.9], [-2.1, 1.0], [2.1, 1.0]].map(([x, z]) => box(0.12, 2.5, 0.12, 0x777b7e, x, 1.25, z)),
    box(3.6, 0.08, 0.5, 0x8a8a84, 0, 0.5, -0.55), box(0.08, 2.8, 0.08, 0x888888, 2.8, 1.4, 1.3),
  ], [[-1.4, -0.6, 0.9], [1.4, -0.6, 0.9]], [[0.9, 1.45, -0.83, 0], [-2.1, 1.3, 1.07, 0]], g => {
    const t = new THREE.Mesh(B(1.6, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: 0xe8f4ff })); t.position.set(0, 2.4, 0); g.add(t); W.flicker.push({ m: t, base: 1, kind: 'tube' });
    const s = signMesh('BAS', 'Hentian', 0.9, 0.5, '#0a3a7a', '#ffffff', 0.7); s.position.set(2.8, 2.7, 1.35); g.add(s);
  });

  // pondok in the padi
  place('pondok', [
    ...[[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].map(([x, z]) => box(0.16, 3.0, 0.16, 0x3d2e1e, x, 1.5, z)),
    box(3, 0.14, 3, 0x5a4630, 0, 1.0, 0), box(3, 0.5, 0.06, 0x5a4630, 0, 1.35, -1.5),
    P(new THREE.ConeGeometry(2.9, 2.0, 4), 0x5f4d33, 0, 3.6, 0, 0, Math.PI / 4), box(0.6, 0.08, 1.6, 0x3d2e1e, 0, 0.5, 2.0, -0.7),
  ], [[0, 0, 2.1]], [[1.3, 1.25, 1.39, 0], [0.5, 1.3, -1.54, Math.PI]]);

  // water tank
  place('tank', [
    ...[[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].map(([x, z]) => box(0.3, 9, 0.3, 0x6a6e70, x, 4.5, z)),
    box(3.6, 0.2, 0.15, 0x5a5e60, 0, 3, 1.6), box(3.6, 0.2, 0.15, 0x5a5e60, 0, 6, -1.6), box(0.15, 0.2, 3.6, 0x5a5e60, 1.6, 4.5, 0),
    box(4.2, 0.3, 4.2, 0x5a5e60, 0, 9.1, 0), P(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 10), 0x8a9096, 0, 10.85, 0),
    P(new THREE.ConeGeometry(2.5, 0.7, 10), 0x7a8086, 0, 12.8, 0), box(0.5, 9, 0.08, 0x444444, 0, 4.5, 1.9),
  ], [[-1.6, -1.6, 0.4], [1.6, -1.6, 0.4], [-1.6, 1.6, 0.4], [1.6, 1.6, 0.4]], [[1.6, 1.4, 1.76, 0], [-1.6, 1.4, 1.76, 0]]);

  // big fig tree
  const bt = [P(new THREE.CylinderGeometry(1.1, 1.9, 10, 7), 0x3a3026, 0, 5, 0)];
  for (let i = 0; i < 6; i++) { const a = i * 1.05; bt.push(box(0.4, 1.6, 2.6, 0x34291f, Math.cos(a) * 1.8, 0.7, Math.sin(a) * 1.8, 0, -a + Math.PI / 2)); }
  for (const [x, y, z, r] of [[0, 12, 0, 7], [4, 11, 2, 5], [-4, 11.5, -2, 5.5], [1, 14, -3, 4.5], [-2, 13, 3.5, 4.5]]) bt.push(P(new THREE.IcosahedronGeometry(r, 1), 0x15221a, x, y, z, 0, 0, 0, 1, 0.65, 1));
  for (let i = 0; i < 10; i++) { const a = i * 0.63, rr = 3 + (i % 3) * 1.4; bt.push(P(new THREE.CylinderGeometry(0.05, 0.08, 7, 3), 0x2a2218, Math.cos(a) * rr, 5.5, Math.sin(a) * rr)); }
  place('bigtree', bt, [[0, 0, 2.3]], [[0, 1.6, 1.86, 0], [1.86, 1.6, 0, Math.PI / 2]]);

  // balai raya
  const bp = [box(14, 0.4, 9, 0x77766e, 0, 0.2, 0), box(14, 1.2, 0.2, 0x8a8478, 0, 1.0, -4.4), P(new THREE.ConeGeometry(10, 3, 4), 0x6f7478, 0, 5.4, 0, 0, Math.PI / 4, 0, 1, 1, 0.68)];
  for (const x of [-6.5, -2.2, 2.2, 6.5]) for (const z of [-4, 4]) bp.push(box(0.35, 3.6, 0.35, 0xa09a8c, x, 2.2, z));
  for (const z of [-1.5, 1]) bp.push(box(5, 0.1, 0.5, 0x4a3a2a, 0, 0.85, z));
  place('balai', bp, [[-6.5, 4, 0.4], [-2.2, 4, 0.4], [2.2, 4, 0.4], [6.5, 4, 0.4], [-5, -4.3, 2.2], [0, -4.3, 2.2], [5, -4.3, 2.2]], [[2.2, 1.6, 4.19, 0], [-6.5, 1.6, 4.19, 0]], g => {
    const s = signMesh('BALAI RAYA', null, 4, 0.8, '#203018', '#f0f0d0', 0.55); s.position.set(0, 4.1, 4.3); g.add(s);
  });

  // pages: one per landmark, at one of its spots (random)
  const pgeo = new THREE.PlaneGeometry(0.32, 0.42);
  W.pages = W.pageSpots.map((ps, i) => {
    const sp = ps.spots[Math.floor(Math.random() * ps.spots.length)];
    const m = new THREE.Mesh(pgeo, new THREE.MeshLambertMaterial({ map: pageTex(i + 1), emissive: 0x151412, side: THREE.DoubleSide }));
    m.position.set(sp.x + Math.sin(sp.ry) * 0.04, sp.y, sp.z + Math.cos(sp.ry) * 0.04); m.rotation.set(0, sp.ry, (Math.random() - 0.5) * 0.2);
    scene.add(m);
    return { mesh: m, lm: ps.lm, taken: false, pos: m.position };
  });

  W.collide = (p, rad) => {
    const cx = Math.floor(p.x / 8), cz = Math.floor(p.z / 8);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cz - 1; j <= cz + 1; j++) {
      const arr = W.grid.get(i * 1000 + j); if (!arr) continue;
      for (const c of arr) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + rad; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    }
  };
  W.blocked = (x, z, rad = 0.5) => {
    const arr = W.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)); if (!arr) return false;
    for (const c of arr) if (Math.hypot(x - c.x, z - c.z) < c.r + rad) return true; return false;
  };
  W.losBlocked = (ax, az, bx, bz) => { // houses / big landmarks only
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 2.5);
    for (let k = 1; k < n; k++) {
      const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n, arr = W.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8));
      if (arr) for (const c of arr) if (c.big && Math.hypot(x - c.x, z - c.z) < c.r * 0.85) return true;
    }
    return false;
  };
  return W;
}
