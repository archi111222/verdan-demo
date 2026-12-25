// Архитектура магазина. Один и тот же код строит сцену в браузере и для расчёта света.
import * as THREE from 'three';
const V3 = THREE.Vector3, v = (x, y, z) => new V3(x, y, z), PI = Math.PI;

export const HALLS = [
  { id: 'rings', name: 'Кольца', side: -1, z: -5, items: ['spire', 'cascade', 'metro', 'duet', 'line'], sets: [{ cols: 5, rows: [['cascade', 'e'], ['metro', 'e']] }, { cols: 3, rows: [['spire', 's'], ['duet', 's']] }] },
  { id: 'earrings', name: 'Серьги', side: 1, z: -5, items: ['fan', 'tower', 'halo', 'orbit'], sets: [{ cols: 5, rows: [['fan', 'e'], ['tower', 'e']] }, { cols: 5, rows: [['halo', 'e'], ['orbit', 'e']] }] },
  { id: 'necklaces', name: 'Колье', side: -1, z: -16, items: ['sunrise', 'vitrage', 'compass', 'midnight'], sets: [{ cols: 5, rows: [['sunrise', 'e'], ['vitrage', 'e']] }, { cols: 5, rows: [['compass', 'e'], ['midnight', 'e']] }] },
  { id: 'bracelets', name: 'Браслеты', side: 1, z: -16, items: ['broadway', 'prospect', 'steps'], sets: [{ cols: 5, rows: [['broadway', 'e'], ['steps', 'e']] }, { cols: 3, rows: [['prospect', 's']] }] },
  { id: 'brooches', name: 'Броши и запонки', side: -1, z: -27, items: ['star', 'arrow', 'gate', 'club'], sets: [{ cols: 5, rows: [['star', 'e'], ['gate', 'e']] }, { cols: 5, rows: [['arrow', 'e'], ['club', 'e']] }] },
  { id: 'high', name: 'Высокое ювелирное', side: 1, z: -27, items: ['manhattan', 'grand', 'lustre'], sets: [{ cols: 5, rows: [['manhattan', 'e'], ['lustre', 'e']] }, { cols: 3, rows: [['grand', 's']] }] }
];
export const TALL = ['sunrise', 'vitrage', 'compass', 'midnight', 'manhattan'];
// места в зале: [глубина от арки, поперёк]; первое — центр
const SPOTS = { 8: [[4.4, 0], [2.6, -2.8], [2.6, 2.8], [4.5, -3.4], [4.5, 3.4], [6.4, -2.5], [6.4, 2.5], [7.2, 0]], 7: [[4.4, 0], [2.6, -2.8], [2.6, 2.8], [4.5, -3.4], [4.5, 3.4], [6.4, -2.5], [6.4, 2.5]], 6: [[4.4, 0], [2.6, -2.8], [2.6, 2.8], [5.4, -3.2], [5.4, 3.2], [7.2, 0]], 5: [[4.4, 0], [2.7, -2.8], [2.7, 2.8], [5.9, -2.8], [5.9, 2.8]], 4: [[4.4, 0], [3.3, -2.9], [3.3, 2.9], [6.8, 0]], 3: [[4.4, 0], [3.7, -3.0], [3.7, 3.0]], 0: [] };
export const SUN = (() => { const e = 5.2 * PI / 180, a = 2.1 * PI / 180; return v(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); })();
export const NAVE = { x: 4.5, z0: 4, z1: -34, h: 6.4 }, HALL = { d: 9, w: 9, h: 5, t: .5 };
export const POOLS = [[-1.05, 1.05, -13.6, -7.4], [-1.05, 1.05, -24.6, -18.4]];

