// Украшения дома VERDAN: золото, эмаль, камни ступенчатой огранки. Единицы — миллиметры.
import * as THREE from 'three';
import { gem, gemMaterial, outline } from './gem.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, TAU = PI * 2, D = PI / 180;
const v = (x, y, z = 0) => new V3(x, y, z);
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);

/* ---------- геометрия ---------- */

// скруглённый профиль: h — толщина, w — ширина, e — «квадратность»
function prof(h, w, e = 2.6, k = 14) {
  const r = [];
  for (let i = 0; i < k; i++) {
    const t = i / k * TAU, c = Math.cos(t), s = Math.sin(t);
    r.push([Math.sign(c) * Math.abs(c) ** (2 / e) * h, Math.sign(s) * Math.abs(s) ** (2 / e) * w]);
  }
  return r;
}
// поверхность всегда смотрит наружу
function orient(g) {
  if (g.userData.ok) return g; g.userData.ok = 1; const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, a = new V3(), b = new V3(), c = new V3(), f = i => ix ? ix.getX(i) : i; let V = 0;
  for (let t = 0; t < n; t += 3) { a.fromBufferAttribute(p, f(t)); b.fromBufferAttribute(p, f(t + 1)); c.fromBufferAttribute(p, f(t + 2)); V += a.dot(b.cross(c)); }
  if (V < -.05) { if (ix) for (let t = 0; t < n; t += 3) { const q = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, q); } else for (const k in g.attributes) { const A = g.attributes[k], z = A.itemSize; for (let t = 0; t < n; t += 3) for (let i = 0; i < z; i++) { const u = (t + 1) * z + i, w = (t + 2) * z + i, q = A.array[u]; A.array[u] = A.array[w]; A.array[w] = q; } } g.computeVertexNormals(); }
  return g;
}
// протяжка профиля по кадрам {p,n,b}
function sweep(fr, pr, { closed = false, scale = null, disp = null } = {}) {
  const R = fr.length, K = pr.length, pos = [], idx = [];
  fr.forEach((f, i) => {
    const s = scale ? scale(i / (closed ? R : R - 1)) : [1, 1];
    pr.forEach(([a, b], j) => {
      let x = a * s[0], y = b * s[1];
      if (disp) { const d = disp(i, j, x, y), l = Math.hypot(a, b) || 1; x += d * a / l; y += d * b / l; }
      pos.push(f.p.x + f.n.x * x + f.b.x * y, f.p.y + f.n.y * x + f.b.y * y, f.p.z + f.n.z * x + f.b.z * y);
    });
  });
  const T = closed ? R : R - 1;
  for (let i = 0; i < T; i++) for (let j = 0; j < K; j++) {
    const a = i * K + j, b = i * K + (j + 1) % K, c = ((i + 1) % R) * K + j, d = ((i + 1) % R) * K + (j + 1) % K;
    idx.push(a, b, c, b, d, c);
  }
  if (!closed) for (const [i, fl] of [[0, 1], [R - 1, 0]]) {
    const c = pos.length / 3, f = fr[i]; pos.push(f.p.x, f.p.y, f.p.z);
    for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; fl ? idx.push(c, b, a) : idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return orient(g);
}
// кадры по дуге в плоскости XY (ось пальца — Z)
const arc = (R, a0, a1, n, z = 0) => Array.from({ length: n }, (_, i) => {
  const a = a0 + (a1 - a0) * i / (Math.abs(a1 - a0) > TAU - .001 ? n : n - 1), c = Math.cos(a), s = Math.sin(a);
  return { p: v(R * c, R * s, z), n: v(c, s), b: v(0, 0, 1) };
});
// кадры по произвольной кривой в плоскости с нормалью up
function along(pts, up, n, closed = false) {
  const c = new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
  return Array.from({ length: n }, (_, i) => {
    const t = i / (closed ? n : n - 1), p = c.getPointAt(t), T = c.getTangentAt(t);
    return { p, n: new V3().crossVectors(T, up).normalize(), b: up.clone() };
  });
}
// кованое серебро: мягкие вогнутые следы молоточка по нормали поверхности
function hammer(g, cell, depth, seed = 1, mask = null) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, h = (i, j, k, q) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + q * 19.3 + seed) * 43758.5453; return s - Math.floor(s); };
  for (let a = 0; a < p.count; a++) {
    const X = p.getX(a), Y = p.getY(a), Z = p.getZ(a), x = X / cell + 50, y = Y / cell + 50, z = Z / cell + 50, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let s = 0;
    for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (let t = -1; t < 2; t++) { const c = i + u, d = j + w, e = k + t, dx = c + .15 + .7 * h(c, d, e, 0) - x, dy = d + .15 + .7 * h(c, d, e, 1) - y, dz = e + .15 + .7 * h(c, d, e, 2) - z; s += Math.exp(-13 * (dx * dx + dy * dy + dz * dz)); }
    const f = (Math.min(-Math.log(s + 1e-9) / 13, 1) - .3) * depth * (mask ? mask(X, Y, Z) : 1); p.setXYZ(a, X + n.getX(a) * f, Y + n.getY(a) * f, Z + n.getZ(a) * f);
  }
  g.computeVertexNormals(); return g;
}
const dome = (R, z, k = 3.2) => { const g = new THREE.SphereGeometry(R * k, 72, 14, 0, TAU, 0, Math.asin(1 / k)); g.rotateX(PI / 2); g.translate(0, 0, z - R * k * Math.sqrt(1 - 1 / k / k)); return g; };
// «мятое» серебро: ячейки с вогнутыми гранями
function dents(sizeU, sizeV, nU, seed) {
  const h = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed) * 43758.5453; return s - Math.floor(s); };
  return (u, w) => {
    const x = u / sizeU, y = w / sizeV, ix = Math.floor(x), iy = Math.floor(y); let m = 9;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const i = ix + a, j = iy + b, ii = ((i % nU) + nU) % nU;
      const dx = i + .15 + .7 * h(ii, j, 1) - x, dy = j + .15 + .7 * h(ii, j, 2) - y; m = Math.min(m, dx * dx + dy * dy);
    }
    return m;
  };
}
const lathe = (pts, n = 40) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); g.rotateX(PI / 2); return g; };
const bezelGeo = (r, h = r, n = 40) => lathe([[0, -h], [r * .9, -h], [r * 1.05, -h * .9], [r * 1.1, 0], [r * 1.1, r * .12], [r * 1.05, r * .19], [r * .97, r * .16], [r * .92, 0]], n);

