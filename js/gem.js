// Камни: огранка строится из плоскостей, внутри камня трассируется настоящий ход луча
import * as THREE from 'three';

const D2R = Math.PI / 180;

// выпуклый контур пояса камня (рундист), вид сверху
export function outline(kind, a = 1, b = 1, n = 16) {
  const p = [];
  if (kind === 'round' || kind === 'oval') {
    for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 * Math.PI; p.push([a * Math.cos(t), b * Math.sin(t)]); }
  } else if (kind === 'marquise') {            // пересечение двух окружностей
    const R = (a * a + b * b) / (2 * b), m = Math.asin(a / R), h = n / 2;
    for (let i = 0; i < h; i++) { const t = -m + 2 * m * i / h; p.push([-R * Math.sin(t) * -1, -(R * Math.cos(t) - (R - b))]); }
    for (let i = 0; i < h; i++) { const t = m - 2 * m * i / h; p.push([R * Math.sin(t), R * Math.cos(t) - (R - b)]); }
  } else if (kind === 'pear') {                // круглая сторона слева, остриё справа
    for (let i = 0; i <= n; i++) { const t = (70 + 220 * i / n) * D2R; p.push([-(a - b) + b * Math.cos(t), b * Math.sin(t)]); }
    const s = p[p.length - 1], tip = [a, 0];
    for (let i = 1; i < 4; i++) { const u = i / 4, q = Math.sin(u * Math.PI) * .10 * b; p.push([s[0] + (tip[0] - s[0]) * u, s[1] * (1 - u) - q]); }
    p.push(tip);
    for (let i = 3; i > 0; i--) { const u = i / 4, q = Math.sin(u * Math.PI) * .10 * b; p.push([s[0] + (tip[0] - s[0]) * u, -(s[1] * (1 - u) - q)]); }
  } else if (kind === 'step' || kind === 'bag') {   // ступенчатая огранка: прямоугольник со срезанными углами
    const c = Math.min(a, b) * (kind === 'step' ? .3 : .09); p.push([a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c], [-a + c, -b], [a - c, -b]);
  }
  return p;
}

// плоскости огранки: таблица, корона, звёзды, павильон
export function cut(kind, a = 1, b = 1, detail = 16) {
  const out = outline(kind, a, b, detail), N = out.length, m = Math.min(a, b), pl = [];
  if (kind === 'step' || kind === 'bag') {      // изумрудная огранка: ступени короны и павильона вдоль каждой грани
    const fine = detail > 10, T = x => Math.tan(x * D2R), S = x => Math.sin(x * D2R), C = x => Math.cos(x * D2R);
    const cr = fine ? [[52, .02, .14], [31, .14, .3]] : [[42, .02, .3]], pv = fine ? [[62, .03, .25], [48, .25, .55], [35, .55, 1]] : [[58, .03, .3], [40, .3, 1]];
    pl.push([0, 0, 1, .30 * m]);
    for (let i = 0; i < N; i++) {
      const p = out[i], q = out[(i + 1) % N], ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey), nx = ey / L, ny = -ex / L, h = nx * p[0] + ny * p[1];
      let d = h; for (const [a2, z0, z1] of cr) { pl.push([S(a2) * nx, S(a2) * ny, C(a2), S(a2) * d + C(a2) * z0 * m]); d -= (z1 - z0) * m / T(a2); }
      d = h; for (const [a2, z0, z1] of pv) { pl.push([S(a2) * nx, S(a2) * ny, -C(a2), S(a2) * d + C(a2) * z0 * m]); d -= (z1 - z0) * m / T(a2); }
    }
    return pl;
  }
  pl.push([0, 0, 1, .36 * m]);
  for (let i = 0; i < N; i++) {
    const p = out[i], q = out[(i + 1) % N], ex = q[0] - p[0], ey = q[1] - p[1], L = Math.hypot(ex, ey);
    if (L < 1e-6) continue;
    const nx = ey / L, ny = -ex / L, h = nx * p[0] + ny * p[1];
    const cr = (i % 2 ? 33 : 39) * D2R, pv = (i % 2 ? 41 : 43.5) * D2R;
    pl.push([Math.sin(cr) * nx, Math.sin(cr) * ny, Math.cos(cr), Math.sin(cr) * h + .02 * m]);
    // павильон: для вытянутых камней угол по локальной ширине
    const w = Math.max(.55, Math.min(1, m / h));
    const t = Math.atan(Math.tan(pv) * w);
    pl.push([Math.sin(t) * nx, Math.sin(t) * ny, -Math.cos(t), Math.sin(t) * h + .03 * m]);
  }
  return pl;
}