const ATLAS = 2048;
export function buildWorld() {
  const charts = [], mats = {}, lights = [], exhibits = [], solids = [], cases = [], kiosks = [], banners = [], lamps = [], pots = [];
  const M = n => mats[n] ||= { pos: [], nor: [], uv: [], st: [], ch: [] };
  const chart = (w, h, k = 1) => (charts.push({ w, h, k }), charts.length - 1);
  const tri = (m, c, P, N, U, S) => { const o = M(m); for (let i = 0; i < 3; i++) { o.pos.push(P[i].x, P[i].y, P[i].z); o.nor.push(N[i].x, N[i].y, N[i].z); o.uv.push(...U[i]); o.st.push(...S[i]); o.ch.push(c); } };

  // плоская панель: начало, оси, контур [x,y], отверстия
  function panel(mat, o, ux, uy, pts, holes = [], { k = 1, uv = null } = {}) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const c = chart(x1 - x0, y1 - y0, k), n = new V3().crossVectors(ux, uy).normalize();
    const A = pts.map(p => new THREE.Vector2(...p)), H = holes.map(h => h.map(p => new THREE.Vector2(...p)));
    if (THREE.ShapeUtils.isClockWise(A)) A.reverse(); H.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    const all = [A, ...H].flat(), W = p => o.clone().addScaledVector(ux, p.x).addScaledVector(uy, p.y);
    for (const f of THREE.ShapeUtils.triangulateShape(A, H)) { const q = f.map(i => all[i]); tri(mat, c, q.map(W), [n, n, n], q.map(p => uv ? uv(p) : [p.x, p.y]), q.map(p => [p.x - x0, p.y - y0])); }
  }
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  const disc = (R, n = 56) => Array.from({ length: n }, (_, i) => [R * Math.cos(i / n * 2 * PI), R * Math.sin(i / n * 2 * PI)]);
  // лента вдоль пути, вытянутая вектором d; nrm(i) — нормаль
  function strip(mat, path, d, nrm, { k = 1 } = {}) {
    const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + path[i].distanceTo(path[i - 1])); const h = d.length(), c = chart(L[L.length - 1], h, k);
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], e = b.clone().add(d), f = a.clone().add(d), na = nrm(i, a), nb = nrm(i + 1, b), g = new V3().crossVectors(b.clone().sub(a), d), ok = g.dot(na) > 0;
      const t = (P, N, S) => ok ? tri(mat, c, P, N, S, S) : tri(mat, c, [P[0], P[2], P[1]], [N[0], N[2], N[1]], [S[0], S[2], S[1]], [S[0], S[2], S[1]]);
      t([a, b, e], [na, nb, nb], [[L[i], 0], [L[i + 1], 0], [L[i + 1], h]]); t([a, e, f], [na, nb, na], [[L[i], 0], [L[i + 1], h], [L[i], h]]);
    }
  }
  const archPts = (c, w, spring, n = 28, y0 = 0) => { const R = w / 2, p = [[c - R, y0]]; for (let i = 0; i <= n; i++) { const a = PI - PI * i / n; p.push([c + R * Math.cos(a), spring + R * Math.sin(a)]); } p.push([c + R, y0]); return p; };
  function box(mat, a, b, { k = 1, skip = '' } = {}) {
    const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, N = q => q.clone().negate();
    if (!skip.includes('t')) panel(mat, v(a.x, b.y, b.z), X, N(Z), rect(0, 0, dx, dz), [], { k }); if (!skip.includes('b')) panel(mat, v(a.x, a.y, a.z), X, Z, rect(0, 0, dx, dz), [], { k });
    if (!skip.includes('s')) panel(mat, v(a.x, a.y, b.z), X, Y, rect(0, 0, dx, dy), [], { k }); if (!skip.includes('n')) panel(mat, v(b.x, a.y, a.z), N(X), Y, rect(0, 0, dx, dy), [], { k });
    if (!skip.includes('e')) panel(mat, v(b.x, a.y, b.z), N(Z), Y, rect(0, 0, dz, dy), [], { k }); if (!skip.includes('w')) panel(mat, v(a.x, a.y, a.z), Z, Y, rect(0, 0, dz, dy), [], { k });
  }
  function cyl(mat, x, z, y0, y1, r, { k = 1.3, r1 = r, cap = true, n = 48 } = {}) {
    const p = [], N = []; for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI; p.push(v(x + r * Math.cos(a), y0, z + r * Math.sin(a))); N.push(v(Math.cos(a), 0, Math.sin(a))); }
    strip(mat, p, v(0, y1 - y0, 0), i => N[i], { k }); if (cap) panel(mat, v(x, y1, z), v(1, 0, 0), v(0, 0, -1), Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * PI), r * Math.sin(i / n * 2 * PI)]), [], { k });
  }

  const X = v(1, 0, 0), Y = v(0, 1, 0), Z = v(0, 0, 1), nX = v(-1, 0, 0), nZ = v(0, 0, -1), { x: NX, z0: Z0, z1: Z1, h: NH } = NAVE;
  // настенная витрина: c — центр на плоскости стены, n — в комнату; латунная рама, тёмная стенка, полки
  function wallCase(c, n, cw, y0, y1, dep, shelves = []) {
    const ux = new V3().crossVectors(Y, n), f = .05, skip = n.x < -.5 ? 'e' : n.x > .5 ? 'w' : n.z < -.5 ? 's' : 'n';
    const bar = (a0, b0, a1, b1, d = dep) => { const p = c.clone().addScaledVector(ux, a0), q = c.clone().addScaledVector(ux, a1).addScaledVector(n, d); box('brass', v(Math.min(p.x, q.x), b0, Math.min(p.z, q.z)), v(Math.max(p.x, q.x), b1, Math.max(p.z, q.z)), { k: .45, skip }); };
    bar(-cw / 2 - f, y0 - f, -cw / 2, y1 + f); bar(cw / 2, y0 - f, cw / 2 + f, y1 + f); bar(-cw / 2, y0 - f, cw / 2, y0); bar(-cw / 2, y1, cw / 2, y1 + f); for (const [y, d] of shelves) bar(-cw / 2, y - .008, cw / 2, y + .008, d);
    panel('glow', c.clone().addScaledVector(n, .025), ux, Y, rect(-cw / 2, y0, cw / 2, y1), [], { k: .3 }); return ux;
  }
  /* --- неф --- */
  // пол: оси X и -Z, нормаль вверх
  panel('floor', v(0, 0, 0), X, nZ, rect(-NX, -Z0, NX, -Z1), POOLS.map(p => rect(p[0], -p[3], p[1], -p[2])), { k: 1.35 });
  POOLS.forEach(([a, b, c, d]) => { const y = -.42, Q = [v(a, y, c), v(b, y, c), v(b, y, d), v(a, y, d), v(a, y, c)]; panel('pool', v(a, y, d), X, nZ, rect(0, 0, b - a, d - c)); for (let i = 0; i < 4; i++) { const n = [Z, nX, nZ, X][i]; strip('pool', [Q[i], Q[i + 1]], v(0, .42, 0), () => n); } });
  // потолок с фонарями
  const bays = []; for (let i = 0; i < 12; i++) bays.push(2.2 - i * 2.95 - 2.95);
  const slots = bays.map(z => rect(-1, z + .55, 1, z + 2.4));
  panel('ceil', v(0, NH, 0), X, Z, rect(-NX, Z1, NX, Z0), slots, { k: .8 });
  slots.forEach(s => { const p = s.map(q => v(q[0], NH, q[1])); p.push(p[0].clone()); const c = v(0, NH, (s[0][1] + s[2][1]) / 2); for (let i = 0; i < 4; i++) { const m = p[i].clone().lerp(p[i + 1], .5), n = c.clone().sub(m); n.set(Math.abs(n.x) > .9 ? Math.sign(n.x) : 0, 0, Math.abs(n.x) > .9 ? 0 : Math.sign(n.z)); strip('ceil', [p[i], p[i + 1]], v(0, .5, 0), () => n, { k: .7 }); } });
  for (let i = 0; i <= 12; i++) { const z = 2.2 - i * 2.95; box('wood', v(-NX, NH - .34, z - .11), v(NX, NH, z + .11), { k: .8, skip: 'tew' }); }
  // продольные стены с арками
  const AW = 4.4, AS = 2.3, arch = z => archPts(z, AW, AS);
  panel('wall', v(-NX, 0, 0), nZ, Y, rect(-Z0, 0, -Z1, NH), HALLS.filter(h => h.side < 0).map(h => arch(-h.z)));
  panel('wall', v(NX, 0, 0), Z, Y, rect(Z1, 0, Z0, NH), HALLS.filter(h => h.side > 0).map(h => arch(h.z)));
  // входная стена с дверью
  panel('wall', v(0, 0, Z0), nX, Y, rect(-NX, 0, NX, NH), [archPts(0, 2.6, 2.2)]);
  strip('wood', archPts(0, 2.6, 2.2).map(p => v(-p[0], p[1], Z0)), v(0, 0, .35), (i, p) => v(-p.x, p.y > 2.2 ? 2.2 - p.y : 0, 0).normalize());
  panel('wood', v(0, 0, Z0 + .3), nX, Y, archPts(0, 2.6, 2.2), [], { uv: p => [p.y, p.x + (p.x > 0 ? .02 : 0)] });
  // «Моя полка»: витрина избранного справа от двери
  const shelf = { c: [2.36, 0, Z0], n: [0, 0, -1], w: 1.56, y0: 1.14, y1: 1.86, dep: .24 };
  { const ux = wallCase(v(...shelf.c), nZ, shelf.w, shelf.y0, shelf.y1, shelf.dep); shelf.ux = [ux.x, 0, ux.z]; lights.push({ p: [shelf.c[0] + .3, 5.9, Z0 - 1.3], t: [shelf.c[0] + .16, 1.5, Z0], cone: 11.5, I: 9 }, { p: [shelf.c[0], 1.5, Z0 - .32], t: [shelf.c[0], .1, Z0 - 2.8], cone: 64, I: 2.2 }); }
  // стена к океану
  const OW = 5.6, OS = 2.6, oa = archPts(0, OW, OS, 40);
  panel('wall', v(0, 0, Z1), X, Y, rect(-NX, 0, NX, NH), [oa]);
  strip('wall', oa.map(p => v(p[0], p[1], Z1)), v(0, 0, -.6), (i, p) => p.y > OS ? v(-p.x, OS - p.y, 0).normalize() : v(-Math.sign(p.x), 0, 0));
  panel('floor', v(0, 0, 0), X, nZ, rect(-OW / 2, -Z1, OW / 2, -Z1 + .6), [], { k: 1.2 });
  panel('wall', v(0, 0, Z1 - .6), nX, Y, rect(-17, -1.2, 17, 7.1), [archPts(0, OW, OS, 40, -1.2)], { k: .5 });
  // терраса и ступени
  panel('floor', v(0, 0, 0), X, nZ, rect(-7.5, -Z1 + .6, 7.5, -Z1 + 5.2), [], { k: .9 });
  for (let i = 0; i < 4; i++) { const z = Z1 - 5.2 - i * .5, y = -i * .26; panel('floor', v(0, y - .26, z), nX, Y, rect(-7.5, 0, 7.5, .26), [], { k: .7 }); panel('floor', v(0, y - .26, 0), X, nZ, rect(-7.5, -z, 7.5, -z + .5), [], { k: .7 }); }
  for (const s of [-1, 1]) { box('wall', v(s * 7.75 - .25, -1.2, Z1 - 7.2), v(s * 7.75 + .25, .55, Z1 - .6), { k: .6, skip: 'b' }); for (const [x, z, r, h, k] of [[s * 3.75, Z1 - 1.45, .42, .7, 1.5], [s * 3.78, 3.0, .42, .72, 1], [s * 3.85, -8.35, .34, .6, .8], [s * 3.85, -12.65, .34, .6, .9], [s * 3.85, -19.35, .34, .6, .9], [s * 3.85, -23.65, .34, .6, .8]]) { cyl('clay', x, z, 0, h, r, { k: 1 }); solids.push([x, z, r]); pots.push([x, z, h, k]); } }
  // афиши акций в нефе и подвесные лампы
  for (const s of [-1, 1]) for (const z of [.55, -10.5, -21.5]) { lights.push({ p: [s * (NX - 1.3), 5.9, z], t: [s * NX, 2.6, z], cone: 24, I: 7 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = .7 - i * 5.9, y = 3.7 + (i % 2) * .35; lamps.push([s * 2.75, y, z]); lights.push({ p: [s * 2.75, y - .1, z], t: [s * 2.75, 0, z], cone: 62, I: 3.2 }); }

  /* --- гостиная у выхода к океану: ковёр, столик, место под диван и кресла (сами модели ставит приложение) --- */
  const LZ = -31.55, lounge = { sofa: { x: -3.72, z: LZ, ry: PI / 2 }, chairs: [{ x: 3.25, z: LZ - 1.0, ry: -PI / 2 - .3 }, { x: 3.25, z: LZ + 1.0, ry: -PI / 2 + .3 }], table: [0, LZ] };
  panel('rug', v(0, .008, LZ), X, nZ, disc(2.35), [], { k: .7, uv: q => [q.x / 4.7 + .5, q.y / 4.7 + .5] });
  cyl('brass', 0, LZ, 0, .33, .13, { k: .5, cap: false }); cyl('marble', 0, LZ, .33, .37, .5, { k: 1.4 }); solids.push([0, LZ, .55]);
  box('proxy', v(-4.3, .13, LZ - 1.08), v(-3.2, .44, LZ + 1.08), { k: .35 }); box('proxy', v(-4.36, .13, LZ - 1.08), v(-4.02, .8, LZ + 1.08), { k: .35 }); for (const d of [-.75, 0, .75]) solids.push([-3.72, LZ + d, .62]);
  for (const c of lounge.chairs) { box('proxy', v(c.x - .34, .12, c.z - .34), v(c.x + .34, .5, c.z + .34), { k: .35 }); solids.push([c.x, c.z, .5]); }
  lights.push({ p: [0, 6.2, LZ], t: [0, 0, LZ], cone: 36, I: 15 }, { p: [-2.4, 6.2, LZ], t: [-3.7, .4, LZ], cone: 24, I: 10 }, { p: [2.2, 6.2, LZ], t: [3.25, .4, LZ], cone: 24, I: 10 });

  /* --- залы --- */
  for (const H of HALLS) {
    const s = H.side, x0 = s * (NX + HALL.t), x1 = s * (NX + HALL.t + HALL.d), z0 = H.z - HALL.w / 2, z1 = H.z + HALL.w / 2, h = HALL.h, ap = arch(0), xm = (x0 + x1) / 2;
    const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
    panel('floor', v(0, 0, 0), X, nZ, rect(lo, -z1, hi, -z0), [], { k: 1.2 });
    panel('floor', v(0, 0, 0), X, nZ, rect(Math.min(s * NX, x0), -H.z - AW / 2, Math.max(s * NX, x0), -H.z + AW / 2), [], { k: 1 });
    const oc = Array.from({ length: 56 }, (_, i) => [xm + 1.55 * Math.cos(i / 56 * 2 * PI), H.z + 1.55 * Math.sin(i / 56 * 2 * PI)]);
    panel('ceil', v(0, h, 0), X, Z, rect(lo, z0, hi, z1), [oc], { k: .8 });
    strip('ceil', [...oc, oc[0]].map(p => v(p[0], h, p[1])), v(0, .7, 0), (i, p) => v(xm - p.x, 0, H.z - p.z).normalize());
    const inn = s < 0 ? nX : X;                      // внутренняя сторона стены нефа
    panel('wall', v(x0, 0, H.z), s < 0 ? Z : nZ, Y, rect(-HALL.w / 2, 0, HALL.w / 2, h), [ap]);
    strip('wall', ap.map(p => v(s * NX, p[1], H.z + p[0])), v(s * HALL.t, 0, 0), (i, p) => p.y > AS ? v(0, AS - p.y, H.z - p.z).normalize() : v(0, 0, Math.sign(H.z - p.z)));
    panel('panelw', v(x1, 0, H.z), s < 0 ? nZ : Z, Y, rect(-HALL.w / 2, 0, HALL.w / 2, h));      // дальняя стена зала: ореховые рейки
    panel('wall', v(xm, 0, z0), X, Y, rect(-HALL.d / 2, 0, HALL.d / 2, h)); panel('wall', v(xm, 0, z1), nX, Y, rect(-HALL.d / 2, 0, HALL.d / 2, h));
    box('wood', v(Math.min(x1, x1 - s * .022), 0, z0), v(Math.max(x1, x1 - s * .022), .11, z1), { k: .4, skip: 'b' }); box('wood', v(lo, 0, z0), v(hi, .11, z0 + .022), { k: .4, skip: 'b' }); box('wood', v(lo, 0, z1 - .022), v(hi, .11, z1), { k: .4, skip: 'b' });   // плинтус
    const face = s < 0 ? nZ : Z;                     // вправо, если смотреть на дальнюю стену изнутри
    const at = (d, l) => [x0 + s * d, H.z + l];
    if (H.items.length || H.cases) {
      for (const l of [-1, 1]) {                    // стеклянные витрины по сторонам от афиши
        const cw = 2.65, y0 = 1.0, y1 = 2.3, dep = .24, c = v(x1, 0, H.z).addScaledVector(face, l * 2.92); wallCase(c, v(-s, 0, 0), cw, y0, y1, dep, [[1.65, dep - .05]]);
        cases.push({ hall: H.id, c: [c.x, 0, c.z], ux: [face.x, 0, face.z], n: [-s, 0, 0], w: cw, y0, y1, dep, side: l, cols: H.cases || 5 });
        lights.push({ p: [x1 - s * 1.6, 4.85, c.z], t: [x1, 1.6, c.z], cone: 25, I: 9 }, { p: [x1 - s * .32, 1.65, c.z], t: [x1 - s * 2.8, .1, c.z], cone: 64, I: 2.4 });
      }
      (H.walls || []).forEach((k, i) => {              // фото на моделях на боковых стенах
        const sd = i < 2 ? -1 : 1, w = 1.35, hh = 2.03, zz = H.z + sd * (HALL.w / 2 - .05), o = v(x0 + s * (i % 2 ? 6.7 : 3.3), 1.02, zz), ux = sd < 0 ? X : nX, f = .03, o2 = o.clone().addScaledVector(Z, -sd * .012);
        panel('poster_' + k, o, ux, Y, rect(-w / 2, 0, w / 2, hh), [], { k: .8, uv: p => [p.x / w + .5, p.y / hh] });
        for (const [p, q] of [[[-w / 2 - f, -f], [w / 2 + f, 0]], [[-w / 2 - f, hh], [w / 2 + f, hh + f]], [[-w / 2 - f, 0], [-w / 2, hh]], [[w / 2, 0], [w / 2 + f, hh]]]) panel('brass', o2, ux, Y, rect(p[0], p[1], q[0], q[1]), [], { k: .4 });
        lights.push({ p: [o.x, 4.85, zz - sd * 1.7], t: [o.x, 2.05, zz], cone: 22, I: 9 });
      });
      const [kx, kz] = at(1.05, -3.45), [tx, tz] = at(3.8, -.4); kiosks.push({ hall: H.id, x: kx, z: kz, ry: Math.atan2(tx - kx, tz - kz) }); solids.push([kx, kz, .34]);
    }
    SPOTS[H.items.length].forEach(([d, l], i) => {
      const [x, z] = at(d, l), tall = TALL.includes(H.items[i]), hero = i === 0, r = hero ? .52 : .37, y = tall ? (hero ? .78 : .82) : (hero ? 1.0 : 1.06);
      if (hero) { panel('rug', v(x, .008, z), X, nZ, disc(1.95), [], { k: .7, uv: q => [q.x / 3.9 + .5, q.y / 3.9 + .5] }); cyl('marble', x, z, 0, .12, .95, { k: 1.2 }); }
      cyl('stone', x, z, hero ? .12 : 0, y - .045, r, { k: 1.5, cap: false }); cyl('brass', x, z, y - .045, y - .035, r + .008, { k: .4, cap: false }); cyl('marble', x, z, y - .035, y, r + .02, { k: 1.5 }); solids.push([x, z, hero ? .95 : .4]);
      const cx = x + (xm - x) * .42, cz = z + (H.z - z) * .42; lights.push({ p: hero ? [x + s * -1.5, 4.85, z + .9] : [cx, 4.85, cz], t: [x, y, z], cone: hero ? 17 : 13.5, I: hero ? 24 : 21 });
      exhibits.push({ key: H.items[i], hall: H.id, x, y, z, r, hero, tall, face: hero ? Math.atan2(-s, 0) : Math.atan2(xm - s * 1.2 - x, H.z - z) });
    });
  }

  /* --- раскладка карты света --- */
  const PAD = 3; let D = 40;
  for (; D > 5; D *= .985) {
    const it = charts.map((c, i) => ({ i, w: Math.max(3, Math.ceil(c.w * D * c.k)) + PAD * 2, h: Math.max(3, Math.ceil(c.h * D * c.k)) + PAD * 2 }));
    it.forEach(c => { c.rot = c.h > c.w; if (c.rot) [c.w, c.h] = [c.h, c.w]; }); it.sort((a, b) => b.h - a.h || b.w - a.w);
    const sh = []; let y = 0, ok = true;
    for (const c of it) { if (c.w > ATLAS) { ok = false; break; } let q = sh.find(s => s.x + c.w <= ATLAS && c.h <= s.h); if (!q) { q = { x: 0, y, h: c.h }; y += c.h; sh.push(q); if (y > ATLAS) { ok = false; break; } } c.x = q.x; c.y = q.y; q.x += c.w; }
    if (ok) { it.forEach(c => Object.assign(charts[c.i], { x: c.x + PAD, y: c.y + PAD, rot: c.rot, d: D * charts[c.i].k, pw: c.w, ph: c.h })); break; }
  }
  for (const n in mats) { const o = mats[n]; o.lm = []; for (let i = 0; i < o.ch.length; i++) { const c = charts[o.ch[i]]; let a = o.st[i * 2] * c.d + .5, b = o.st[i * 2 + 1] * c.d + .5; if (c.rot) [a, b] = [b, a]; o.lm.push((c.x + a) / ATLAS, (c.y + b) / ATLAS); } }
  return { mats, charts, lights, exhibits, solids, cases, kiosks, banners, lamps, pots, lounge, shelf, density: D, atlas: ATLAS };
}