// матрица: ось Z смотрит в dir
function at(p, dir = v(0, 0, 1), s = 1, roll = 0, upv = null) {
  const z = dir.clone().normalize(), u = upv || (Math.abs(z.y) > .95 ? v(0, 0, -1) : v(0, 1, 0));
  const x = new V3().crossVectors(u, z).normalize(), y = new V3().crossVectors(z, x);
  const m = new M4().makeBasis(x, y, z); if (roll) m.multiply(new M4().makeRotationZ(roll));
  if (s.isVector3) m.scale(s); else m.scale(v(s, s, s));
  return m.setPosition(p);
}

/* ---------- плоские детали ---------- */
const shp = (pts, holes = []) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); holes.forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))))); return s; };
// пластина по контуру: толщина d, фаска b, низ на высоте z
const slab = (pts, d, { b = .14, holes = [], x = 0, y = 0, z = 0, seg = 2 } = {}) => { const g = new THREE.ExtrudeGeometry(shp(pts, holes), { depth: Math.max(d - 2 * b, .02), bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: seg, curveSegments: 8 }); g.translate(x, y, z + b); return g; };
const oct = (a, b, c) => [[a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]];
const rectP = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const disc = (r, n = 56) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]);
const sect = (r0, r1, a0, a1, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([r1 * Math.cos(a), r1 * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([r0 * Math.cos(a), r0 * Math.sin(a)]); } return p; };
// ступенчатый силуэт: n ярусов, каждый уже на долю k
const zig = (w, h, n, k) => { const L = []; for (let i = 0; i < n; i++) { const x = w * (1 - i * k), y0 = h * i / n, y1 = h * (i + 1) / n; L.push([-x, y0], [-x, y1]); } return [...L, ...L.map(([x, y]) => [-x, y]).reverse()]; };
const perim = (pts, n) => { const L = [0]; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const T = L[pts.length], out = []; for (let k = 0; k < n; k++) { const s = (k + .5) / n * T; let i = 0; while (L[i + 1] < s) i++; const a = pts[i], b = pts[(i + 1) % pts.length], u = (s - L[i]) / (L[i + 1] - L[i]); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } return out; };
// кадры по дуге вокруг оси Y (браслеты)
const arcY = (R, a0, a1, n, y = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (Math.abs(a1 - a0) > TAU - .001 ? n : n - 1), c = Math.cos(a), s = Math.sin(a); return { p: v(R * c, y, R * s), n: v(c, 0, s), b: v(0, 1, 0) }; });
const sm = x => x * x * (3 - 2 * x);

export const ENAMELS = { emerald: ['изумрудная', 0x0d7049], onyx: ['чёрная', 0x0a0a0c], lapis: ['синяя', 0x1c3f9e], coral: ['коралловая', 0xcf3f26], ivory: ['сливочная', 0xf3e8cf] };
export const STONES = { emerald: ['изумруд', 0x0f8a52], sapphire: ['сапфир', 0x1b45b4], ruby: ['рубин', 0xb8142c] };