// многогранник из полупространств
export function solid(pl) {
  const pos = [], nor = [];
  const P = pl.map(p => new THREE.Vector4(...p));
  P.forEach((pi, i) => {
    const n = new THREE.Vector3(pi.x, pi.y, pi.z), t = Math.abs(n.z) < .9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(t, n).normalize(), v = new THREE.Vector3().crossVectors(n, u), c = n.clone().multiplyScalar(pi.w);
    let poly = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => c.clone().addScaledVector(u, x * 50).addScaledVector(v, y * 50));
    P.forEach((pj, j) => {
      if (i === j || !poly.length) return;
      const r = [];
      for (let k = 0; k < poly.length; k++) {
        const A = poly[k], B = poly[(k + 1) % poly.length];
        const da = A.x * pj.x + A.y * pj.y + A.z * pj.z - pj.w, db = B.x * pj.x + B.y * pj.y + B.z * pj.z - pj.w;
        if (da <= 1e-7) r.push(A);
        if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) r.push(A.clone().lerp(B, da / (da - db)));
      }
      poly = r;
    });
    for (let k = 1; k + 1 < poly.length; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) { pos.push(q.x, q.y, q.z); nor.push(n.x, n.y, n.z); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const cache = new Map();
export function gem(kind, a, b, detail) {
  const k = [kind, a, b, detail].join();
  if (!cache.has(k)) { const planes = cut(kind, a, b, detail); cache.set(k, { planes, geo: solid(planes) }); }
  return cache.get(k);
}

export function gemMaterial(planes, env, { ior = 1.9, absorb = [0, 0, 0], bounces = 5, gain = 1 } = {}) {
  return new THREE.ShaderMaterial({
    defines: { NP: planes.length, NB: bounces },
    uniforms: {
      pl: { value: planes.map(p => new THREE.Vector4(...p)) }, env: { value: env }, ior: { value: ior },
      absorb: { value: new THREE.Vector3(...absorb) }, gain: { value: gain }, spin: { value: 0 }
    },
    vertexShader: `
      varying vec3 vP, vE, vN; varying mat3 vM;
      void main(){
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = modelMatrix * instanceMatrix;
        #endif
        vP = position; vN = normal;
        vE = (inverse(m) * vec4(cameraPosition, 1.)).xyz;
        vM = mat3(normalize(m[0].xyz), normalize(m[1].xyz), normalize(m[2].xyz));
        gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec4 pl[NP]; uniform samplerCube env; uniform float ior, gain; uniform vec3 absorb;
      varying vec3 vP, vE, vN; varying mat3 vM;
      vec3 sky(vec3 d){ return min(textureCube(env, vM * d).rgb, vec3(14.)); }
      float fres(float c, float n){ float r = (n - 1.) / (n + 1.); r *= r; return r + (1. - r) * pow(clamp(1. - c, 0., 1.), 5.); }
      void main(){
        vec3 V = normalize(vP - vE), N = normalize(vN);
        float c0 = max(dot(-V, N), .02), F = fres(c0, ior);
        vec3 col = F * sky(reflect(V, N));
        vec3 d = refract(V, N, 1. / ior), o = vP - N * .002, T = vec3(1. - F);
        for (int b = 0; b < NB; b++) {
          float t = 1e5; vec3 n = vec3(0., 0., 1.);
          for (int i = 0; i < NP; i++) {
            float c = dot(d, pl[i].xyz);
            if (c > 1e-4) { float s = (pl[i].w - dot(o, pl[i].xyz)) / c; if (s > 0. && s < t) { t = s; n = pl[i].xyz; } }
          }
          if (t > 9e4) break;
          T *= exp(-absorb * t); o += d * t * .9995;
          vec3 g = refract(d, -n, ior);
          if (dot(g, g) > .1) {
            float f = fres(dot(g, n), ior);
            vec3 r = refract(d, -n, ior * .985), bl = refract(d, -n, ior * 1.018);
            if (dot(r, r) < .1) r = g; if (dot(bl, bl) < .1) bl = g;
            col += T * (1. - f) * vec3(sky(r).r, sky(g).g, sky(bl).b);
            T *= f;
          }
          d = reflect(d, n);
          if (max(T.r, max(T.g, T.b)) < .02) break;
        }
        col += T * sky(d) * .5;
        gl_FragColor = vec4(col * gain, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