export class Atelier {
  constructor(env, studio, tex) {
    const std = o => new THREE.MeshStandardMaterial({ envMap: studio, metalness: 1, ...o });
    this.env = env; this.studio = studio;
    this.silver = std({ color: 0xf2c46c, roughness: .11 });          // полированное жёлтое золото (имя осталось от общего набора инструментов)
    this.satin = std({ color: 0xe6b866, roughness: .36 });
    this.dark = std({ color: 0x6b4a1c, roughness: .4 });
    this.black = new THREE.MeshPhysicalMaterial({ envMap: studio, color: 0x050506, metalness: 0, roughness: .3, specularIntensity: .3, clearcoat: .7, clearcoatRoughness: .04, envMapIntensity: .9 });
    this.blackCut = new THREE.MeshStandardMaterial({ envMap: studio, color: 0x16171b, metalness: .9, roughness: .04, envMapIntensity: .75 });
    this.link = new THREE.TorusGeometry(1, .3, 7, 14); this.link.scale(1.38, 1, 1);
    this.bead = new THREE.SphereGeometry(1, 14, 10); this.ball = new THREE.SphereGeometry(1, 32, 22);
    this.mats = new Map(); this.enamels = {};
  }
  /* ---------- помощники ---------- */
  // эмаль у каждого украшения своя: цвет меняется на лету
  en(key, def = 'emerald') { return this.enamels[key] ||= Object.assign(new THREE.MeshPhysicalMaterial({ envMap: this.studio, color: ENAMELS[def][1], metalness: 0, roughness: .42, specularIntensity: .25, clearcoat: .62, clearcoatRoughness: .06, envMapIntensity: .85 }), { userData: { enamel: def } }); }
  setEnamel(key, id) { const m = this.enamels[key]; if (m && ENAMELS[id]) { m.color.setHex(ENAMELS[id][1]); m.envMapIntensity = id === 'ivory' ? 1.25 : .85; m.userData.enamel = id; } }
  mesh(g, m = this.silver) { return new THREE.Mesh(orient(g), m); }
  inst(g, m, list) { orient(g); const r = new THREE.InstancedMesh(g, m, list.length); list.forEach((x, i) => r.setMatrixAt(i, x)); r.instanceMatrix.needsUpdate = true; return r; }
  gemMat(key, planes, o) { if (!this.mats.has(key)) this.mats.set(key, gemMaterial(planes, this.env, o)); return this.mats.get(key); }
  // tint: white | emerald | sapphire | ruby | black
  stones(kind, a, b, tint, list, fine = true) {
    const g = gem(kind, a, b, fine ? 16 : 8);
    if (tint === 'black') return this.inst(g.geo, this.blackCut, list);
    const k = 1 / Math.min(a, b), T = Atelier.tints(k)[tint];
    const r = this.inst(g.geo, this.gemMat([kind, a, b, tint, fine].join(), g.planes, { ...T, bounces: fine ? 6 : 4 }), list); if (tint === 'emerald') r.userData.gem = [kind, a, b, fine]; return r;
  }
  static tints(k) { return {
    white: { ior: 2.15, absorb: [0, 0, 0], gain: 1 }, emerald: { ior: 1.6, absorb: [4.4 * k, .5 * k, 2.1 * k], gain: 1.6 },
    sapphire: { ior: 1.76, absorb: [3.6 * k, 1.9 * k, .22 * k], gain: 1.7 }, ruby: { ior: 1.76, absorb: [.16 * k, 4.2 * k, 2.9 * k], gain: 1.55 } }; }
  setStone(root, tint) { root.traverse(o => { const q = o.userData.gem; if (!q) return; const [kind, a, b, fine] = q; o.material = this.gemMat([kind, a, b, tint, fine].join(), gem(kind, a, b, fine ? 16 : 8).planes, { ...Atelier.tints(1 / Math.min(a, b))[tint], bounces: fine ? 6 : 4 }); }); }
  tube(pts, r, n = 60, closed = false, m = this.silver, k = 10) { return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), n, r, k, closed), m); }
  rod(a, b, r, m = this.silver) { const d = b.clone().sub(a), q = this.mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), m); q.geometry.rotateX(PI / 2); q.applyMatrix4(at(a.clone().add(b).multiplyScalar(.5), d)); return q; }
  ring(p, r, t, dir = v(0, 0, 1)) { const m = this.mesh(new THREE.TorusGeometry(r, t, 8, 22)); m.applyMatrix4(at(p, dir)); return m; }
  chain(curve, s = .8, from = 0, to = 1) {
    const L = curve.getLength(), pitch = s * 1.95, n = Math.max(2, Math.round(L * (to - from) / pitch)), list = [];
    for (let i = 0; i < n; i++) {
      const t = from + (to - from) * (i + .5) / n, p = curve.getPointAt(t), T = curve.getTangentAt(t);
      const u = Math.abs(T.z) > .9 ? v(0, 1, 0) : v(0, 0, 1), y = new V3().crossVectors(u, T).normalize(), z = new V3().crossVectors(T, y);
      list.push(new M4().makeBasis(T, y, z).multiply(new M4().makeRotationX(i % 2 ? .75 : -.82)).scale(v(s, s, s)).setPosition(p));
    }
    return this.inst(this.link, this.silver, list);
  }
  post(g, p, dir, L = 9) {               // штифт и «бабочка»
    const d = dir.clone().normalize(), c = this.mesh(new THREE.CylinderGeometry(.42, .42, L, 10)); c.geometry.rotateX(PI / 2);
    c.applyMatrix4(at(p.clone().addScaledVector(d, L / 2), d)); g.add(c);
    const q = p.clone().addScaledVector(d, L * .5), m = at(q, d);
    const pl = this.mesh(new THREE.CylinderGeometry(1.7, 1.7, .35, 20)); pl.geometry.rotateX(PI / 2); pl.applyMatrix4(m); g.add(pl);
    for (const s of [-1, 1]) { const r = this.mesh(new THREE.TorusGeometry(1.25, .32, 8, 18)); r.geometry.rotateY(PI / 2); r.geometry.translate(0, s * 1.45, 1.1); r.applyMatrix4(m); g.add(r); }
  }
  shapeBezel(kind, a, b, h) {            // оправа по контуру камня
    const o = outline(kind, a * 1.07, b * 1.07, 28).map(q => v(q[0], q[1], -h * .42));
    const fr = o.map((p, i) => { const A = o[(i + o.length - 1) % o.length], B = o[(i + 1) % o.length], T = B.clone().sub(A).normalize(); return { p, n: v(T.y, -T.x), b: v(0, 0, 1) }; });
    return sweep(fr, prof(.34, h * .62, 3.4, 12), { closed: true });
  }
  // пластина: золото по умолчанию
  P(g, pts, d, m, o) { const q = this.mesh(slab(pts, d, o), m || this.silver); g.add(q); return q; }
  // камень в глухой оправе; ось камня смотрит в dir
  set(g, kind, a, b, tint, p, { dir = v(0, 0, 1), roll = 0, up = null, h = Math.min(a, b) * .95, fine = true } = {}) {
    const m = at(p, dir, 1, roll, up);
    g.add(this.inst(kind === 'round' ? bezelGeo(a * 1.02, h) : this.shapeBezel(kind, a, b, h), this.silver, [m]), this.stones(kind, a, b, tint, [m], fine));
  }
  band(R, h, w, { a0 = -PI / 2, a1 = a0 + TAU, top = null, e = 3, n = 150, k = 16 } = {}) {    // шинка; top = [рост толщины, рост ширины, доля дуги] у верхней точки
    const closed = Math.abs(a1 - a0) > TAU - .01;
    return this.mesh(sweep(arc(R, a0, a1, n), prof(h, w, e, k), { closed, scale: top ? t => { const d = Math.abs(t * 2 - 1), b = 1 - sm(Math.min((1 - d) / top[2], 1)); return [1 + top[0] * b, 1 + top[1] * b]; } : null }));
  }
  head(g, y) { const h = new THREE.Group(); h.rotation.x = -PI / 2; h.position.y = y; g.add(h); return h; }     // площадка кольца: её ось Z смотрит вверх
  pair(make, gap) { const g = new THREE.Group(), a = make(-1), b = make(1); a.position.x = -gap; b.position.x = gap; g.add(a, b); g.userData.pair = [a, b]; return g; }
  vee(g, a, b, X = 31, Y = 52, s = .78) {   // цепочка «V» от точек a и b
    for (const [p, k] of [[a, -1], [b, 1]]) g.add(this.chain(new THREE.QuadraticBezierCurve3(v(k * X, Y), v(k * (Math.abs(p.x) + (X - Math.abs(p.x)) * .42), p.y + (Y - p.y) * .36), p), s));
    g.userData.hang = { X, Y };
  }

  /* ---------- кольца ---------- */
  cascade() {                            // печатка: восьмиугольная площадка, ступени эмали и золота, бриллиант
    const g = new THREE.Group(), E = this.en('cascade'), R = 9.7; g.add(this.band(R, 1.05, 1.5, { top: [.5, 2.5, .42] }));
    const h = this.head(g, R + .55);
    this.P(h, oct(7.4, 5.8, 2.1), 2.2, 0, { z: -1.2, b: .22 }); this.P(h, oct(6.5, 4.9, 1.8), .7, E, { z: .75, b: .16 });
    this.P(h, oct(4.3, 2.9, 1.1), .55, 0, { z: 1.2, b: .12 }); this.P(h, oct(3.5, 2.1, .8), .5, E, { z: 1.5, b: .12 });
    this.P(h, oct(2.0, 2.0, .7), .5, 0, { z: 1.75, b: .1 }); this.set(h, 'round', 1.25, 1.25, 'white', v(0, 0, 3.15), { h: 1.1 });
    return g;
  }
  spire() {                              // коктейльное: изумруд и ступени с багетами
    const g = new THREE.Group(), R = 9.5; g.add(this.band(R, .85, 1.2, { top: [1.0, 2.0, .5] }));
    const h = this.head(g, R + 1.0);
    this.P(h, oct(5.5, 4.3, 1.6), 3.4, 0, { z: -3.0, b: .2 }); this.set(h, 'step', 4.6, 3.4, 'emerald', v(0, 0, 3.3), { h: 3.0 });
    for (const s of [-1, 1]) [[5.4, 7.5, 1.5, 2.9], [7.5, 9.2, -.3, 2.3]].forEach(([x0, x1, top, hw]) => {
      const q = this.P(h, rectP(Math.min(s * x0, s * x1), -hw, Math.max(s * x0, s * x1), hw), 4.6, 0, { z: top - 4.6, b: .16 }), x = s * (x0 + x1) / 2;
      this.set(h, 'bag', hw - .75, .72, 'white', v(x, 0, top + .5), { roll: PI / 2, h: .9, fine: false });
    });
    return g;
  }
  metro() {                              // широкое кольцо с шевронами эмали
    const g = new THREE.Group(), E = this.en('metro'), R = 9.9, W = 4.1, list = []; g.add(this.band(R, 1.0, W, { e: 7, k: 24 }));
    for (const s of [-1, 1]) g.add(this.mesh(sweep(arc(R + 1.0, 0, TAU, 150, s * (W - .55)), prof(.32, .5, 3, 10), { closed: true })));
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, d = v(Math.cos(a), Math.sin(a)); list.push(at(d.clone().multiplyScalar(R + .93), d, 1, 0, v(0, 0, 1))); }
    g.add(this.inst(slab([[-1.5, -2.9], [.3, -2.9], [1.9, 0], [.3, 2.9], [-1.5, 2.9], [.1, 0]], .42, { b: .1 }), E, list));
    return g;
  }
  duet() {                               // разомкнутое: изумруд и бриллиант
    const g = new THREE.Group(), R = 9.4, o = 24 * D;
    g.add(this.mesh(sweep(arc(R, PI / 2 + o, PI / 2 + TAU - o, 150), prof(.8, .95, 3, 14), { scale: t => [1, 1 + .55 * Math.abs(t * 2 - 1) ** 4] })));
    const A = PI / 2 + o * .86, B = PI / 2 - o * .8, da = v(Math.cos(A), Math.sin(A)), db = v(Math.cos(B), Math.sin(B));
    this.set(g, 'step', 3.3, 2.6, 'emerald', da.clone().multiplyScalar(R + 2.3).add(v(0, 0, .5)), { dir: da, up: v(0, 0, 1), roll: .35, h: 2.4 });
    this.set(g, 'round', 2.7, 2.7, 'white', db.clone().multiplyScalar(R + 2.2).add(v(0, 0, -.5)), { dir: db, h: 2.5 });
    return g;
  }
  line() {                               // дорожка багетов: бриллианты и изумруды через один
    const g = new THREE.Group(), R = 9.5, n = 13, wl = [], el = []; g.add(this.band(R, .9, 1.6, { e: 5, k: 20 }));
    for (const s of [-1, 1]) g.add(this.mesh(sweep(arc(R + .95, 26 * D, 154 * D, 60, s * 1.52), prof(.3, .28, 3, 8))));
    for (let i = 0; i < n; i++) { const a = (33 + 114 * i / (n - 1)) * D, d = v(Math.cos(a), Math.sin(a)); (i % 2 ? el : wl).push(at(d.clone().multiplyScalar(R + .98), d, 1, PI / 2, v(0, 0, 1))); }
    g.add(this.stones('bag', 1.2, .74, 'white', wl, false), this.stones('bag', 1.2, .74, 'emerald', el, false));
    return g;
  }

  /* ---------- серьги ---------- */
  fan() {                                // веер: пять долей эмали, ряд золотых зёрен
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('fan'), a0 = 200 * D, a1 = 340 * D, n = 5, w = (a1 - a0) / n, bl = [];
      this.P(g, sect(2.2, 14.6, a0 - .05, a1 + .05, 28), 1.3, 0, { z: -.65, b: .18 });
      for (let i = 0; i < n; i++) this.P(g, sect(4.3, 13.5, a0 + i * w + .035, a0 + (i + 1) * w - .035, 8), .6, E, { z: .5, b: .12 });
      this.P(g, sect(2.7, 3.7, a0, a1, 20), .55, 0, { z: .6, b: .1 });
      for (let i = 0; i < 15; i++) { const a = a0 + (a1 - a0) * i / 14; bl.push(at(v(15.2 * Math.cos(a), 15.2 * Math.sin(a), 0), v(0, 0, 1), .62)); }
      g.add(this.inst(this.ball, this.silver, bl)); this.P(g, disc(2.6, 28), 1.6, 0, { z: -.6, b: .25 }); this.set(g, 'round', 1.45, 1.45, 'white', v(0, 0, 2.0), { h: 1.2 });
      this.post(g, v(0, 0, -.6), v(0, 0, -1), 9); return g;
    }, 16.5);
  }
  tower() {                              // небоскрёб: изумруд и четыре сужающихся яруса
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('tower'); let y = -4.1;
      this.P(g, oct(2.9, 2.4, .9), 1.2, 0, { z: -.9, b: .16 }); this.set(g, 'step', 2.3, 1.8, 'emerald', v(0, 0, 1.6), { h: 1.7 }); g.add(this.ring(v(0, -3.2, 0), .9, .22, v(1, 0, 0)));
      for (const [w, h] of [[5.6, 5.5], [4.4, 6], [3.2, 7], [2.0, 8.5]]) { this.P(g, rectP(-w / 2, y - h, w / 2, y), 1.3, 0, { z: -.65, b: .16 }); this.P(g, rectP(-w / 2 + .5, y - h + .5, w / 2 - .5, y - .5), .5, E, { z: .45, b: .1 }); y -= h; }
      this.set(g, 'round', 1.15, 1.15, 'white', v(0, y - 1.25, .5), { h: 1.0 }); this.post(g, v(0, 0, -.9), v(0, 0, -1), 9); return g;
    }, 8.5);
  }
  halo() {                               // пусеты: изумруд в рамке эмали
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('halo');
      this.P(g, oct(6.3, 5.4, 2.0), 1.3, 0, { z: -.65, b: .2 }); this.P(g, oct(5.7, 4.8, 1.75), .6, E, { z: .5, b: .12, holes: [oct(4.0, 3.1, 1.15)] });
      this.set(g, 'step', 3.4, 2.5, 'emerald', v(0, 0, 2.3), { h: 2.2 }); this.post(g, v(0, 0, -.65), v(0, 0, -1), 9); return g;
    }, 9.5);
  }
  orbit() {                              // плоские кольца с дугами эмали
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('orbit'), n = 9, a0 = 118 * D, sp = 304 * D, w = sp / n;
      this.P(g, sect(8.6, 13.4, a0 - .06, a0 + sp + .06, 72), 2.2, 0, { z: -1.1, b: .3 });
      for (let i = 0; i < n; i++) this.P(g, sect(9.5, 12.5, a0 + i * w + .04, a0 + (i + 1) * w - .04, 10), .55, E, { z: .82, b: .12 });
      g.add(this.tube([v(-5.16, 9.71, 0), v(0, 11.2, -.4), v(5.16, 9.71, 0)], .42, 24)); return g;
    }, 15.5);
  }

  /* ---------- колье и подвески ---------- */
  sunrise() {                            // рассвет: девять лучей, через один с эмалью
    const g = new THREE.Group(), E = this.en('sunrise'), n = 9, a0 = 198 * D, a1 = 342 * D, tips = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / (n - 1), long = i % 2 === 0, r1 = long ? 19 : 13.5, c = Math.cos(a), s = Math.sin(a);
      const ray = (r0, r, w0, w1, t) => [[r0, -w0], [r, -w1], [r + t, 0], [r, w1], [r0, w0]].map(([x, y]) => [x * c - y * s, x * s + y * c]);
      this.P(g, ray(3.4, r1, .7, long ? 2.55 : 1.65, long ? 1.6 : 1.0), 1.2, 0, { z: -.6, b: .16 });
      if (long) this.P(g, ray(5.6, r1 - .75, .42, 1.95, 1.1), .5, E, { z: .42, b: .1 }); else tips.push(at(v((r1 + 1.9) * c, (r1 + 1.9) * s, .2)));
    }
    const hub = [[0, 1.2]]; for (let i = 0; i <= 24; i++) { const a = a0 - .2 + (a1 - a0 + .4) * i / 24; hub.push([4.8 * Math.cos(a), 4.8 * Math.sin(a)]); }
    this.P(g, hub, 1.6, 0, { z: -.7, b: .2 }); this.set(g, 'round', 1.9, 1.9, 'white', v(0, -1.7, 2.3), { h: 1.5 });
    g.add(this.inst(bezelGeo(.97, .9), this.silver, tips), this.stones('round', .92, .92, 'white', tips, false));
    this.P(g, rectP(-7, .9, 7, 2.1), 1.2, 0, { z: -.6, b: .16 }); for (const k of [-1, 1]) g.add(this.ring(v(k * 6, 2.9, 0), .8, .2));
    this.vee(g, v(-6, 3.6), v(6, 3.6), 26, 42); return g;
  }
  vitrage() {                            // витраж: вертикальный изумруд в открытой рамке с эмалью
    const g = new THREE.Group(), E = this.en('vitrage'), d = [at(v(0, 9.5, .7)), at(v(0, -9.5, .7))];
    this.P(g, oct(6.2, 8.5, 2.2), 1.3, 0, { z: -.65, b: .2, holes: [oct(3.6, 5.9, 1.3)] }); this.P(g, oct(5.6, 7.9, 1.95), .55, E, { z: .5, b: .12, holes: [oct(4.2, 6.5, 1.55)] });
    this.set(g, 'step', 4.4, 3.1, 'emerald', v(0, 0, .9), { roll: PI / 2, h: 2.6 });
    for (const y of [-1, 1]) this.P(g, rectP(-.9, y * 5.4 - .9, .9, y * 5.4 + .9), 1.0, 0, { z: -.6, b: .12 });
    g.add(this.inst(bezelGeo(1.0, .9), this.silver, d), this.stones('round', .95, .95, 'white', d, false));
    g.add(this.ring(v(0, 11.7, 0), 1.25, .3, v(1, 0, 0))); this.vee(g, v(-.4, 12.9), v(.4, 12.9), 21, 40); return g;
  }
  compass() {                            // медальон: восьмилучевая звезда на эмали
    const g = new THREE.Group(), E = this.en('compass'), st = [];
    this.P(g, disc(11.6, 64), 1.4, 0, { z: -.7, b: .22 }); this.P(g, disc(10.3, 64), .55, E, { z: .55, b: .12 }); this.P(g, disc(11.6, 64), .55, 0, { z: .55, b: .12, holes: [disc(10.5, 64)] });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 2, r = i % 2 ? 2.3 : i % 4 ? 6.4 : 9.7; st.push([r * Math.cos(a), r * Math.sin(a)]); }
    this.P(g, st, .7, 0, { z: .95, b: .14 }); this.P(g, disc(2.4, 28), .6, 0, { z: 1.3, b: .14 }); this.set(g, 'round', 1.55, 1.55, 'white', v(0, 0, 3.0), { h: 1.2 });
    g.add(this.ring(v(0, 13.0, 0), 1.5, .38)); this.vee(g, v(-.9, 14.3), v(.9, 14.3), 22, 42); return g;
  }
  midnight() {                           // сотуар: оникс, полоса эмали, кисть из цепочек
    const g = new THREE.Group(), E = this.en('midnight'), K = this.black;
    this.P(g, oct(3.0, 2.5, .9), 1.2, 0, { y: 14.2, z: -.6, b: .16 }); this.set(g, 'step', 2.4, 1.9, 'emerald', v(0, 14.2, 1.8), { h: 1.8 }); g.add(this.ring(v(0, 10.9, 0), .85, .2, v(1, 0, 0)));
    this.P(g, oct(4.6, 9.6, 2.6), 1.5, 0, { z: -.75, b: .22 }); this.P(g, oct(3.9, 8.9, 2.3), .7, K, { z: .5, b: .14 });
    this.P(g, oct(1.6, 6.6, .9), .5, 0, { z: 1.0, b: .1 }); this.P(g, oct(1.05, 6.05, .6), .45, E, { z: 1.25, b: .1 });
    this.P(g, rectP(-4.6, -10.6, 4.6, -9.4), 1.2, 0, { z: -.6, b: .16 });
    [11, 14.5, 18, 14.5, 11].forEach((l, i) => { const x = (i - 2) * 1.8; g.add(this.chain(new THREE.LineCurve3(v(x, -10.4, 0), v(x, -10.4 - l, 0)), .55)); const b = this.mesh(this.ball, E); b.scale.setScalar(1.1); b.position.set(x, -10.4 - l - 1.0, 0); g.add(b); });
    this.vee(g, v(-.5, 16.6), v(.5, 16.6), 22, 46); return g;
  }

  /* ---------- браслеты ---------- */
  broadway() {                           // манжета с шевронами
    const g = new THREE.Group(), E = this.en('broadway'), R = 28, H = 9, a0 = -55 * D, a1 = 235 * D, list = [];
    g.add(this.mesh(sweep(arcY(R, a0, a1, 170), prof(1.05, H, 9, 28))));
    for (const s of [-1, 1]) g.add(this.mesh(sweep(arcY(R + 1.0, a0, a1, 170, s * (H - .7)), prof(.42, .7, 3, 10))));
    for (let i = 0; i < 13; i++) { const a = (-36 + 252 * i / 12) * D, d = v(Math.cos(a), 0, Math.sin(a)); list.push(at(d.clone().multiplyScalar(R + .85), d, 1, 0, v(0, 1, 0))); }
    g.add(this.inst(slab([[-3.4, -7.6], [-.2, -7.6], [4.2, 0], [-.2, 7.6], [-3.4, 7.6], [1.0, 0]], .62, { b: .12 }), E, list));
    return g;
  }
  prospect() {                           // дорожка: изумруды и бриллианты через один
    const g = new THREE.Group(), R = 27, n = 34, el = [], dl = [];
    for (let i = 0; i < n; i++) { const a = PI / 2 + i / n * TAU, d = v(Math.cos(a), 0, Math.sin(a)); (i % 2 ? dl : el).push(at(d.clone().multiplyScalar(R), d, 1, 0, v(0, 1, 0))); }
    g.add(this.stones('step', 2.0, 1.7, 'emerald', el, false), this.inst(this.shapeBezel('step', 2.0, 1.7, 1.9), this.silver, el), this.stones('round', 1.75, 1.75, 'white', dl, false), this.inst(bezelGeo(1.78, 1.8), this.silver, dl));
    g.add(this.mesh(sweep(arcY(R - 1.55, 0, TAU, 150), prof(.4, 1.5, 4, 10), { closed: true }))); return g;
  }
  steps() {                              // жёсткий браслет: ступени золота, пояс эмали, бриллианты
    const g = new THREE.Group(), E = this.en('steps'), R = 29, n = 10, dl = [];
    g.add(this.mesh(sweep(arcY(R, 0, TAU, 170), prof(1.0, 6.4, 9, 28), { closed: true })));
    for (const s of [-1, 1]) g.add(this.mesh(sweep(arcY(R + 1.15, 0, TAU, 170, s * 5.2), prof(.55, 1.15, 6, 14), { closed: true })), this.mesh(sweep(arcY(R + 1.7, 0, TAU, 170, s * 5.75), prof(.4, .6, 5, 12), { closed: true })));
    for (let i = 0; i < n; i++) { const a = i / n * TAU + PI / 2, w = TAU / n, d = v(Math.cos(a), 0, Math.sin(a)); g.add(this.mesh(sweep(arcY(R + .95, a + .085, a + w - .085, 20), prof(.32, 3.7, 9, 16)), E)); dl.push(at(d.clone().multiplyScalar(R + 1.75), d, 1, 0, v(0, 1, 0))); }
    g.add(this.stones('round', 1.15, 1.15, 'white', dl, false), this.inst(bezelGeo(1.2, 1.3), this.silver, dl)); return g;
  }

  /* ---------- броши и запонки ---------- */
  star() {                               // звезда: двенадцать лучей, квадратный изумруд
    const g = new THREE.Group(), E = this.en('star'), dl = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + PI / 2, long = i % 2 === 0, r1 = long ? 18 : 11, w = long ? 2.1 : 1.5, c = Math.cos(a), s = Math.sin(a), rot = ([x, y]) => [x * c - y * s, x * s + y * c];
      this.P(g, [[2.5, -w * .5], [r1 * .42, -w], [r1, 0], [r1 * .42, w], [2.5, w * .5]].map(rot), 1.2, 0, { z: -.6, b: .16 });
      if (long) this.P(g, [[4.8, -w * .34], [r1 * .44, -w * .62], [r1 - 2.3, 0], [r1 * .44, w * .62], [4.8, w * .34]].map(rot), .5, E, { z: .42, b: .1 }); else dl.push(at(v((r1 + 1.6) * c, (r1 + 1.6) * s, .3)));
    }
    this.P(g, oct(4.6, 4.6, 1.7), 1.6, 0, { z: -.7, b: .2 }); this.set(g, 'step', 3.0, 3.0, 'emerald', v(0, 0, 2.6), { h: 2.4 });
    g.add(this.stones('round', .95, .95, 'white', dl, false), this.inst(bezelGeo(1.0, 1.0), this.silver, dl), this.rod(v(-13, -1.5, -1.5), v(14.5, -1.5, -1.5), .35)); return g;
  }
  arrow() {                              // булавка-стрела
    const g = new THREE.Group(), q = new THREE.Group(), E = this.en('arrow'); q.rotation.z = 38 * D; g.add(q);
    const chev = (x, L, W, t) => [[x + L, 0], [x, -W], [x - t, -W], [x + L - t, 0], [x - t, W], [x, W]];
    q.add(this.rod(v(-29, 0, 0), v(22, 0, 0), .75)); this.P(q, [[31, 0], [19.5, -5.4], [22.2, 0], [19.5, 5.4]], 1.4, 0, { z: -.7, b: .18 }); this.P(q, [[28.6, 0], [20.9, -3.6], [22.9, 0], [20.9, 3.6]], .5, E, { z: .5, b: .1 });
    for (const x of [-17, -22.5, -28]) { this.P(q, chev(x, 5, 4.8, 2.7), 1.3, 0, { z: -.65, b: .16 }); this.P(q, chev(x - .3, 4.75, 4.3, 1.55), .5, E, { z: .45, b: .1 }); }
    this.P(q, disc(2.9, 28), 1.5, 0, { x: 3, z: -.75, b: .22 }); this.set(q, 'round', 1.9, 1.9, 'white', v(3, 0, 2.2), { h: 1.5 }); return g;
  }
  club() {                               // запонки: восьмиугольник эмали и бриллиант
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('club', 'onyx');
      this.P(g, oct(7.4, 7.4, 2.4), 1.8, 0, { z: -.9, b: .24 }); this.P(g, oct(6.5, 6.5, 2.05), .6, E, { z: .78, b: .12 });
      this.P(g, oct(3.3, 3.3, 1.1), .55, 0, { z: 1.15, b: .12 }); this.P(g, oct(2.4, 2.4, .8), .45, E, { z: 1.45, b: .1 }); this.P(g, disc(1.3, 20), .45, 0, { z: 1.7, b: .1 });
      this.set(g, 'round', .95, .95, 'white', v(0, 0, 2.9), { h: .9 }); g.add(this.rod(v(0, 0, -.9), v(0, 0, -9.5), .9)); this.P(g, rectP(-6.2, -1.7, 6.2, 1.7), 2.6, 0, { z: -12, b: .7, seg: 4 }); return g;
    }, 10.5);
  }
  gate() {                               // клипса «Портал»: ступенчатый силуэт с багетами
    const g = new THREE.Group(), E = this.en('gate'), bl = [];
    this.P(g, zig(13, 20, 4, .22), 1.4, 0, { y: -10, z: -.7, b: .2 });
    for (let i = 0; i < 4; i++) { const x = 13 * (1 - i * .22) - .75; this.P(g, rectP(-x, -10 + 5 * i + (i ? .35 : .75), x, -10 + 5 * (i + 1) - (i < 3 ? .35 : .75)), .55, E, { z: .5, b: .1 }); bl.push(at(v(0, -7.5 + 5 * i, 1.75), v(0, 0, 1), 1, PI / 2)); }
    this.P(g, rectP(-1.75, -10.2, 1.75, 10.2), .9, 0, { z: .5, b: .14 });
    g.add(this.stones('bag', 1.85, 1.05, 'white', bl, false), this.inst(this.shapeBezel('bag', 1.85, 1.05, 1.0), this.silver, bl)); this.set(g, 'round', 1.3, 1.3, 'white', v(0, 11.7, .6), { h: 1.1 }); return g;
  }

  /* ---------- высокое ювелирное ---------- */
  manhattan() {                          // колье-воротник: одиннадцать ступенчатых пластин
    const g = new THREE.Group(), E = this.en('manhattan'), wire = [];
    for (let i = -80; i <= 80; i += 8) { const t = i * D; wire.push(v(36 * Math.sin(t), 40 * (1 - Math.cos(t)) + 1.1, -.3)); } g.add(this.tube(wire, .75, 120));
    for (let i = 0; i < 11; i++) {
      const u = i - 5, th = u * 14.6 * D, k = 1 - Math.abs(u) * .07, big = u % 2 === 0, w = 4.3 * k, h = (big ? 21 : 13) * k, q = new THREE.Group(); q.position.set(36 * Math.sin(th), 40 * (1 - Math.cos(th)), 0); q.rotation.z = th; g.add(q);
      this.P(q, [[-w, 1.6], [w, 1.6], [w, -h * .56], [w * .64, -h * .56], [w * .64, -h * .84], [w * .3, -h * .84], [w * .3, -h], [-w * .3, -h], [-w * .3, -h * .84], [-w * .64, -h * .84], [-w * .64, -h * .56], [-w, -h * .56]], 1.3, 0, { z: -.65, b: .16 });
      this.P(q, rectP(-w + .55, -h * .56 + .55, w - .55, 1.05), .5, E, { z: .45, b: .1 });
      if (big) this.set(q, 'step', 3.1 * k, 2.3 * k, 'emerald', v(0, -h * .24, 2.3 * k), { roll: PI / 2, h: 2.2 * k }); else this.set(q, 'round', 1.7 * k, 1.7 * k, 'white', v(0, -h * .24, 1.9 * k), { h: 1.5 * k, fine: false });
    }
    const e = 80 * D; this.vee(g, v(-36 * Math.sin(e), 40 * (1 - Math.cos(e)) + 1.1), v(36 * Math.sin(e), 40 * (1 - Math.cos(e)) + 1.1), 38, 80); return g;
  }
  grand() {                              // большой изумруд в поле оникса, пояс бриллиантов
    const g = new THREE.Group(), R = 9.6, dl = []; g.add(this.band(R, .95, 1.4, { top: [.8, 2.7, .46] }));
    const h = this.head(g, R + .9);
    this.P(h, oct(8.6, 7.4, 2.7), 2.4, 0, { z: -1.7, b: .24 }); this.P(h, oct(7.7, 6.5, 2.4), .7, this.black, { z: .55, b: .14 });
    for (const [x, y] of perim(oct(6.75, 5.55, 2.1), 24)) dl.push(at(v(x, y, 1.6)));
    h.add(this.stones('round', .62, .62, 'white', dl, false), this.inst(bezelGeo(.66, .7), this.silver, dl)); this.set(h, 'step', 4.6, 3.4, 'emerald', v(0, 0, 3.9), { h: 3.3 });
    return g;
  }
  lustre() {                             // серьги-люстры: ступени эмали и капли
    return this.pair(() => {
      const g = new THREE.Group(), E = this.en('lustre'), el = [], dl = [];
      this.P(g, oct(3.4, 2.8, 1.0), 1.2, 0, { z: -.7, b: .16 }); this.set(g, 'step', 2.7, 2.1, 'emerald', v(0, 0, 1.9), { h: 2.0 }); g.add(this.ring(v(0, -3.5, 0), .9, .22, v(1, 0, 0)));
      this.P(g, [[-2.2, -4.4], [2.2, -4.4], [2.2, -6.6], [4.6, -6.6], [4.6, -8.8], [7, -8.8], [7, -11.4], [-7, -11.4], [-7, -8.8], [-4.6, -8.8], [-4.6, -6.6], [-2.2, -6.6]], 1.3, 0, { z: -.65, b: .16 });
      for (const [x, y0, y1] of [[1.7, -6.45, -4.9], [4.1, -8.65, -6.95], [6.5, -10.95, -9.15]]) this.P(g, rectP(-x, y0, x, y1), .5, E, { z: .45, b: .1 });
      [5, 8.5, 12, 8.5, 5].forEach((l, i) => { const x = (i - 2) * 2.9; g.add(this.chain(new THREE.LineCurve3(v(x, -11.2, 0), v(x, -11.2 - l, 0)), .5)); (i % 2 ? dl : el).push(at(v(x, -11.2 - l - 2.5, 0), v(0, 0, 1), 1, PI / 2)); });
      g.add(this.stones('pear', 2.4, 1.5, 'emerald', el, false), this.inst(this.shapeBezel('pear', 2.4, 1.5, 1.4), this.silver, el), this.stones('pear', 2.4, 1.5, 'white', dl, false), this.inst(this.shapeBezel('pear', 2.4, 1.5, 1.4), this.silver, dl));
      this.post(g, v(0, 0, -.7), v(0, 0, -1), 9); return g;
    }, 11.5);
  }
}
