// Магазин VERDAN: прогулка, осмотр украшений, смена цвета эмали и камня, каталог, корзина, стилист
import * as THREE from 'three';
import { buildWorld, HALLS, NAVE, HALL, POOLS, SUN } from './world.js';
import { Atelier, ENAMELS, STONES } from './jewels.js';
import { studio, textures } from './studio.js';
import { sky, sea, pools, plants, palms, NIGHT } from './nature.js';
import { PRODUCTS } from './products.js';
import { LOGO, MONO } from './marks.js';
import { VAR } from './variants.js';
import { RINGS, LOOPS, FOCUS, START, DEF } from './views.js';
import { buildExtras, itemMaterial } from './extras.js';
import { makePost } from './post.js';
import { buildLounge, realEnv } from './lounge.js';
import { miniMap } from './map.js';
import { buildBanners } from './walls.js';

const TAGS = { best: 'Выбор дома', new: 'Новинка', one: 'В одном экземпляре' };
for (const h of HALLS) h.flat = Object.keys(VAR).filter(k => VAR[k].hall === h.id);
// цвет эмали и камень у каждого украшения: меняются в карточке и сразу видны везде, где оно стоит
const defE = k => DEF[k] || 'emerald', skin = {}; for (const k in PRODUCTS) skin[k] = { e: defE(k), s: 'emerald' };
try { const q = JSON.parse(localStorage.getItem('vd-skin') || '{}'); for (const k in q) if (skin[k]) { if (ENAMELS[q[k].e]) skin[k].e = q[k].e; if (STONES[q[k].s]) skin[k].s = q[k].s; } } catch { }
const cap1 = t => t[0].toUpperCase() + t.slice(1), skinText = (k, q = skin[k]) => { const o = PRODUCTS[k].opt || '', l = []; if (o.includes('s')) l.push(STONES[q.s][0]); if (o.includes('e')) l.push('эмаль ' + ENAMELS[q.e][0]); return cap1(l.join(', ')); };

const $ = s => document.querySelector(s), V3 = THREE.Vector3, v = (x, y, z) => new V3(x, y, z), D = Math.PI / 180;
const Q = new URLSearchParams(location.search), TEST = Q.has('test');
const ENVK = +(Q.get('envk') || .9);
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const rub = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/(^|[\s«(])(а|но|с|со|из|на|и|в|для|по|от|к|у|о|не|без|за) /gi, '$1$2\u00a0');
const thumb = (k, q = skin[k]) => { const o = PRODUCTS[k].opt || '', v = o.includes('e') && q.e !== defE(k) ? VAR[k + '~' + q.e] : o === 's' && q.s !== 'emerald' ? VAR[k + '~' + q.s] : null; return v ? `<span class="sp" style="background-image:url(img/case_${v.hall}.webp);background-position:${v.cell[0] * 25}% ${(v.cell[1] * 33.333).toFixed(2)}%"></span>` : `<img src="img/c_${k}.webp" alt="" loading="lazy">`; };
const markPath = r => r.map(([c]) => 'M' + c.map(p => p.join(' ')).join('L') + 'Z').join('');
document.querySelectorAll('.logo').forEach(e => e.innerHTML = `<svg viewBox="118 42 716 99" role="img" aria-label="Verdan"><path fill="currentColor" fill-rule="evenodd" d="${markPath(LOGO)}"/></svg>`);
document.querySelectorAll('.mono').forEach(e => e.innerHTML = `<svg viewBox="46 48 291 280" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${markPath(MONO)}"/></svg>`);

/* ---------- рендер ---------- */
const canvas = $('#view');
const fail = t => { $('#go').textContent = t; $('#go').disabled = true; };
let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); } catch (e) { fail('Этот браузер не показывает 3D'); throw e; }
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.2; R.autoClear = false;
const post = makePost(R, { levels: touch ? 4 : 5, msaa: touch ? 0 : 4 }); if (Q.has('nopost')) post.on = false;
let OUT = null;      // куда рисуется кадр: буфер постобработки или экран
let dpr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.5); if (TEST) dpr = 1;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .06, 1500);
let W = 1, H = 1;

/* ---------- загрузка ---------- */
const mgr = new THREE.LoadingManager(), TL = new THREE.TextureLoader(mgr); let stage = 0;
const progress = p => { stage = Math.max(stage, p); $('#bar i').style.width = Math.round(stage * 100) + '%'; };
const world = buildWorld();
const files = ['light.jpg', 'light_n.jpg', 'slats.jpg', 'marble.jpg', 'flute.jpg', 'rug.jpg', 'floor.jpg', 'gloss.jpg', 'plaster.jpg', 'wood.jpg', ...HALLS.map(h => 'case_' + h.id + '.webp'), ...['spire', 'tower', 'sunrise', 'steps', 'day', 'eve'].map(k => 'm_' + k + '.webp'), ...['about', 'ears', 'neck', 'brac', 'broo', 'cuff', 'high'].map(k => 's_' + k + '.webp')]; let got = 0;
const load = async (n, srgb = true) => { const t = await TL.loadAsync('img/' + n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; progress(.05 + .5 * ++got / files.length); return t; };
const tick = () => new Promise(r => setTimeout(r, 0));

const RNG = 2.6, uni = { tR: { value: null }, tM: { value: new THREE.Matrix4() }, on: { value: 0 } };
const waves = { value: 0 };
let dust, atelier, st, waters, skyM, seaM, mirrorMesh, extras = null, hoverF = null, spot = null, flash = 0, ftagK = null, started = false;
const TX = {};
const exhibits = [], pieces = {}, hallGroups = {};

async function build() {
  progress(.03);
  const T = TX; await Promise.all(files.map(async f => T[f.split('.')[0]] = await load(f, !/engrave|gloss/.test(f))));
  st = studio(R); const tx = textures(); atelier = new Atelier(st.cube, studio(R).env, tx); atelier.silver.envMapIntensity = .74; atelier.satin.envMapIntensity = .8; progress(.6); await tick();
  { const an = Math.min(8, R.capabilities.getMaxAnisotropy()); for (const k in T) T[k].anisotropy = an; }       // фото и текстуры остаются резкими под углом
  for (const t of [T.light, T.light_n]) { t.flipY = false; t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; }
  const rep = (t, a, b = a) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / a, 1 / b); return t; };
  rep(T.floor, 2.4); rep(T.gloss, 2.4); rep(T.plaster, 3); rep(T.wood, 1.6, .5); rep(T.slats, 1, 2.5); rep(T.marble, 1.2); rep(T.flute, .25115, .25);
  const lit = (o = {}) => new THREE.MeshBasicMaterial({ lightMap: T.light, lightMapIntensity: RNG * Math.PI, ...o });
  const floor = lit({ map: T.floor });
  floor.onBeforeCompile = s => {
    Object.assign(s.uniforms, uni, { tG: { value: T.gloss } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vR;varying vec3 vW;uniform mat4 tM;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vR=tM*vec4(vW,1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vR;varying vec3 vW;uniform sampler2D tR,tG;uniform float on;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        { vec3 V = normalize(cameraPosition - vW); float g = texture2D(tG, vMapUv).r, L = distance(cameraPosition, vW), F = (.035 + .75 * pow(1. - max(V.y, 0.), 4.2)) * g;
          vec3 r;
          if (on > .5) { vec2 u = vR.xy / vR.w; vec2 o = (vec2(texture2D(tG, vMapUv * 3.1).r, texture2D(tG, vMapUv.yx * 2.7).r) - .8) * .012; float b = 1.4 + .8 * V.y; r = vec3(0.); float w = 0.;
            for (int i = 0; i < 7; i++) { float f = float(i) - 3., k = exp(-f * f * .16); r += texture2D(tR, u + o + vec2(f * .0012, f * .0062), b).rgb * k; w += k; } r /= w; r = min(r, vec3(4.)); }
          else { vec3 d = reflect(-V, vec3(0., 1., 0.)); float s = pow(max(-d.z, 0.), 10.) * smoothstep(5.5, 0., abs(vW.x)); r = mix(vec3(.30, .235, .175), vec3(1.5, .82, .46), s); }
          gl_FragColor.rgb = gl_FragColor.rgb * (1. - F * .8) + r * F; }`);
  };
  const water = m => { m.onBeforeCompile = s => { s.uniforms.uT = waves; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform float uT;
      float ca(vec2 p){ vec2 q=p; float t=uT*.55, c=1.; for(int n=0;n<4;n++){ float a=t*(1.-3.2/float(n+1)); q=p+vec2(cos(a-q.x)+sin(a+q.y),sin(a-q.y)+cos(a+q.x)); c+=1./length(vec2(p.x/(sin(q.x+a)/.008),p.y/(cos(q.y+a)/.008))); } c=1.17-pow(c/4.,1.35); return pow(abs(c),8.); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float w=0.; ${POOLS.map(p => `w+=smoothstep(3.6,.4,abs(vW.z-(${((p[2] + p[3]) / 2).toFixed(2)}))-${((p[3] - p[2]) / 2 - 1).toFixed(2)});`).join('')} w=min(w,1.)*step(abs(vW.x),${(NAVE.x + .02).toFixed(2)})*smoothstep(.3,2.4,vW.y);
        if(w>.003){ vec2 u=vec2(vW.z*1.25+vW.y*.35,vW.x*1.1+vW.y*1.2); float k=ca(mod(u*1.5,6.2831853)-250.); gl_FragColor.rgb+=vec3(1.,.80,.55)*min(k,1.2)*w*.115; } }`); }; return m; };
  const mats = {
    floor, wall: water(lit({ map: T.plaster })), ceil: water(lit({ map: T.plaster, color: 0xfffaf2 })), wood: water(lit({ map: T.wood, color: 0xe8d6c4 })), stone: lit({ map: T.flute, color: 0xf3e9dc }), panelw: lit({ map: T.slats }), marble: lit({ map: T.marble }), rug: lit({ map: T.rug }), pool: lit({ color: 0x4f8f8c }), clay: lit({ map: T.plaster, color: 0xd9a27c }), fabric: lit({ color: 0xcdb596 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb6977a, metalness: 1, roughness: .28, envMap: st.env, envMapIntensity: .55 }), bronze: new THREE.MeshStandardMaterial({ color: 0x6b4526, metalness: .7, roughness: .5, envMap: st.env, envMapIntensity: .34 }), mirror: new THREE.MeshBasicMaterial({ color: 0xffffff }), glow: lit({ color: 0x7a5c48 })
  };
  for (const n in world.mats) {
    if (n === 'proxy') continue;      // невидимые объёмы под мебель: нужны только для теней в расчёте света
    const o = world.mats[n], g = new THREE.BufferGeometry(), f = (k, a) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, k === 'uv' || k === 'uv1' ? 2 : 3)); f('position', o.pos); f('normal', o.nor); f('uv', o.uv); f('uv1', o.lm);
    let m = mats[n]; if (n.startsWith('poster_')) { m = lit({ map: T[n.slice(7)] }); m.lightMapIntensity *= 1.35; } const q = new THREE.Mesh(g, m); q.name = n; q.matrixAutoUpdate = false; scene.add(q); if (n === 'mirror') mirrorMesh = q;
  }
  progress(.68); await tick();
  skyM = sky(); skyM.scale.setScalar(900); seaM = sea(); waters = pools(uni); scene.add(skyM, seaM, waters, palms());
  scene.add(plants(world.pots));
  letters(mats.bronze); progress(.74); await tick();
  const blob = blobTex(), stand = new THREE.MeshStandardMaterial({ color: 0xd9a95a, metalness: 1, roughness: .22, envMap: st.env, envMapIntensity: .9 });
  for (const h of HALLS) { const g = hallGroups[h.id] = new THREE.Group(); scene.add(g); }
  for (const e of world.exhibits) {
    const g = new THREE.Group(); g.position.set(e.x, e.y, e.z); hallGroups[e.hall].add(g);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(e.r * 1.7, e.r * 1.7), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, color: 0x2a1a0e, opacity: .55 })); s.rotation.x = -Math.PI / 2; s.position.y = .004; g.add(s);
    const ao = (r, y, w, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - .02, r + w, 64, 1), aoM(o)); const p = m.geometry.attributes.position, c = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) c.setXY(i, Math.hypot(p.getX(i), p.getY(i)) > r + w * .5 ? 1 : 0, .5); m.rotation.x = -Math.PI / 2; m.position.set(e.x, y, e.z); scene.add(m); };
    if (e.hero) { ao(.95, .006, .3, .5); ao(e.r, .126, .3, .62); } else ao(e.r, .006, .34, .6);
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(e.r + .08, e.r + .08, e.tall ? 1.9 : 1.75, 10), new THREE.MeshBasicMaterial()); pick.position.set(e.x, e.tall ? .95 : .875, e.z); pick.updateMatrixWorld();
    const el = document.createElement('button'); el.className = 'tag'; el.innerHTML = `<b>${esc(PRODUCTS[e.key].name)}</b><span>${rub(PRODUCTS[e.key].price)}</span>`; el.onclick = () => approach(e.key); $('#tags').append(el);
    exhibits.push(Object.assign(e, { g, pick, el, stand, hot: 0 })); pick.userData.e = e;
  }
  const first = ['rings', 'earrings'], list = [...exhibits].sort((a, b) => first.includes(b.hall) - first.includes(a.hall)); const now = TEST ? list.length : list.filter(e => first.includes(e.hall)).length;
  for (let i = 0; i < now; i++) { make(list[i]); if (i % 2) { progress(.74 + .24 * i / now); await tick(); } }
  (async () => { for (const e of list.slice(now)) { await new Promise(r => setTimeout(r, 60)); make(e); } })();
  extras = buildExtras({ scene, world, st, hallGroups, T, PRODUCTS, promos: [], guideTex: guideTexture(), onGuide: () => openGuide() }); setupShelf(); setupBanners();
  spotM.rotation.x = -Math.PI / 2; scene.add(spotM);
  dust = motes(); scene.add(dust); setNight(night, true);
  // тяжёлое подгружается после входа: панорама настоящего зала для отражений в металле и мебель гостиной
  progress(1); realEnv(R, 'img/royal.hdr', ENVK).then(env => { const sw = m => { if (m && m.envMap === st.env) { m.envMap = env; m.needsUpdate = true; } };  for (const root of [scene, insp.scene]) root.traverse(o => sw(o.material)); st.real = env; }).catch(() => { });
  buildLounge({ scene, R, lounge: world.lounge }).then(l => { lounge3 = l; }).catch(e => console.warn('мебель не загрузилась', e)); progress(1);
}
function motes() {            // пылинки в солнечном свете
  const n = 260, p = new Float32Array(n * 3), a = new Float32Array(n); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * 7; p[i * 3 + 1] = .2 + r() * 4.6; p[i * 3 + 2] = NAVE.z1 - 1 + r() * 38; a[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 1)); const q = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, h: { value: 800 } }, vertexShader: 'attribute float a;uniform float t,h;varying float o;void main(){vec3 p=position;p+=vec3(sin(t*.11+a*40.),sin(t*.17+a*70.)*.6,cos(t*.09+a*55.))*.45;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(h*(.006+.008*a)/-m.z,14.);o=(.35+.65*sin(t*.5+a*90.))*smoothstep(.4,1.6,-m.z)*smoothstep(24.,9.,-m.z);}', fragmentShader: 'varying float o;void main(){vec2 q=gl_PointCoord-.5;float k=smoothstep(.5,0.,length(q));gl_FragColor=vec4(vec3(1.,.82,.58)*k*k*max(o,0.)*.55,1.);}' })); q.frustumCulled = false; return q;
}
const aoC = {}, aoM = o => aoC[o] ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: o } }, vertexShader: 'varying float k;void main(){k=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;uniform float o;void main(){float a=1.-k;gl_FragColor=vec4(.07,.045,.025,o*a*a*a);}' });
function blobTex() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.45, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }

/* ---------- буквы: логотип и названия залов ---------- */
function letters(brass) {
  const shapes = r => { const holes = r.filter(c => c[1]).map(c => c[0]); return r.filter(c => !c[1]).map(([c]) => { const s = new THREE.Shape(c.map(p => new THREE.Vector2(p[0], -p[1]))), xs = c.map(p => p[0]); const a = Math.min(...xs), b = Math.max(...xs); holes.forEach(h => { if (h[0][0] > a && h[0][0] < b) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))); }); return s; }); };
  const g = new THREE.ExtrudeGeometry(shapes(LOGO), { depth: 9, bevelEnabled: true, bevelSize: 1, bevelThickness: 1, bevelSegments: 1 }); g.translate(-476, 92, 0);
  brass = brass.clone(); brass.emissive = new THREE.Color(1, .78, .5); brass.emissiveIntensity = 0; brass.userData.logo = 1; const a = new THREE.Mesh(g, brass); a.scale.setScalar(3.1 / 708); a.position.set(0, 5.88, NAVE.z1 + .02); scene.add(a);
  const b = new THREE.Mesh(g, brass); b.scale.setScalar(3.5 / 708); b.position.set(0, 4.7, NAVE.z0 - .02); b.rotation.y = Math.PI; scene.add(b);
  for (const h of HALLS) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '500 104px Jost, "Century Gothic", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; try { x.letterSpacing = '16px'; } catch { } const nm = h.name.toUpperCase(); let fs = 104; while (x.measureText(nm).width > 950 && fs > 48) { fs -= 4; x.font = `500 ${fs}px Jost, "Century Gothic", sans-serif`; } x.fillText(nm, 520, 86);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.5, .547), new THREE.MeshBasicMaterial({ color: 0x4a3018, alphaMap: t, transparent: true, depthWrite: false })); m.material.userData.sign = 1; m.position.set(h.side * (NAVE.x - .012), 5.12, h.z); m.rotation.y = -h.side * Math.PI / 2; scene.add(m);
  }
}

/* ---------- украшения на своих местах ---------- */
const VIEW = { arrow: { s: .62 }, star: { s: .62 }, gate: { s: .5 }, club: { s: .46 }, broadway: { s: .56 }, prospect: { s: .54 }, steps: { s: .56 }, manhattan: { s: .82 }, halo: { s: .5 }, lustre: { s: .6 } };
function bounds(g) { g.updateMatrixWorld(true); const b = new THREE.Box3(), t = new THREE.Box3(); g.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) { o.computeBoundingBox(); t.copy(o.boundingBox); } else { o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox); } b.union(t.applyMatrix4(o.matrixWorld)); }); return b; }
function craft(key) {        // модель, выровненная по центру, 1 мм = 1
  const m = atelier[key](), o = VIEW[key] || {}; if (skin[key].s !== 'emerald') atelier.setStone(m, skin[key].s); atelier.setEnamel(key, skin[key].e); const w = new THREE.Group(); if (o.r) m.rotation.set(...o.r); w.add(m); const b = bounds(w), c = b.getCenter(v(0, 0, 0)), z = b.getSize(v(0, 0, 0)); w.userData = { center: c, size: z, hang: m.userData.hang, pair: m.userData.pair, model: m }; return w;
}
function make(e) {
  if (pieces[e.key]) return; const w = craft(e.key), { center: c, size: z, hang } = w.userData, spin = new THREE.Group(), ring = RINGS.includes(e.key);
  const target = VIEW[e.key]?.s || (hang ? .68 : ring ? .43 : e.hall === 'earrings' ? .54 : .54), k = Math.min((e.hero ? 1.16 : 1) * target / (hang ? z.y : Math.max(z.x, z.y, z.z)), hang ? e.r * .9 / (hang.X * 1.12) : 9);
  const holder = new THREE.Group(); holder.scale.setScalar(k); w.position.set(-(hang ? 0 : c.x), -c.y, -(hang ? 0 : c.z)); holder.add(w);
  let y;
  if (hang) {
    const bot = c.y - z.y / 2, base = bot - .075 / k, X = hang.X, pts = [v(-X, base, 0), v(-X, hang.Y, 0)]; for (let i = 1; i < 24; i++) { const a = Math.PI - Math.PI * i / 24; pts.push(v(X * Math.cos(a), hang.Y + X * Math.sin(a) * .9, 0)); } pts.push(v(X, hang.Y, 0), v(X, base, 0));
    const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const A = new THREE.Mesh(new THREE.TubeGeometry(path, 130, .62, 10), e.stand), B = new THREE.Mesh(new THREE.CylinderGeometry(X * 1.12, X * 1.12, 1.6, 48), e.stand); B.scale.z = .42; B.position.y = base + .8; const S = new THREE.Group(); S.add(A, B); S.position.copy(w.position); holder.add(S); e.standG = S; y = (c.y - base) * k;
  } else y = z.y * k / 2 + (ring ? .15 : .2);
  if (ring) holder.rotation.x = .36; spin.add(holder); spin.position.y = y; spin.rotation.y = e.face; e.g.add(spin);
  if (LOOPS.includes(e.key)) holder.rotation.x = .3; Object.assign(e, { spin, holder, piece: w, k, cy: e.y + y, full: ring || LOOPS.includes(e.key), ph: Math.random() * 6 }); pieces[e.key] = e;
}

/* ---------- отражение пола ---------- */
const refl = { rt: null, cam: new THREE.PerspectiveCamera(), use: !touch && !Q.has('noreflect') };
function mirrorPass() {
  if (!refl.use) { uni.on.value = 0; return; } uni.on.value = 1;
  const c = refl.cam, p = cam.position; c.position.set(p.x, -p.y, p.z); const f = v(0, 0, -1).applyQuaternion(cam.quaternion), u = v(0, 1, 0).applyQuaternion(cam.quaternion); c.up.set(u.x, -u.y, u.z).negate().negate(); const t = v(p.x + f.x, -(p.y + f.y), p.z + f.z);
  c.up.set(-u.x, u.y, -u.z); c.lookAt(t); c.far = cam.far; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(cam.projectionMatrix);
  uni.tM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(v(0, 1, 0), v(0, .002, 0)).applyMatrix4(c.matrixWorldInverse), C = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), M = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(C.x) + M[8]) / M[0], (Math.sign(C.y) + M[9]) / M[5], -1, (1 + M[10]) / M[14]); C.multiplyScalar(2 / C.dot(q)); M[2] = C.x; M[6] = C.y; M[10] = C.z + 1; M[14] = C.w;
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  waters.visible = seaM.visible = false; uni.on.value = 0; const keep = uni.tR.value; uni.tR.value = null; skyM.position.copy(c.position); R.setRenderTarget(refl.rt); R.clear(); R.render(scene, c); R.setRenderTarget(OUT); uni.tR.value = keep; uni.on.value = 1; waters.visible = seaM.visible = true;
}

/* ---------- где можно ходить ---------- */
const hx = s => [Math.min(s * (NAVE.x + HALL.t), s * (NAVE.x + HALL.t + HALL.d)), Math.max(s * (NAVE.x + HALL.t), s * (NAVE.x + HALL.t + HALL.d))];
const inR = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
function open(x, z, m = 0) {
  if (inR(x, z, -NAVE.x + m, NAVE.x - m, NAVE.z1 + m, NAVE.z0 - m)) return true;
  if (inR(x, z, -2.6 + m, 2.6 - m, NAVE.z1 - .7 - m, NAVE.z1 + .1 + m)) return true; if (inR(x, z, -7.4 + m, 7.4 - m, NAVE.z1 - 5.1 + m * .3, NAVE.z1 - .6 - m)) return true;
  for (const h of HALLS) { const [a, b] = hx(h.side); if (inR(x, z, a + m, b - m, h.z - HALL.w / 2 + m, h.z + HALL.w / 2 - m)) return true; const e = Math.abs(x); if (e > NAVE.x - .1 - m && e < NAVE.x + HALL.t + .1 + m && Math.sign(x) === h.side && Math.abs(z - h.z) < 2.15 - m) return true; }
  return false;
}
function free(x, z, m = .36) { if (!open(x, z, m)) return false; for (const p of POOLS) if (inR(x, z, p[0] - .2, p[1] + .2, p[2] - .2, p[3] + .2)) return false; for (const [a, b, r] of world.solids) if ((x - a) ** 2 + (z - b) ** 2 < (r + m * .8) ** 2) return false; return true; }
const los = (a, b, f) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / .12); for (let i = 1; i < n; i++) if (!f(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n))) return false; return true; };
const G = .3, GX = -14, GZ = -40, GW = 94, GH = 148; let grid;
function route(a, b) {       // кратчайший путь по сетке, затем спрямление
  if (los(a, b, free)) return [a, b]; if (!grid) { grid = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = free(GX + i * G, GZ + j * G, .42) ? 1 : 0; }
  const near = p => { let best = -1, d = 1e9; const ci = Math.round((p[0] - GX) / G), cj = Math.round((p[1] - GZ) / G); for (let j = cj - 6; j <= cj + 6; j++) for (let i = ci - 6; i <= ci + 6; i++) { if (i < 0 || j < 0 || i >= GW || j >= GH || !grid[j * GW + i]) continue; const e = (GX + i * G - p[0]) ** 2 + (GZ + j * G - p[1]) ** 2; if (e < d) { d = e; best = j * GW + i; } } return best; };
  const s = near(a), t = near(b); if (s < 0 || t < 0) return null; const dist = new Float32Array(GW * GH).fill(1e9), prev = new Int32Array(GW * GH).fill(-1), hp = [[0, s]]; dist[s] = 0; const tx = t % GW, ty = (t / GW) | 0;
  const push = (k, n) => { hp.push([k, n]); let i = hp.length - 1; while (i) { const q = (i - 1) >> 1; if (hp[q][0] <= hp[i][0]) break;[hp[q], hp[i]] = [hp[i], hp[q]]; i = q; } }, pop = () => { const r = hp[0], l = hp.pop(); if (hp.length) { hp[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[i][0] <= hp[c][0]) break;[hp[c], hp[i]] = [hp[i], hp[c]]; i = c; } } return r; };
  while (hp.length) { const [, n] = pop(); if (n === t) break; const x = n % GW, y = (n / GW) | 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const m = n + j * GW + i; if (!grid[m] || (i && j && (!grid[n + i] || !grid[n + j * GW]))) continue; const d = dist[n] + (i && j ? 1.414 : 1); if (d < dist[m] - 1e-4) { dist[m] = d; prev[m] = n; push(d + Math.hypot(m % GW - tx, ((m / GW) | 0) - ty), m); } } }
  if (prev[t] < 0 && s !== t) return null; const P = [b]; for (let n = t; n >= 0; n = prev[n]) P.push([GX + n % GW * G, GZ + ((n / GW) | 0) * G]); P.push(a); P.reverse(); const o = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !los(P[i], P[j], free)) j--; o.push(P[j]); i = j; } return o;
}

/* ---------- игрок ---------- */
const me = { x: 0, z: 2.7, yaw: 0, pitch: 0, vx: 0, vz: 0, ty: 0, tp: 0, walk: null }, keys = new Set(), joy = { x: 0, y: 0 };
let mode = 'intro', T0 = 0, clock = 0;
const angTo = (dx, dz) => Math.atan2(-dx, -dz), near = (a, b) => b + Math.round((a - b) / (2 * Math.PI)) * 2 * Math.PI;   // угол b, ближайший к a
function go(x, z, look, pitch = -.03, done = null, fast = false) {
  const p = route([me.x, me.z], [x, z]); if (!p) return false; const c = new THREE.CatmullRomCurve3(p.map(q => v(q[0], 0, q[1])), false, 'catmullrom', p.length > 2 ? .18 : 0); c.arcLengthDivisions = 300; const L = c.getLength(); if (L < .05 && look == null) return false;
  const T = calm ? .01 : clamp(L / (fast ? 4.8 : 2.6), 1.1, fast ? 6.5 : 7); me.walk = { c, L, T, t: 0, look, pitch, done, y0: me.yaw, p0: me.pitch }; return true;
}
function step(dt) {
  const w = me.walk;
  if (w) {
    w.t = Math.min(1, w.t + dt / w.T); const s = w.T < 1.3 ? ease(w.t) : w.t < .5 ? 2 * w.t * w.t : 1 - 2 * (1 - w.t) ** 2, p = w.c.getPointAt(s), a = w.c.getPointAt(Math.min(1, s + 1.8 / Math.max(w.L, 1.8))); me.x = p.x; me.z = p.z; let y = me.yaw; const dx = a.x - p.x, dz = a.z - p.z; if (Math.hypot(dx, dz) > .25) y = angTo(dx, dz);
    if (w.look != null) { const k = clamp((s * w.L - (w.L - 2.6)) / 2.6, 0, 1); y = near(me.yaw, y); y = lerp(y, near(y, w.look), k * k * (3 - 2 * k)); } y = near(me.yaw, y); w.v = lerp(w.v || 0, clamp((y - me.yaw) * 3.4, -2.7, 2.7), 1 - Math.exp(-dt * 9)); me.yaw += w.v * dt; me.pitch = lerp(me.pitch, s > .6 ? w.pitch : -.02, 1 - Math.exp(-dt * 4)); me.ty = me.yaw; me.tp = me.pitch;
    if (w.t >= 1) { const e = w.look == null ? 0 : Math.abs(near(me.yaw, w.look) - me.yaw); if (e < .03 || (w.x = (w.x || 0) + dt) > 2.5) { me.walk = null; w.done && w.done(); } } return;
  }
  const f = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - joy.y, r = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + joy.x, t = (keys.has('tl') ? 1 : 0) - (keys.has('tr') ? 1 : 0); me.ty += t * dt * 1.7;
  me.yaw = lerp(me.yaw, me.ty, 1 - Math.exp(-dt * 14)); me.pitch = lerp(me.pitch, me.tp, 1 - Math.exp(-dt * 14)); const n = Math.max(1, Math.hypot(f, r)), sp = keys.has('run') ? 4.6 : 2.7, sx = -Math.sin(me.yaw), cz = -Math.cos(me.yaw);
  const gx = (sx * f - cz * r) / n * sp, gz = (cz * f + sx * r) / n * sp, k = 1 - Math.exp(-dt * 8); me.vx += (gx - me.vx) * k; me.vz += (gz - me.vz) * k;
  const nx = me.x + me.vx * dt, nz = me.z + me.vz * dt; if (free(nx, me.z)) me.x = nx; else me.vx = 0; if (free(me.x, nz)) me.z = nz; else me.vz = 0;
}
const place = () => { cam.position.set(me.x, 1.62, me.z); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); cam.updateMatrixWorld(); };
const hallAt = (x, z) => HALLS.find(h => { const [a, b] = hx(h.side); return inR(x, z, a - .3, b + .3, h.z - 4.6, h.z + 4.6); });

const VID = key => VAR[key] ? key.split('~') : null;
function approach(key, fast = false) {
  const w = VID(key); if (w) { const f = extras?.flat[key]; if (!f) return; closeAll(); const x = f.pos.x + f.n.x * 1.35, z = f.pos.z + f.n.z * 1.35, done = () => { setSkin(w[0], f.t, w[1]); const e = exhibits.find(q => q.key === w[0]); if (e) make(e); inspect(w[0]); }; if (!go(x, z, angTo(f.pos.x - x, f.pos.z - z), -Math.atan2(1.62 - f.pos.y, 1.35), done, fast)) done(); return; }
  const e = exhibits.find(q => q.key === key); if (!e) return; make(e); const d = e.tall ? 1.55 : 1.3, a = e.face; let x = e.x + Math.sin(a) * d * (e.hero ? 1.25 : 1), z = e.z + Math.cos(a) * d * (e.hero ? 1.25 : 1); closeAll(); const look = angTo(e.x - x, e.z - z), P = -Math.atan2(1.62 - e.cy, Math.hypot(e.x - x, e.z - z)); if (!go(x, z, look, P, () => inspect(key), fast)) inspect(key); }
function visit(id) { const h = HALLS.find(q => q.id === id), s = h.side; closeAll(); setHint(); go(s * (NAVE.x + .9), h.z, s < 0 ? Math.PI / 2 : -Math.PI / 2, -.06, null, true); }

// меняет цвет эмали или камень сразу на всех копиях украшения
function setSkin(key, t, id) {
  const q = skin[key]; if (!q || q[t] === id) return; q[t] = id; try { localStorage.setItem('vd-skin', JSON.stringify(skin)); } catch { }
  if (t === 'e') atelier.setEnamel(key, id); else { const p = pieces[key]; if (p) atelier.setStone(p.piece, id); for (const it of SG.items) if (it.key === key) atelier.setStone(it.g, id); shelfFill(); }
}

/* ---------- осмотр украшения ---------- */
const insp = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(24, 1, .1, 4000), e: null, yaw: 0, pitch: 0, ty: 0, tp: 0, zoom: 1, tz: 1, t: 0, rt: null, quad: null, root: new THREE.Group() };
insp.scene.add(insp.root);
insp.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, k: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k,a;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-3;i<4;i++)for(int j=-3;j<4;j++){vec2 o=vec2(float(i),float(j));float g=exp(-dot(o,o)*.14);c+=textureLod(t,u+o*vec2(.012,.012*a)*k,4.*k).rgb*g;w+=g;}c/=w;float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l)*vec3(1.05,.98,.9),.25*k);vec2 q=u-.5;c*=mix(1.,.52-.35*dot(q,q),k);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); insp.quad.frustumCulled = false;
function inspect(key) {
  const e = pieces[key]; if (!e) return; if (insp.e) release(); insp.e = e; mode = 'inspect'; document.body.dataset.mode = 'inspect';
  R.setRenderTarget(insp.rt); R.clear(); e.spin.visible = false; if (e.standG) e.standG.visible = false; skyM.position.copy(cam.position); mirrorPass(); R.setRenderTarget(insp.rt); R.clear(); R.render(scene, cam); R.setRenderTarget(OUT); e.spin.visible = true; insp.quad.material.uniforms.t.value = insp.rt.texture;
  const w = e.piece, f = FOCUS[key], c = w.userData.center, r = f ? f[2] : w.userData.size.length() * .5 * (LOOPS.includes(key) ? .8 : .88); insp.home = w.position.clone(); w.position.set(f ? -f[0] : -c.x, f ? -f[1] : -c.y, f ? 0 : -c.z); insp.root.add(w); insp.r = r;
  const s = START[key] || [.12, .04]; insp.yaw = s[0] - 1.6; insp.pitch = s[1]; insp.ty = s[0]; insp.tp = s[1]; insp.sp = 0; insp.zoom = .7; insp.tz = 1; insp.t = 0; insp.idle = 0; frameInsp(); card(key); hotsBuild(key); ghostFit(); if (GHO.on && scaleKind(insp.e)) insp.tz = .58;
}
function release() { const e = insp.e; if (!e) return; hotsClear(); ghostOff(); e.holder.add(e.piece); e.piece.position.copy(insp.home); if (e.standG) e.standG.visible = true; insp.e = null; }
function frameInsp() { if (insp.shot) { insp.cam.aspect = W / H; insp.cam.setViewOffset(W, H, 0, 150, W, H); insp.dist = insp.r / Math.tan(12 * D) * (H / 860); insp.cam.updateProjectionMatrix(); return; } const side = W > 820, solo = document.body.classList.contains('solo'); insp.cam.aspect = W / H; const p = side && !solo ? Math.min(460, W * .42) : 0, b = side ? 0 : solo ? 70 : H * .5, top = side ? 0 : 104; insp.cam.setViewOffset(W, H, p / 2, (b - top) / 2, W, H); const vis = side ? Math.min(H * .74, (W - p) * .74) : Math.min((H - b - top) * .94, W * .86); insp.dist = insp.r / Math.tan(12 * D) * (H / vis); insp.cam.updateProjectionMatrix(); }
function drawInsp(dt) {
  insp.t = Math.min(1, insp.t + dt / (calm ? .01 : .9)); const k = 1 - (1 - insp.t) ** 3; insp.idle += dt; if (!insp.drag && insp.idle > 2.6 && !calm) { const s = START[insp.e.key] || [.12, .04]; insp.ty = lerp(insp.ty, (FOCUS[insp.e.key] ? near(insp.ty, s[0]) + .42 * Math.sin(clock * .5) : insp.ty + dt * .35), FOCUS[insp.e.key] ? dt * .8 : 1); insp.tp = lerp(insp.tp, s[1], dt * .8); }
  const a = 1 - Math.exp(-dt * (insp.drag ? 18 : 5)); insp.yaw = lerp(insp.yaw, insp.ty, a); insp.pitch = lerp(insp.pitch, insp.tp, a); insp.zoom = lerp(insp.zoom, insp.tz, 1 - Math.exp(-dt * 6)); insp.root.rotation.set(insp.pitch, insp.yaw, 0); insp.cam.position.set(0, 0, insp.dist / insp.zoom); insp.cam.updateMatrixWorld();
  const u = insp.quad.material.uniforms; u.k.value = k; u.a.value = W / H; R.clear(); R.render(insp.quad, insp.cam); R.clearDepth(); const x = R.toneMappingExposure; R.toneMappingExposure = 1.12; R.render(insp.scene, insp.cam); R.toneMappingExposure = x;
  hotsDraw();
}
/* ---------- точки на украшении: вставка, металл, вес. Подпись появляется только по нажатию ---------- */
const HOT = { list: [], open: -1 };
function hotsClear() { HOT.list = []; HOT.open = -1; $('#hots').innerHTML = ''; }
function hotsBuild(key) {
  hotsClear(); const e = insp.e, p = PRODUCTS[key]; if (!e) return; const rot = insp.root.rotation.clone(); insp.root.rotation.set(0, 0, 0); insp.root.updateMatrixWorld(true);
  const metal = new THREE.Box3(), b = new THREE.Box3(), V = () => new THREE.Vector3(); let best = 0, gc = null;
  e.piece.traverse(o => { if (!o.isMesh || !o.visible) return; b.setFromObject(o); if (b.isEmpty()) return; const m = o.material; if (m.isShaderMaterial || m.isMeshPhysicalMaterial) { const s = b.getSize(V()).length(); if (s > best) { best = s; gc = b.getCenter(V()); } } else if (m.metalness > .8) metal.union(b); });
  insp.root.rotation.copy(rot); const other = (p.specs || []).find(s => /разм|длин|шир|высот|диам|площ/i.test(s[0])), ins = p.stone === 'без камней' ? (p.opt.includes('e') ? 'эмаль ' + ENAMELS[skin[key].e][0] : '') : skinText(key) + (p.opt.includes('s') || p.stone === 'без камней' ? '' : ', ' + p.stone);
  if (gc && ins) HOT.list.push({ pos: gc, t: p.stone === 'без камней' ? 'Эмаль' : 'Вставка', x: ins });
  if (!metal.isEmpty()) { const c = metal.getCenter(V()); HOT.list.push({ pos: V().set(c.x, metal.min.y, c.z), t: 'Металл', x: 'жёлтое золото 585 пробы' }); if (other) HOT.list.push({ pos: V().set(metal.max.x, c.y, c.z), t: other[0], x: other[1] }); }
  $('#hots').innerHTML = HOT.list.map((h, i) => `<button class="hot" data-i="${i}" aria-label="${esc(h.t)}"></button>`).join('') + '<div id="hotb"></div>';
  $('#hots').querySelectorAll('.hot').forEach(q => q.onclick = () => hotOpen(+q.dataset.i === HOT.open ? -1 : +q.dataset.i));
}
function hotOpen(i) {
  HOT.open = i; const box = $('#hotb'); if (!box) return; $('#hots').querySelectorAll('.hot').forEach((q, n) => q.classList.toggle('on', n === i)); box.classList.toggle('on', i >= 0);
  if (i < 0) { insp.tz = 1; insp.idle = 0; return; }
  const h = HOT.list[i], a = h.pos; box.innerHTML = `<small>${esc(h.t)}</small><b>${esc(h.x)}</b>`;
  const ax = Math.abs(a.x), ay = Math.abs(a.y), az = Math.abs(a.z);      // поворачиваем к точке, но не ставим украшение ребром
  if (a.length() > insp.r * .12) { if (az > ax * .6) insp.ty = near(insp.ty, -Math.atan2(a.x, a.z)); if (!(ax > ay && ax > az)) insp.tp = clamp(Math.atan2(a.y, Math.hypot(a.x, a.z)), -.95, .95); } insp.tz = 1.45; insp.idle = -40;
}
function hotsDraw() {
  const L = HOT.list; if (!L.length) return; const els = $('#hots').children; if (els.length <= L.length) return; insp.root.updateMatrixWorld(); const on = insp.t > .85;
  L.forEach((h, i) => { tmp.copy(h.pos).applyMatrix4(insp.root.matrixWorld); const far = tmp.z < -insp.r * .3; tmp.project(insp.cam); const x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H, s = els[i].style; s.transform = `translate(${x}px,${y}px)`; s.opacity = on ? (far && i !== HOT.open ? .35 : 1) : 0; s.pointerEvents = on ? 'auto' : 'none';
    if (i === HOT.open) { const bx = els[L.length], left = x > W * (W > 820 ? .38 : .5); bx.style.transform = W > 820 ? `translate(${x}px,${y}px) translate(${left ? 'calc(-100% - 22px)' : '22px'},-50%)` : `translate(${clamp(x, 124, W - 124)}px,${y}px) translate(-50%,24px)`; } });
}
function closeInsp() { if (mode !== 'inspect') return; document.body.classList.remove('solo'); GHO.on = false; release(); mode = 'walk'; document.body.dataset.mode = 'walk'; $('#card').classList.remove('on'); }

/* ---------- карточка ---------- */
const bag = []; try { for (const b of JSON.parse(localStorage.getItem('vd-bag') || '[]')) if (PRODUCTS[b.key]) bag.push({ key: b.key, size: b.size || null, e: ENAMELS[b.e] ? b.e : defE(b.key), s: STONES[b.s] ? b.s : 'emerald' }); } catch { }
let size = null, curKey = null;
const hexs = n => '#' + n.toString(16).padStart(6, '0');
function card(key) {
  curKey = key; const p = PRODUCTS[key], h = HALLS.find(q => q.id === p.hall), o = p.opt || ''; size = null;
  const sw = (t, list, title) => `<div class="sw" data-t="${t}"><p><span>${title}</span><b>${list[skin[key][t]][0]}</b></p><div>${Object.entries(list).map(([id, [n, c]]) => `<button data-id="${id}" class="${t}${skin[key][t] === id ? ' on' : ''}" style="--c:${hexs(c)}" aria-label="${title}: ${n}"></button>`).join('')}</div></div>`;
  $('#card').innerHTML = `<div class="grab"></div><button id="cardsolo" aria-label="Скрыть или показать карточку">${ICON.r}</button><button class="x" id="cardx" aria-label="Закрыть">${ICON.x}</button><div class="body">${W > 820 ? wearPhoto(key) : ''}
    <p class="eye">${(p.tags || []).length ? TAGS[p.tags[0]] : esc(h.name)}</p><h2>${esc(p.name)}</h2><p class="price"><b>${rub(p.price)}</b></p>
    ${o.includes('e') ? sw('e', ENAMELS, 'Эмаль') : ''}${o.includes('s') ? sw('s', STONES, 'Камень') : ''}
    ${p.sizes ? `<div class="sizes" id="sizes"><span>Размер</span><div>${p.sizes.map(s => `<button data-s="${s}">${s}</button>`).join('')}</div></div>` : ''}
    <div class="acts"><button class="pri" id="add">В корзину</button><button class="sec ico" id="favt" aria-pressed="${fav.includes(key)}" aria-label="В избранное">${HEART}</button></div>${W > 820 ? '' : wearPhoto(key)}
    <p class="txt">${esc(p.text)}</p><dl>${[['Металл', 'жёлтое золото 585'], ...p.specs].map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>
    <div class="flip"><button id="prv" aria-label="Предыдущее украшение">${ICON.l}</button><span>${tour ? 'Подборка' : esc(h.name)}, ${(tour || h.items).indexOf(key) + 1} из ${(tour || h.items).length}</span><button id="nxt" aria-label="Следующее украшение">${ICON.r}</button></div>`;
  $('#card').classList.add('on'); $('#card .body').scrollTop = 0; $('#cardx').onclick = closeInsp; wearBind($('#card'));
  $('#card').querySelectorAll('.sw').forEach(w => w.querySelectorAll('button').forEach(b => b.onclick = () => { const t = w.dataset.t, L = t === 'e' ? ENAMELS : STONES; setSkin(key, t, b.dataset.id); w.querySelectorAll('button').forEach(q => q.classList.toggle('on', q === b)); w.querySelector('b').textContent = L[b.dataset.id][0]; if (HOT.open >= 0) hotOpen(-1); hotsBuild(key); drawFav(); }));
  $('#card').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { size = b.dataset.s; $('#card').querySelectorAll('[data-s]').forEach(q => q.classList.toggle('on', q === b)); $('#add').textContent = 'В корзину'; $('#sizes').classList.remove('ask'); });
  $('#favt').onclick = () => setFav(key, !fav.includes(key));
  $('#add').onclick = () => { if (p.sizes && !size) { const s = $('#sizes'); s.classList.remove('ask'); void s.offsetWidth; s.classList.add('ask'); $('#add').textContent = 'Выберите размер'; return; } bag.push({ key, size, ...skin[key] }); drawBag(); $('#add').textContent = 'Добавлено'; setTimeout(() => { const a = $('#add'); if (a && curKey === key) a.textContent = 'В корзину'; }, 1600); };
  const jump = d => { if (tour) { const t = tour; approach(t[(t.indexOf(key) + d + t.length) % t.length], true); tour = t; return; } const k = h.items[(h.items.indexOf(key) + d + h.items.length) % h.items.length]; const e = exhibits.find(q => q.key === k), a = e.face, x = e.x + Math.sin(a) * 1.4, z = e.z + Math.cos(a) * 1.4; make(e); release(); me.x = x; me.z = z; me.yaw = me.ty = angTo(e.x - x, e.z - z); me.pitch = me.tp = -.12; place(); inspect(k); }; $('#prv').onclick = () => jump(-1); $('#nxt').onclick = () => jump(1);
}
const ICON = { x: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>', l: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>', r: '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>' };

/* ---------- корзина ---------- */
function drawBag() {
  try { localStorage.setItem('vd-bag', JSON.stringify(bag)); } catch { }
  $('#bagn').textContent = bag.length; $('#bagb').classList.toggle('has', bag.length > 0); const sum = bag.reduce((s, b) => s + PRODUCTS[b.key].price, 0);
  $('#bagl').innerHTML = bag.length ? bag.map((b, i) => { const p = PRODUCTS[b.key]; return `<li>${thumb(b.key, b)}<div><b>${esc(p.name)}</b><span>${skinText(b.key, b)}</span>${b.size ? `<span>Размер ${b.size}</span>` : ''}<span class="pr">${rub(p.price)}</span></div><button data-i="${i}" aria-label="Убрать">${ICON.x}</button></li>`; }).join('') : '<li class="empty">Здесь появятся украшения, которые вы выберете в бутике.</li>';
  $('#bags').innerHTML = bag.length ? `<p><span>Итого</span><b>${rub(sum)}</b></p><p class="dl">Демонстрационный бутик: заказ не оформляется</p>` : '';
  $('#bagl').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { bag.splice(+b.dataset.i, 1); drawBag(); });
}

/* ---------- каталог ---------- */
const flt = { hall: '', stone: '', max: 0, q: '', tag: '' };
function drawCat() {
  const all = Object.entries(PRODUCTS), stones = ['изумруд', 'сапфир', 'рубин', 'бриллиант', 'без камней'], has = (p, s) => p.stone === s || ((p.opt || '').includes('s') && ['сапфир', 'рубин'].includes(s));
  $('#fh').innerHTML = [['', 'Все'], ...HALLS.map(h => [h.id, h.name])].map(([i, n]) => `<button data-h="${i}" class="${flt.hall === i ? 'on' : ''}">${n}</button>`).join('');
  $('#ft').innerHTML = [['', 'Всё'], ['best', 'Выбор дома'], ['new', 'Новинки'], ['one', 'В одном экземпляре']].map(([i, n]) => `<button data-t="${i}" class="${flt.tag === i ? 'on' : ''}">${n}</button>`).join(''); $('#ft').querySelectorAll('button').forEach(b => b.onclick = () => { flt.tag = b.dataset.t; drawCat(); });
  if (!$('#fs').options.length) $('#fs').innerHTML = '<option value="">Любой камень</option>' + stones.map(s => `<option>${s}</option>`).join('');
  const l = all.filter(([, p]) => (!flt.hall || p.hall === flt.hall) && (!flt.tag || (p.tags || []).includes(flt.tag)) && (!flt.stone || has(p, flt.stone)) && (!flt.max || p.price <= flt.max) && (!flt.q || (p.name + p.stone).toLowerCase().includes(flt.q)));
  $('#grid').innerHTML = l.map(([k, p]) => `<button class="it" data-k="${k}"><i>${thumb(k)}</i><b>${esc(p.name)}</b><span>${rub(p.price)}</span></button>`).join('') || '<p class="none">Ничего не нашлось. Попробуйте убрать часть фильтров.</p>';
  $('#fh').querySelectorAll('button').forEach(b => b.onclick = () => { flt.hall = b.dataset.h; drawCat(); }); $('#grid').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { show('cat', false); approach(b.dataset.k, true); });
}
const show = (id, on = true) => { $('#' + id).classList.toggle('on', on); document.body.classList.toggle('over', !!document.querySelector('.panel.on')); };
function closeAll() { closeInsp(); closeStage(); tour = null; for (const i of ['cat', 'bag', 'pick', 'fav', 'shot', 'mep']) show(i, false); }

/* ---------- подборка: три вопроса и прогулка к украшениям ---------- */
const lookOf = k => PRODUCTS[k].look;
const ASK = [['Что выбираете?', 'hall', [['rings', 'Кольцо'], ['earrings', 'Серьги'], ['necklaces', 'Колье или подвеску'], ['bracelets', 'Браслет'], ['brooches', 'Брошь или запонки'], ['', 'Пока не знаю']]], ['Для какого случая?', 'look', [['daily', 'На каждый день'], ['graphic', 'Яркий акцент'], ['evening', 'Вечер и праздник'], ['', 'Всё подойдёт']]], ['Какой бюджет?', 'max', [[100000, 'до 100 000 ₽'], [200000, 'до 200 000 ₽'], [0, 'Любой']]]];
let want = {}, tour = null;
function pickStep(i) {
  const b = $('#pq'); if (i < ASK.length) { const [q, f, o] = ASK[i]; b.innerHTML = `<div class="dots">${ASK.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><h2>${q}</h2><div class="opts">${o.map(([, t], j) => `<button data-j="${j}">${t}</button>`).join('')}</div><button class="lk" id="pback">Назад</button>`; b.querySelectorAll('[data-j]').forEach(e => e.onclick = () => { want[f] = o[+e.dataset.j][0]; pickStep(i + 1); }); $('#pback').onclick = () => i ? pickStep(i - 1) : pickHome(); return; }
  const rank = Object.entries(PRODUCTS).map(([k, p]) => { const h = !want.hall || p.hall === want.hall, l = !want.look || lookOf(k) === want.look, m = !want.max || p.price <= want.max; return { k, p, full: h && l && m, n: (h ? 4 : 0) + (l ? 3 : 0) + (m ? 3 : 0) }; }).sort((a, b) => b.n - a.n), out = [], best = rank.filter(r => r.n === rank[0].n), rest = rank.filter(r => r.n < rank[0].n), take = l => { while (l.length && out.length < 3) { let j = 0; if (!want.hall) j = Math.max(0, l.findIndex(r => !out.some(o => o.p.hall === r.p.hall))); out.push(...l.splice(j, 1)); } }; take(best); take(rest);
  const all = out.every(r => r.full), some = out.some(r => r.full); b.innerHTML = `<h2>${all ? 'Подойдут вам' : some ? 'Точное совпадение и похожее' : 'Ближе всего к вашему выбору'}</h2><div class="res">${out.map(r => `<button data-k="${r.k}"><i>${thumb(r.k)}</i><b>${esc(r.p.name)}</b><span>${rub(r.p.price)}</span></button>`).join('')}</div><div class="acts"><button class="pri" id="pgo">Показать в зале</button><button class="sec" id="pre">Подобрать заново</button></div>`;
  const walk = i => { show('pick', false); const list = out.map(r => r.k); approach(list[i], true); tour = list; }; $('#pgo').onclick = () => walk(0); $('#pre').onclick = () => { want = {}; pickStep(0); }; b.querySelectorAll('[data-k]').forEach((e, i) => e.onclick = () => walk(i));
}

/* ---------- управление ---------- */
const ptr = new Map(); let down = null, hover = null; const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function hit(x, y) {
  ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1); ray.setFromCamera(ndc, cam); const o = [me.x, me.z]; const h = ray.intersectObjects(exhibits.filter(e => e.pick).map(e => e.pick), false).filter(q => q.distance < 13 && los(o, [q.point.x, q.point.z], open)); const g = extras ? ray.intersectObjects(extras.picks, false).filter(q => q.distance < 13 && los(o, [q.point.x, q.point.z], open)) : []; if (g.length && (!h.length || g[0].distance < h[0].distance)) return g[0].object.userData.flat ? { f: g[0].object.userData.flat } : { act: g[0].object.userData.act };
  if (h.length) return { e: h[0].object.userData.e };
  if (ray.ray.direction.y < -.02) { const k = -cam.position.y / ray.ray.direction.y, p = ray.ray.at(k, v(0, 0, 0)); if (k < 26 && los(o, [p.x, p.z], open)) { let q = [p.x, p.z]; if (!free(...q)) { let b = null, d = 1; for (let i = 0; i < 48; i++) for (const r of [.25, .5, .8]) { const s = [p.x + r * Math.cos(i / 48 * 6.283), p.z + r * Math.sin(i / 48 * 6.283)]; if (r < d && free(...s)) { d = r; b = s; } } q = b; } if (q) return { p: q }; } } return {};
}
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), m: 0 }; insp.drag = mode === 'inspect'; SG.drag = mode === 'stage'; if (mode === 'walk') setHint(); });
addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) { if (mode === 'walk' && !touch && e.target === canvas) { const h = hit(e.clientX, e.clientY); hover = h.e || null; hoverF = h.f || null; spot = h.p || null; canvas.style.cursor = h.e || h.f || h.act ? 'pointer' : 'grab'; } return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y, o = [...ptr.values()]; let pinch = null; if (ptr.size === 2) { const q = o.find(z => z !== p), a0 = Math.atan2(p.y - q.y, p.x - q.x), l0 = Math.hypot(p.x - q.x, p.y - q.y), a1 = Math.atan2(e.clientY - q.y, e.clientX - q.x), l1 = Math.hypot(e.clientX - q.x, e.clientY - q.y); pinch = { k: l1 / Math.max(20, l0), a: a1 - a0 }; } p.x = e.clientX; p.y = e.clientY; if (down) down.m += Math.abs(dx) + Math.abs(dy);
  if (mode === 'walk' && ptr.size === 1) { if (down.m > 6) { if (me.walk) { me.walk = null; me.ty = me.yaw; me.tp = me.pitch; } const k = (touch ? 1.5 : 1.15) * cam.fov * D / H; me.ty += dx * k; me.tp = clamp(me.tp + dy * k, -1.05, .95); } }
  else if (mode === 'inspect') { insp.idle = 0; if (pinch) insp.tz = clamp(insp.tz * pinch.k, .6, 4); else { insp.ty += dx * .0085; insp.tp = clamp(insp.tp + dy * .0085, -1.5, 1.5); } }
  else if (mode === 'stage') { SG.idle = 0; SG.ty += dx * .0085; }
});
const up = e => { if (!ptr.delete(e.pointerId)) return; insp.drag = SG.drag = false; if (down && !ptr.size) { if (down.m < 8 && performance.now() - down.t < 450 && mode === 'walk') { const h = hit(e.clientX, e.clientY); if (h.e) approach(h.e.key); else if (h.f) approach(h.f); else if (h.act) h.act(); else if (h.p) { go(h.p[0], h.p[1], null); spot = h.p; flash = clock + .9; } } else if (down.m < 8 && performance.now() - down.t < 450 && mode === 'inspect' && insp.t > .6) { ray.setFromCamera(tmp.set(e.clientX / W * 2 - 1, -(e.clientY / H * 2 - 1), 0), insp.cam); if (HOT.open >= 0) hotOpen(-1); else if (ray.ray.distanceToPoint(tmp.set(0, 0, 0)) > insp.r * 1.12) closeInsp(); } down = null; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); const k = Math.exp(-e.deltaY * .0012); if (mode === 'inspect') { insp.tz = clamp(insp.tz * k, .6, 4); insp.idle = 0; } else if (mode === 'walk' && !me.walk) { const s = clamp(-e.deltaY * .004, -.9, .9); me.vx += -Math.sin(me.yaw) * s * 3; me.vz += -Math.cos(me.yaw) * s * 3; } }, { passive: false });
const KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.code === 'Escape') { if (document.querySelector('.panel.on')) { for (const i of ['cat', 'bag', 'pick', 'fav', 'shot', 'mep']) show(i, false); } else if (document.body.classList.contains('guide') && mode === 'walk') closeGuide(); else closeAll(); return; } if (mode === 'inspect' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { $(e.code === 'ArrowLeft' ? '#prv' : '#nxt')?.click(); return; } if (document.querySelector('.panel.on')) return; const k = KEY[e.code]; if (k && mode === 'walk') { keys.add(k); if (k !== 'run') { me.walk = null; setHint(); } if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
if (touch) { document.body.classList.add('touch'); const J = $('#joy'), k = J.firstElementChild; let id = null; const mv = e => { const r = J.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 38, y = (e.clientY - r.top - r.height / 2) / 38; const l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; k.style.transform = `translate(${joy.x * 30}px,${joy.y * 30}px)`; }; J.addEventListener('pointerdown', e => { id = e.pointerId; J.setPointerCapture(id); me.walk = null; setHint(); mv(e); e.stopPropagation(); }); J.addEventListener('pointermove', e => e.pointerId === id && mv(e)); const en = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; k.style.transform = ''; }; J.addEventListener('pointerup', en); J.addEventListener('pointercancel', en); }
function setHint(t) { const h = $('#hint'); if (!t) h.classList.remove('on'); else { h.textContent = t; h.classList.add('on'); } }

/* ---------- звук океана ---------- */
let ac = null, gain = null, sound = true;
function ocean() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const n = ac.sampleRate * 6, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l = l * .985 + (Math.random() * 2 - 1) * .015; d[i] = l * 9; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } } gain = ac.createGain(); gain.gain.value = 0; gain.connect(ac.destination);
  for (const [f, r, p, g0] of [[420, .071, 0, .55], [900, .11, 2, .22], [240, .05, 4, .5]]) { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 6 - 4000 / ac.sampleRate; s.playbackRate.value = .8 + p * .06; const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = f; const g = ac.createGain(); g.gain.value = g0 * .55; const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = r; og.gain.value = g0 * .42; o.connect(og).connect(g.gain); o.start(); s.connect(q).connect(g).connect(gain); s.start(0, p); } }
const setSound = on => { sound = on; for (const b of document.querySelectorAll('.snd')) { b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Звук океана включён' : 'Звук океана выключен'; } if (mode !== 'intro') { if (on) ocean(); if (gain) { ac.resume(); gain.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .8); } } };
document.querySelectorAll('.snd').forEach(b => b.onclick = () => setSound(!sound)); document.addEventListener('visibilitychange', () => ac && (document.hidden ? ac.suspend() : ac.resume()));

/* ---------- кадр ---------- */
function resize() { W = innerWidth; H = innerHeight; R.setPixelRatio(dpr); R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W / H > 1 ? 60 : clamp(60 + (1 - W / H) * 26, 60, 74); cam.updateProjectionMatrix(); refl.rt?.dispose(); insp.rt?.dispose(); const k = dpr * .5; refl.rt = new THREE.WebGLRenderTarget(Math.max(2, W * k | 0), Math.max(2, H * k | 0), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); uni.tR.value = refl.rt.texture; insp.rt = new THREE.WebGLRenderTarget(512, Math.max(64, 512 * H / W | 0), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); if (insp.e || mode === 'stage') { insp.quad.material.uniforms.t.value = insp.rt.texture; if (insp.e) frameInsp(); else frameStage(); R.setRenderTarget(insp.rt); R.clear(); R.render(scene, cam); R.setRenderTarget(OUT); } const bs = R.getDrawingBufferSize(new THREE.Vector2()); post.resize(bs.x, bs.y); }
addEventListener('resize', resize);
const tmp = v(0, 0, 0); let curHall = null;
let lounge3 = null, videos = [];
let night = false; try { night = localStorage.getItem('vd-night') !== '0'; } catch { night = true; }
function setNight(on, quiet) {      // вечерний свет: другой расчёт света, тёмное небо, витрины и подиумы остаются подсвеченными
  night = on; NIGHT.value = on ? 1 : 0; document.body.classList.toggle('night', on); $('#nightb').setAttribute('aria-pressed', on);
  scene.traverse(o => { const m = o.material; if (!m) return; if (m.lightMap) m.lightMap = on ? TX.light_n : TX.light; if (m.isMeshBasicMaterial && m.vertexColors) m.color.setScalar(on ? .34 : 1); if (m.userData.sign) on ? m.color.setRGB(1.7, 1.35, .95) : m.color.set(0x4a3018); if (m.userData.logo) m.emissiveIntensity = on ? .9 : 0; });
  lounge3?.refresh();
  extras?.setNight(on); BN?.night(on); if (dust) dust.visible = !on; if (!quiet) try { localStorage.setItem('vd-night', on ? '1' : '0'); } catch { }
}
$('#nightb').onclick = () => { if (calm) return setNight(!night); const f = $('#fade'); f.classList.add('on'); setTimeout(() => { setNight(!night); f.classList.remove('on'); }, 360); };
$('#card').addEventListener('click', e => { if (e.target.closest('#cardsolo')) { document.body.classList.toggle('solo'); frameInsp(); } });
const spotM = new THREE.Mesh(new THREE.RingGeometry(.19, .25, 56), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.6, 1.2), transparent: true, opacity: 0, depthWrite: false }));   // куда приведёт клик по полу
function animate(dt) {
  if (extras && !calm) extras.tick(clock); BN?.tick(calm ? 9 : dt); BN?.watch(dt, me.x, me.z);
  { const on = mode === 'walk' && spot && ((!touch && !hover && !hoverF && !me.walk) || flash > clock) ? 1 : 0, m = spotM.material; m.opacity = lerp(m.opacity, on * .85, 1 - Math.exp(-dt * 9)); if (spot) spotM.position.set(spot[0], .014, spot[1]); spotM.scale.setScalar(1 + .07 * Math.sin(clock * 4.5)); }
  for (const e of exhibits) { if (!e.spin) continue; e.hot = lerp(e.hot, e === hover ? 1 : 0, 1 - Math.exp(-dt * 7)); if (!calm) { if (e.full) e.spin.rotation.y += dt * .38; else e.spin.rotation.y = e.face + .42 * Math.sin(clock * .42 + e.ph); if (!e.tall) e.holder.position.y = .012 * Math.sin(clock * 1.1 + e.ph); } e.holder.scale.setScalar(e.k * (1 + (e.tall ? .02 : .1) * e.hot)); }
  if (!calm) { for (const s of shelf3.spin) { const u = s.userData; s.rotation.y = u.sway ? u.base + .4 * Math.sin(clock * .5 + u.ph) : u.base + clock * .4 + u.ph; } }
  for (const h of HALLS) { const inside = Math.abs(me.x) > NAVE.x; hallGroups[h.id].visible = inside ? Math.abs(me.z - h.z) < 5.5 || (Math.abs(me.z - h.z) < 1) : Math.abs(me.z - h.z) < 9.5; }
  dust.material.uniforms.t.value = waves.value = skyM.material.uniforms.t.value = seaM.material.uniforms.t.value = waters.material.uniforms.t.value = clock;
}
function tags() {
  const inside = hallAt(me.x, me.z); for (const e of exhibits) { tmp.set(e.x, e.y - (e.tall ? .16 : .14), e.z); const d = Math.hypot(e.x - me.x, e.z - me.z); let o = mode === 'walk' && inside && inside.id === e.hall && (d < 6.6 || e.fix) ? (e.fix ? 1 : clamp((6.6 - d) / 1.2, 0, 1)) : 0; if (o) { tmp.x += Math.sin(e.face) * e.r; tmp.z += Math.cos(e.face) * e.r; tmp.project(cam); if (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1) o = 0; } const s = e.el.style; { const nr = d < 4.4 || !!e.fix; if (nr !== e.nr) { e.nr = nr; e.el.classList.toggle('near', nr); } } if (o !== e.o) { s.opacity = o; s.visibility = o > .02 ? 'visible' : 'hidden'; e.o = o; } if (o) s.transform = `translate(${(tmp.x * .5 + .5) * W}px,${(-tmp.y * .5 + .5) * H}px) translate(-50%,0)`; }
  const id = inside ? inside.id : ''; if (id !== curHall) { curHall = id; onHall(id); mm.hall(id); document.querySelectorAll('#halls [data-h]').forEach(b => b.classList.toggle('on', b.dataset.h === id)); $('#halls .on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
}
function flatTag() {            // подпись у украшения в витрине: под курсором или ближайшего к центру взгляда
  let k = mode === 'walk' ? hoverF : null; const inside = hallAt(me.x, me.z);
  if (!k && mode === 'walk' && inside && !hover && !me.walk) { let best = touch ? .3 : .2; for (const key of inside.flat || []) { const f = extras.flat[key]; if (!f || Math.hypot(f.pos.x - me.x, f.pos.z - me.z) > 3.3) continue; tmp.copy(f.pos).project(cam); const q = Math.hypot(tmp.x, tmp.y * .8); if (tmp.z < 1 && q < best) { best = q; k = key; } } }
  const el = $('#ftag'); if (k !== ftagK) { ftagK = k; if (k) { const [q, c] = VID(k), p = PRODUCTS[q]; el.innerHTML = `<b>${esc(p.name)}</b><span>${VAR[k].t === 'e' ? 'эмаль ' + ENAMELS[c][0] : STONES[c][0]}</span>`; } el.style.visibility = k ? 'visible' : 'hidden'; el.style.opacity = k ? 1 : 0; }
  if (k) { const f = extras.flat[k]; tmp.set(f.pos.x, f.pos.y - (f.h || .48) * .56, f.pos.z).project(cam); el.style.transform = `translate(${(tmp.x * .5 + .5) * W}px,${(-tmp.y * .5 + .5) * H}px) translate(-50%,0)`; }
}
function draw(dt) {
  OUT = post.on ? post.rt : null;
  if (mode === 'inspect') { R.setRenderTarget(OUT); drawInsp(dt); post.rays = 0; }
  else if (mode === 'stage') { R.setRenderTarget(OUT); drawStage(dt); post.rays = 0; }
  else {
    animate(dt); place(); mirrorPass(); skyM.position.copy(cam.position); R.setRenderTarget(OUT); R.clear(); R.render(scene, cam); tags(); if (extras) flatTag(); mm.update(me);
    tmp.copy(cam.position).addScaledVector(SUN, 500).project(cam); post.sun.set(tmp.x * .5 + .5, tmp.y * .5 + .5); post.rays = tmp.z < 1 ? clamp(1.45 - Math.max(Math.abs(tmp.x), Math.abs(tmp.y)), 0, 1) * (Math.abs(me.x) < NAVE.x ? .26 : .12) : 0;
  }
  post.bloom = mode === 'inspect' || mode === 'stage' ? .045 : night ? .5 : .28; if (night) post.rays = 0;
  if (OUT) post.render(clock);
}
let last = 0, acc = 0, fr = 0, seen = 0; for (const e of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'touchstart']) addEventListener(e, () => { seen = performance.now(); }, { passive: true, capture: true });
function loop(t) { requestAnimationFrame(loop); if (document.hidden) { last = t; return; } const rest = mode === 'walk' && t - seen > 4000 && !me.walk && Math.hypot(me.vx || 0, me.vz || 0) < .05; if (t - last < (rest ? 30 : 13)) return; if (rest) acc = fr = 0; const raw = (t - last) / 1000, dt = Math.min(.05, raw); last = t; clock += dt; if (mode === 'walk') step(dt); draw(dt);
  if (mode === 'walk' && raw < .4) { acc += raw; if (++fr === 70) { const ms = acc / fr * 1000; if (ms > 27) { if (dpr > 1) { dpr = Math.max(1, dpr * .8); resize(); } else if (refl.use) refl.use = false; else if (post.on) post.on = false; else if (dpr > .75) { dpr = .75; resize(); } } acc = fr = 0; } } }


/* ---------- консультант: быстрые ответы по каталогу, свободные вопросы уходят к Claude ---------- */
function guideTexture() {       // экран в зале
  const c = document.createElement('canvas'); c.width = 496; c.height = 896; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 896); g.addColorStop(0, '#4d3929'); g.addColorStop(1, '#1e1610'); x.fillStyle = g; x.fillRect(0, 0, 496, 896);
  const r = x.createRadialGradient(248, 350, 20, 248, 350, 340); r.addColorStop(0, 'rgba(236,200,154,.55)'); r.addColorStop(1, 'rgba(236,200,154,0)'); x.fillStyle = r; x.fillRect(0, 0, 496, 896);
  x.strokeStyle = 'rgba(255,240,220,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(248, 350, 124, 0, 7); x.stroke(); x.globalAlpha = .35; x.beginPath(); x.arc(248, 350, 150, 0, 7); x.stroke(); x.globalAlpha = 1;
  x.save(); const k = .5; x.translate(248 - 191.5 * k, 350 - 188 * k); x.scale(k, k); x.fillStyle = '#fff6e8'; x.fill(new Path2D(markPath(MONO)), 'evenodd'); x.restore();
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 46px Jost, sans-serif'; x.fillText('Консультант', 248, 610); x.font = '400 27px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText('Нажмите, чтобы спросить', 248, 662);
  x.fillStyle = '#9bd494'; x.beginPath(); x.arc(196, 728, 7, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.textAlign = 'left'; x.fillText('на связи', 214, 737);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const useCap = n => { try { return window.claude?.use ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null); } catch { return Promise.resolve(null); } };
let askClaude = null, voice = null;
const caps = () => { if (!askClaude) useCap('sample').then(f => { askClaude = f || askClaude; }); if (!voice) useCap('tts').then(t => { if (t) { voice = t; $('#gvo').hidden = false; } }); }; caps();
const GD = { open: false, sound: false, log: [], busy: null, greeted: {}, ct: 0, cat: '' };
const hallName = id => HALLS.find(h => h.id === id)?.name || '';
const tagged = (p, t) => (p.tags || []).includes(t);
const speak = (t, own) => { if (GD.sound && voice) Promise.resolve(voice.speak(t.slice(0, 1900), own ? { language: 'ru' } : {})).catch(() => { }); };
const choose = (f, hall, mix) => { const l = Object.keys(PRODUCTS).filter(k => f(PRODUCTS[k]) && (!hall || PRODUCTS[k].hall === hall)), out = []; for (const k of l) { if (out.length === 3) break; if (mix && out.some(o => PRODUCTS[o].hall === PRODUCTS[k].hall)) continue; out.push(k); } for (const k of l) { if (out.length === 3) break; if (!out.includes(k)) out.push(k); } return out; };
const QUICK = [
  ['Что посмотреть первым?', () => { const h = curHall || ''; return [h ? `В зале «${hallName(h)}» начните с этого.` : 'Начните с этих украшений: по ним видно характер дома.', choose(p => tagged(p, h === 'high' ? 'one' : 'best'), h, !h)]; }],
  ['До 100 000 ₽', () => ['Вот три украшения до 100 000 ₽.', choose(p => p.price <= 100000, '', true)]],
  ['Новинки', () => ['Новые украшения уже стоят в залах.', choose(p => tagged(p, 'new'), '', true)]],
  ['Для мужчины', () => ['Для мужчины подойдут запонки, булавка на лацкан и печатка с эмалью.', ['club', 'arrow', 'cascade']]],
  ['Можно сменить цвет?', () => ['Да. Откройте украшение и выберите эмаль: изумрудную, чёрную, синюю, коралловую или сливочную. У многих можно поменять и камень: изумруд, сапфир или рубин.', ['fan', 'grand', 'star']]]
];
function gChips(d, keys) { d.querySelector('.gk')?.remove(); if (!keys.length) return; const w = document.createElement('div'); w.className = 'gk'; w.innerHTML = keys.map(k => `<button data-k="${k}"><i>${thumb(k)}</i><b>${esc(PRODUCTS[k].name)}</b><span>${rub(PRODUCTS[k].price)}</span></button>`).join(''); w.querySelectorAll('button').forEach(b => b.onclick = () => { if (W <= 820) closeGuide(); approach(b.dataset.k, true); }); d.append(w); $('#glog').scrollTop = 1e6; }
function gMsg(who, text, keys = []) { const d = document.createElement('div'), p = document.createElement('p'); d.className = 'gm ' + who; p.textContent = text; d.append(p); $('#glog').append(d); gChips(d, keys); $('#glog').scrollTop = 1e6; return d; }
const optText = p => [(p.opt || '').includes('e') ? 'эмаль на выбор' : '', (p.opt || '').includes('s') ? 'камень на выбор' : ''].filter(Boolean).join(', ') || '-';
const brief = () => `Ты консультант бутика VERDAN. Это выдуманный ювелирный дом в духе ар-деко: жёлтое золото 585, эмаль, камни ступенчатой огранки. Бутик демонстрационный: купить украшения нельзя, скажи об этом, если спросят про покупку, доставку или наличие. Отвечай по-русски, тепло и коротко: два–четыре предложения, без списков, без английских слов и без смайликов. Советуй только украшения из каталога ниже, называй их как в каталоге и указывай цену. Не выдумывай характеристик и скидок, которых нет в данных. Если вопрос не про украшения и бутик, мягко верни разговор к выбору. Эмаль бывает изумрудная, чёрная, синяя, коралловая и сливочная; камень: изумруд, сапфир или рубин.
В самом конце ответа отдельной строкой напиши >>> и через запятую коды до трёх украшений, о которых говоришь (коды только из каталога). Если советовать нечего, эту строку не пиши.
Посетитель сейчас ${curHall ? 'в зале «' + hallName(curHall) + '»' : 'в галерее'}.
Каталог (код | название | цена в рублях | зал | камень | выбор | метка | описание):
${GD.cat ||= Object.entries(PRODUCTS).map(([k, p]) => `${k} | ${p.name} | ${p.price} | ${hallName(p.hall)} | ${p.stone} | ${optText(p)} | ${(p.tags || []).map(t => TAGS[t]).join(', ') || '-'} | ${p.text}`).join('\n')}`;
const lookup = q => { const w = q.toLowerCase().split(/[^a-zа-яё0-9]+/i).filter(t => t.length > 3).map(t => t.slice(0, 5)); if (!w.length) return []; return Object.entries(PRODUCTS).map(([k, p]) => [k, w.filter(t => (p.name + ' ' + (p.stone || '') + ' ' + hallName(p.hall) + ((p.opt || '').includes('s') ? ' изумруд сапфир рубин' : '') + ((p.opt || '').includes('e') ? ' эмаль' : '')).toLowerCase().includes(t)).length]).filter(e => e[1]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]); };
async function gAsk(q) {
  q = q.trim(); if (!q || GD.busy) return; gMsg('me', q); const quick = QUICK.find(c => c[0] === q); GD.log.push({ role: 'user', content: q });
  if (quick) { const [t, keys] = quick[1](); GD.log.push({ role: 'assistant', content: t }); gMsg('it', t, keys); speak(t, true); return; }
  const d = gMsg('it', '…'), p = d.firstChild; let text = '', keys = [];
  try {
    if (!askClaude) throw 0; GD.busy = new AbortController(); $('#guide').classList.add('busy');
    const m = GD.log.slice(-7).map(x => ({ ...x })); while (m.length && m[0].role !== 'user') m.shift(); m[0].content = brief() + '\n\nПосетитель: ' + m[0].content;
    const r = await askClaude(m, { cache: false, signal: GD.busy.signal, onText: ({ text: t }) => { p.textContent = t.split('>>>')[0].trim() || '…'; $('#glog').scrollTop = 1e6; } });
    const [a, tail = ''] = String(r.text || '').split('>>>'); text = a.trim(); keys = tail.split(/[\s,;]+/).filter(k => PRODUCTS[k]).slice(0, 3); if (!text) throw 0;
  } catch (e) { if (e && e.name === 'AbortError') { d.remove(); GD.busy = null; $('#guide').classList.remove('busy'); return; } if (e && e.code === 'not_granted') askClaude = null; keys = lookup(q); text = keys.length ? 'Вот что нашлось в бутике по вашему вопросу.' : 'На свободные вопросы я в этой версии не отвечаю. Могу подсказать по быстрым вопросам ниже, а ещё в каталоге есть поиск и фильтры.'; }
  GD.busy = null; $('#guide').classList.remove('busy'); p.textContent = text; gChips(d, keys); GD.log.push({ role: 'assistant', content: text }); speak(text);
}
function openGuide() {
  if (mode !== 'walk') return; caps(); document.body.classList.add('guide'); $('#call').classList.remove('on'); if (GD.open) return; GD.open = true;
  if (!$('#glog').children.length) { const t = `Здравствуйте! Я консультант дома «Вердан». ${curHall ? `Вы в зале «${hallName(curHall)}». ` : ''}Спросите про подарок, цвет эмали, камень или бюджет.`; GD.log.push({ role: 'assistant', content: t }); gMsg('it', t); speak(t, true); }
  if (!touch) $('#gi').focus();
}
function closeGuide() { document.body.classList.remove('guide'); GD.open = false; GD.busy?.abort(); try { voice?.stop(); } catch { } }
function onHall(id) { const h = HALLS.find(q => q.id === id); if (!h || !h.items.length || GD.greeted[id] || GD.open || mode !== 'walk' || !started) return; GD.greeted[id] = 1; $('#callt').textContent = `Зал «${h.name}». Подсказать с выбором?`; $('#call').classList.add('on'); clearTimeout(GD.ct); GD.ct = setTimeout(() => $('#call').classList.remove('on'), 10000); }
$('#gq').innerHTML = QUICK.map(c => `<button>${c[0]}</button>`).join(''); $('#gq').querySelectorAll('button').forEach(b => b.onclick = () => gAsk(b.textContent));
$('#gf').onsubmit = e => { e.preventDefault(); const i = $('#gi'); gAsk(i.value); i.value = ''; };
$('#guidex').onclick = closeGuide; $('#guideb').onclick = () => GD.open ? closeGuide() : openGuide(); $('#guidem').onclick = () => GD.open ? closeGuide() : openGuide(); $('#callgo').onclick = openGuide; $('#callx').onclick = () => $('#call').classList.remove('on');
$('#gvo').onclick = () => { GD.sound = !GD.sound; $('#gvo').setAttribute('aria-pressed', GD.sound); if (!GD.sound) try { voice?.stop(); } catch { } };
$('#backb').onclick = () => closeInsp(); $('#ftag').onclick = () => ftagK && approach(ftagK);

/* ---------- фото на модели, «на себе» и баннеры ---------- */
// кадры подготовлены заранее, своих фото посетитель не загружает
const WEAR = ['spire', 'tower', 'sunrise', 'steps'], ME = { on: false, has: false, tx: null, busy: false }; let BN = null;
const seg = () => `<span class="seg" role="group" aria-label="На ком показать"><button data-me="0" aria-pressed="${!ME.on}">Модель</button><button data-me="1" aria-pressed="${ME.on}">Вы</button></span>`;
const twoImg = k => `<img src="img/m_${k}.webp" alt="${esc(PRODUCTS[k].name)} на человеке"><img class="me" src="img/me_${k}.webp" alt="">`;
const wearPhoto = k => WEAR.includes(k) ? `<figure class="wr k-${k}"><div class="sx">${twoImg(k)}</div>${ME.has ? seg() : '<button class="see">Увидеть на себе</button>'}<button class="snap" data-snap="${k}">${CAM}Снимок с вами</button></figure>` : '';
const CAM = '<svg viewBox="0 0 24 24"><path d="M4 8h3.200l1.500-2.200h6.600L16.800 8H20v10.500H4z"/><circle cx="12" cy="13" r="3.300"/></svg>';
function wearBind(el) { el.querySelectorAll('[data-snap]').forEach(b => { b.onclick = () => snapMe(b.dataset.snap, b.closest('figure')); if (ME.has) snapImg(b.dataset.snap).catch(() => { }); }); el.querySelectorAll('.see').forEach(b => b.onclick = () => openMe()); el.querySelectorAll('[data-me]').forEach(b => b.onclick = () => setMe(b.dataset.me === '1')); }
function setMe(on) {
  if (ME.on === on) return; ME.on = on; const B = document.body.classList; B.remove('sweep'); void document.body.offsetWidth; B.add('sweep'); B.toggle('onme', on); clearTimeout(setMe.t); setMe.t = setTimeout(() => B.remove('sweep'), 1900);
  document.querySelectorAll('[data-me]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.me === '1') === on)); BN?.swap(on, ME.tx, me.x, me.z);
}
const loadMe = () => ME.load ||= Promise.all([...WEAR, 'day', 'eve'].map(async k => { const t = await TL.loadAsync('img/me_' + k + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return ['me_' + k, t]; })).then(l => { ME.tx = Object.fromEntries(l); });
const meStep = n => { $('#mep').dataset.step = n; };
function openMe() { if (ME.busy) return; if (ME.has) { drawMe(); meStep(3); } else meStep(1); show('mep'); }
function drawMe() { $('#mel').innerHTML = WEAR.map(k => `<button data-k="${k}"><span class="sx">${twoImg(k)}</span><b>${esc(PRODUCTS[k].name)}</b></button>`).join(''); $('#mel').querySelectorAll('button').forEach(b => b.onclick = () => { show('mep', false); approach(b.dataset.k, true); }); $('#mesg').innerHTML = seg(); wearBind($('#mesg')); }
async function runMe(src) {
  if (ME.busy) return; ME.busy = true; const wait = t => new Promise(r => setTimeout(r, calm ? 60 : t)); $('#met').replaceChildren(...src.slice(0, 3).map(u => { const i = new Image(); i.src = u; i.alt = ''; return i; })); meStep(2); const L = loadMe().catch(() => { ME.load = null; });
  for (const t of ['Находим лицо, шею и руки', 'Подбираем посадку украшений', 'Готовим кадры']) { $('#mes').textContent = t; await wait(1100); } await L; ME.busy = false; if (!ME.tx) { $('#mes').textContent = 'Не получилось загрузить кадры. Закройте окно и попробуйте ещё раз.'; return; }
  ME.has = true; $('#meb').classList.add('done'); if (!$('#mep').classList.contains('on')) return;
  if (mode === 'inspect' && WEAR.includes(curKey)) { const f = $('#card .wr'); show('mep', false); if (f) { f.querySelector('.see')?.remove(); f.insertAdjacentHTML('beforeend', seg()); wearBind(f); f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } await wait(450); setMe(true); }
  else if (mode === 'stage' && $('#stc').classList.contains('wp')) { show('mep', false); drawStageUI(); frameStage(); await wait(450); setMe(true); }
  else { drawMe(); meStep(3); await wait(650); setMe(true); }
}
$('#meb').onclick = () => openMe(); $('#mex').onclick = () => show('mep', false); $('#mee').onclick = () => runMe(['img/ex1.webp', 'img/ex2.webp']);
function setupBanners() {
  BN = buildBanners({ scene, hallGroups, brass: extras.brass, tex: Object.fromEntries(Object.entries(TX)), onPick: k => approach(k) }); extras.picks.push(...BN.picks); BN.night(night); let on = true; try { on = localStorage.getItem('vd-ban') !== '0'; } catch { } showBanners(on, true); if (!calm) setTimeout(() => BN.live(), 900);
}
function showBanners(on, quiet) { BN.visible(on); for (const p of BN.picks) { const i = extras.picks.indexOf(p); if (on && i < 0) extras.picks.push(p); if (!on && i >= 0) extras.picks.splice(i, 1); } $('#banb').setAttribute('aria-pressed', on); $('#banb').setAttribute('aria-label', on ? 'Убрать баннеры' : 'Вернуть баннеры'); if (!quiet) { toast(on ? 'Баннеры снова на стенах' : 'Баннеры убраны'); try { localStorage.setItem('vd-ban', on ? '1' : '0'); } catch { } } }
$('#banb').onclick = () => { if (!BN) return; const f = $('#fade'), v = !BN.on; if (calm) return showBanners(v); f.classList.add('on'); setTimeout(() => { showBanners(v); f.classList.remove('on'); }, 300); };

/* ====================== v0.7: избранное и полка, сравнение и комплекты, снимок, стилист, мини-карта, Charm Code ====================== */
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/></svg>';
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); }
const dispose = o => o.traverse(q => q.geometry && q.geometry.dispose());
function wallText(lines, w, o = {}) {      // надпись на стене; без цвета — как названия залов: тёмная днём, светится вечером
  const c = document.createElement('canvas'), ls = o.ls ?? 14, lh = o.lh || 150; c.width = 1024; c.height = lh * lines.length; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${o.wt || 500} ${o.fs || 96}px Jost, "Century Gothic", sans-serif`; try { x.letterSpacing = ls + 'px'; } catch { }
  lines.forEach((t, i) => x.fillText(t, 512 + ls / 2, lh * .54 + i * lh)); const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * c.height / 1024), new THREE.MeshBasicMaterial({ color: o.color ?? 0x4a3018, alphaMap: t, transparent: true, depthWrite: false })); if (o.color == null) m.material.userData.sign = 1; return m;
}
const faceTo = (m, o, n) => { m.position.copy(o); m.lookAt(o.clone().add(n)); return m; };

/* ---------- избранное и «Моя полка» у входа ---------- */
const fav = []; try { for (const k of JSON.parse(localStorage.getItem('vd-fav') || '[]')) if (PRODUCTS[k] && !fav.includes(k)) fav.push(k); } catch { }
const cmpSel = new Set(), shelf3 = { g: new THREE.Group(), spin: [] };
function setFav(key, on) {
  const i = fav.indexOf(key); if (on && i < 0) { fav.push(key); toast('Украшение стоит на вашей полке у входа'); } else if (!on && i >= 0) { fav.splice(i, 1); cmpSel.delete(key); }
  try { localStorage.setItem('vd-fav', JSON.stringify(fav)); } catch { } drawFav(); shelfFill(); const b = $('#favt'); if (b && curKey === key) b.setAttribute('aria-pressed', fav.includes(key));
}
function drawFav() {
  $('#favn').textContent = fav.length || ''; $('#favb').classList.toggle('has', fav.length > 0); const n = cmpSel.size;
  $('#favl').innerHTML = fav.length ? fav.map(k => { const p = PRODUCTS[k]; return `<li>${thumb(k)}<div><b>${esc(p.name)}</b><span>${skinText(k)}</span><span class="pr">${rub(p.price)}</span><label class="ck"><input type="checkbox" data-c="${k}"${cmpSel.has(k) ? ' checked' : ''}>Сравнить</label></div><button data-k="${k}" aria-label="Показать в зале">${ICON.r}</button><button data-x="${k}" aria-label="Убрать из избранного">${ICON.x}</button></li>`; }).join('') : '<li class="empty">Нажмите на сердечко в карточке украшения. Оно появится здесь и на полке у входа в магазин.</li>';
  $('#favs').innerHTML = fav.length ? `<button class="pri" id="cmpgo"${n >= 2 ? '' : ' disabled'}>${n >= 2 ? `Сравнить ${n} украшения` : fav.length > 1 ? 'Отметьте два или три украшения' : 'Для сравнения нужно два украшения'}</button><button class="sec" id="shelfgo">Подойти к полке</button>` : '';
  $('#favl').querySelectorAll('[data-c]').forEach(c => c.onchange = () => { if (c.checked) { cmpSel.add(c.dataset.c); if (cmpSel.size > 3) cmpSel.delete([...cmpSel][0]); } else cmpSel.delete(c.dataset.c); drawFav(); });
  $('#favl').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { show('fav', false); approach(b.dataset.k, true); });
  $('#favl').querySelectorAll('[data-x]').forEach(b => b.onclick = () => setFav(b.dataset.x, false));
  if (fav.length) { $('#cmpgo').onclick = () => openStage('cmp', [...cmpSel]); $('#shelfgo').onclick = () => { const S = world.shelf; closeAll(); go(S.c[0], NAVE.z0 - 2.15, Math.PI, .02, null, true); }; }
}
function openFav() { if (mode !== 'walk' && mode !== 'inspect') return; for (const k of [...cmpSel]) if (!fav.includes(k)) cmpSel.delete(k); if (cmpSel.size < 2) for (const k of fav) { if (cmpSel.size >= 3) break; cmpSel.add(k); } drawFav(); show('fav'); }
function setupShelf() {
  const S = world.shelf, c = v(...S.c), n = v(...S.n), yc = (S.y0 + S.y1) / 2; scene.add(shelf3.g);
  scene.add(faceTo(wallText(['МОЯ ПОЛКА'], 1.28), v(c.x, S.y1 + .27, c.z).addScaledVector(n, .012), n));
  const gl = faceTo(new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.y1 - S.y0), extras.glass), v(c.x, yc, c.z).addScaledVector(n, S.dep - .012), n); gl.renderOrder = 3; scene.add(gl);
  const pick = faceTo(new THREE.Mesh(new THREE.PlaneGeometry(S.w + .14, S.y1 - S.y0 + .14), new THREE.MeshBasicMaterial()), v(c.x, yc, c.z).addScaledVector(n, S.dep), n); pick.updateMatrixWorld(); pick.userData.act = () => openFav(); extras.picks.push(pick);
  shelfFill();
}
function shelfFill() {
  if (!extras) return; const S = world.shelf, g = shelf3.g, c = v(...S.c), n = v(...S.n), ux = v(...S.ux), yc = (S.y0 + S.y1) / 2, list = fav.slice(-4); for (const o of [...g.children]) { g.remove(o); dispose(o); } shelf3.spin = [];
  if (!list.length) { g.add(faceTo(wallText(['Нажмите на сердечко в карточке,', 'и украшение встанет сюда'], 1.3, { color: 0xd8c3a6, fs: 54, ls: 2, wt: 400, lh: 86 }), v(c.x, yc, c.z).addScaledVector(n, .04), n)); return; }
  list.forEach((k, i) => {
    const o = v(c.x, yc, c.z).addScaledVector(ux, (i - (list.length - 1) / 2) * .375).addScaledVector(n, .115);
    const w = craft(k), z = w.userData.size, c0 = w.userData.center, h = new THREE.Group(), sp = new THREE.Group(), hang = !!w.userData.hang; h.scale.setScalar((hang ? .56 : .27) / Math.max(z.x, z.y, z.z)); w.position.set(-c0.x, -c0.y, -c0.z); h.add(w); if (RINGS.includes(k)) h.rotation.x = .36;
    sp.add(h); sp.position.copy(o); sp.userData = { base: Math.atan2(n.x, n.z), ph: i * 1.7, sway: hang || !!FOCUS[k] }; sp.rotation.y = sp.userData.base; g.add(sp); shelf3.spin.push(sp);
  });
}

/* ---------- общая сцена: сравнение украшений и комплект от стилиста ---------- */
const SG = { cam: new THREE.PerspectiveCamera(24, 1, .05, 400), root: new THREE.Group(), items: [], kind: '', yaw: 0, ty: 0, idle: 0, t: 0, text: '', ask: '', drag: false };
insp.scene.add(SG.root);
function stageItem(key) {
  const g = new THREE.Group(), q = new THREE.Group(); g.add(q);
  const w = craft(key), f = FOCUS[key], c = w.userData.center, r = f ? f[2] * 1.2 : w.userData.size.length() * .5 * (LOOPS.includes(key) ? .8 : .9); w.position.set(f ? -f[0] : -c.x, f ? -f[1] : -c.y, f ? 0 : -c.z); q.add(w); q.scale.setScalar(1 / r);
  return { key, g, q, s: START[key] || [.12, .04], sway: !!f };
}
function stageClear() { for (const it of SG.items) { SG.root.remove(it.g); dispose(it.g); } SG.items = []; }
function openStage(kind, keys, text = '', asked = '') {
  keys = keys.filter(k => PRODUCTS[k]).slice(0, 3); if (keys.length < (kind === 'cmp' ? 2 : 1)) return; closeAll(); me.walk = null; place();
  skyM.position.copy(cam.position); mirrorPass(); R.setRenderTarget(insp.rt); R.clear(); R.render(scene, cam); R.setRenderTarget(OUT); insp.quad.material.uniforms.t.value = insp.rt.texture;
  stageClear(); Object.assign(SG, { kind, text, ask: asked, yaw: -1.3, ty: 0, t: 0, idle: 0 }); SG.items = keys.map(stageItem); SG.items.forEach(i => SG.root.add(i.g));
  mode = 'stage'; document.body.dataset.mode = 'stage'; drawStageUI(); frameStage();
}
function closeStage() { if (mode !== 'stage') return; stageClear(); mode = 'walk'; document.body.dataset.mode = 'walk'; }
function frameStage() {
  const N = SG.items.length; if (!N) return; const sheet = $('#stg').offsetHeight, top = W > 820 ? 96 : 84, vis = Math.max(120, H - sheet - top), colPx = Math.min(W * .94, 1080) / N, px = Math.min(colPx * .78, vis * .8), upp = 2 / px, c = SG.cam;
  c.aspect = W / H; c.setViewOffset(W, H, 0, (sheet - top) / 2, W, H); c.position.set(0, 0, upp * H / (2 * Math.tan(12 * D))); c.updateProjectionMatrix(); c.updateMatrixWorld(); SG.items.forEach((it, i) => it.g.position.x = (i - (N - 1) / 2) * colPx * upp);
}
function drawStage(dt) {
  SG.t = Math.min(1, SG.t + dt / (calm ? .01 : .8)); SG.idle += dt; if (!SG.drag && SG.idle > 1.2 && !calm) SG.ty += dt * .32; SG.yaw = lerp(SG.yaw, SG.ty, 1 - Math.exp(-dt * (SG.drag ? 18 : 5)));
  for (const it of SG.items) { it.q.rotation.set(it.s[1], it.s[0] + (it.sway ? .5 * Math.sin(SG.yaw) : SG.yaw), 0); }
  const u = insp.quad.material.uniforms; u.k.value = 1 - (1 - SG.t) ** 3; u.a.value = W / H; R.clear(); R.render(insp.quad, SG.cam); R.clearDepth(); const x = R.toneMappingExposure; R.toneMappingExposure = 1.12; R.render(insp.scene, SG.cam); R.toneMappingExposure = x;
}
function drawStageUI() {
  const set = SG.kind === 'set', keys = SG.items.map(i => i.key), sum = keys.reduce((s, k) => s + PRODUCTS[k].price, 0), row = (p, re) => ((p.specs || []).find(s => re.test(s[0])) || [])[1];
  $('#ste').textContent = set ? (SG.ask ? 'Стилист · ' + SG.ask : 'Стилист') : 'Избранное'; $('#sth').textContent = set ? 'Комплект к вашему образу' : 'Сравнение'; $('#stt').textContent = SG.text; $('#stt').hidden = !SG.text;
  const ph = !set && keys.some(k => WEAR.includes(k)); $('#stc').classList.toggle('wp', ph);
  $('#stc').style.gridTemplateColumns = `repeat(${keys.length},minmax(0,1fr))`;
  $('#stc').innerHTML = keys.map(k => { const p = PRODUCTS[k], ins = skinText(k), wt = row(p, /разм|длин|шир|высот|диам|площ/i) || '—';
    return `<div class="sc">${ph ? `<figure class="ph k-${k}"><div class="sx">${WEAR.includes(k) ? twoImg(k) : thumb(k)}</div></figure>` : ''}<b>${esc(p.name)}</b><span class="pr">${rub(p.price)}</span><dl><div><dt>Зал</dt><dd>${esc(hallName(p.hall))}</dd></div><div><dt>Исполнение</dt><dd>${esc(ins)}</dd></div><div><dt>Размер</dt><dd>${esc(wt)}</dd></div></dl><div class="acts"><button class="${set ? 'sec' : 'pri'}" data-k="${k}">Открыть</button></div>${set ? '' : `<button class="rm" data-x="${k}">Убрать</button>`}</div>`; }).join('');
  $('#stf').innerHTML = set ? `<span class="sum">Комплект<b>${rub(sum)}</b></span><button class="sec" id="stre">Собрать другой</button><button class="pri" id="stall">Весь комплект в корзину</button>` : (ph ? (ME.has ? seg() : '<button class="pri see">Увидеть на себе</button>') : '<p>Украшения показаны в разном масштабе, чтобы их было удобно рассмотреть.</p>') + '<button class="sec" id="stback">К избранному</button>'; wearBind($('#stf'));
  $('#stc').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; closeStage(); approach(k, true); });
  $('#stc').querySelectorAll('[data-x]').forEach(b => b.onclick = () => { cmpSel.delete(b.dataset.x); const l = keys.filter(k => k !== b.dataset.x); if (l.length < 2) { closeStage(); openFav(); } else openStage('cmp', l); });
  if (set) { $('#stall').onclick = () => { for (const k of keys) bag.push({ key: k, size: null, ...skin[k] }); drawBag(); $('#stall').textContent = 'Комплект в корзине';  }; $('#stre').onclick = () => { closeStage(); styleStep(); show('pick'); }; }
  else $('#stback').onclick = () => { closeStage(); openFav(); };
}

/* ---------- снимок на память: вертикальный кадр с украшением, логотипом и ценой ---------- */
const shot = { url: '', blob: null, name: '' };
function snapshot() {
  const e = insp.e; if (!e || mode !== 'inspect' || insp.t < .9) return; const p = PRODUCTS[e.key], SW = 1080, SH = 1920, d0 = dpr, r0 = refl.use, z0 = insp.zoom; if (HOT.open >= 0) hotOpen(-1);
  W = SW; H = SH; dpr = 1; R.setPixelRatio(1); R.setSize(SW, SH, false); post.resize(SW, SH); cam.aspect = SW / SH; cam.fov = 74; cam.updateProjectionMatrix(); refl.use = false;
  const rt = new THREE.WebGLRenderTarget(512, 910, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  mirrorPass(); skyM.position.copy(cam.position); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); insp.quad.material.uniforms.t.value = rt.texture;
  insp.shot = true; frameInsp(); insp.zoom = 1; OUT = post.on ? post.rt : null; R.setRenderTarget(OUT); const hl = HOT.list; HOT.list = []; if (GHO.mesh) GHO.mesh.visible = false; drawInsp(0); if (GHO.mesh) GHO.mesh.visible = true; HOT.list = hl; post.bloom = .06; post.rays = 0; if (OUT) post.render(clock);
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d'); x.drawImage(canvas, 0, 0, SW, SH);
  insp.shot = false; insp.zoom = z0; rt.dispose(); refl.use = r0; dpr = d0; resize(); draw(0);
  // подписи поверх кадра
  let g = x.createLinearGradient(0, 0, 0, 460); g.addColorStop(0, 'rgba(22,13,7,.6)'); g.addColorStop(1, 'rgba(22,13,7,0)'); x.fillStyle = g; x.fillRect(0, 0, SW, 460);
  g = x.createLinearGradient(0, SH - 780, 0, SH); g.addColorStop(0, 'rgba(22,13,7,0)'); g.addColorStop(.55, 'rgba(22,13,7,.62)'); g.addColorStop(1, 'rgba(22,13,7,.86)'); x.fillStyle = g; x.fillRect(0, SH - 780, SW, 780);
  x.save(); const lw = 420, k = lw / 708; x.translate((SW - lw) / 2 - 122 * k, 150 - 46 * k); x.scale(k, k); x.fillStyle = '#fff'; x.fill(new Path2D(markPath(LOGO)), 'evenodd'); x.restore();
  const wrap = (t, font, max) => { x.font = font; const out = []; let l = ''; for (const w of t.split(' ')) { const q = l ? l + ' ' + w : w; if (x.measureText(q).width > max && l) { out.push(l); l = w; } else l = q; } out.push(l); return out; };
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let y = SH - 118; x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '500 28px Inter, sans-serif'; try { x.letterSpacing = '7px'; } catch { } x.fillText('ЖЁЛТОЕ ЗОЛОТО, ЭМАЛЬ, КАМНИ', SW / 2 + 3, y); try { x.letterSpacing = '0px'; } catch { }
  y -= 96; x.fillStyle = '#e9cfb0'; x.font = '500 50px Inter, sans-serif'; x.fillText(rub(p.price), SW / 2, y); y -= 84;
  x.fillStyle = 'rgba(255,255,255,.82)'; x.font = '400 36px Inter, sans-serif'; x.fillText(skinText(e.key), SW / 2, y); y -= 66;
  x.fillStyle = '#fff'; for (const l of wrap(p.name.replace(/(^|[\s«(])(а|но|с|со|из|на|и|в|для|по|от|к|у|о|не|без|за) /gi, '$1$2\u00a0'), '500 74px Jost, sans-serif', 900).reverse()) { x.fillText(l, SW / 2, y); y -= 86; }
  shotOut(c, 'verdan-' + e.key + '.jpg');
}
function shotOut(c, name) {
  shot.name = name;
  c.toBlob(b => { if (!b) return; if (shot.url) URL.revokeObjectURL(shot.url); shot.blob = b; shot.url = URL.createObjectURL(b); $('#shoti').src = shot.url; let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [new File([b], shot.name, { type: 'image/jpeg' })] }); } catch { } $('#shotsh').hidden = !can; $('#shots').textContent = 'Сохранить'; show('shot'); }, 'image/jpeg', .92);
}
const snapLoad = {}, snapImg = k => snapLoad[k] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete snapLoad[k]; no(); }; i.src = 'img/sn_' + k + '.webp'; });
async function snapMe(key, fig) {
  if (snapMe.busy) return; snapMe.busy = true; const p = PRODUCTS[key], SW = 1080, SH = 1920; if (!calm && fig) { fig.classList.remove('fl'); void fig.offsetWidth; fig.classList.add('fl'); }
  try {
    const [im] = await Promise.all([snapImg(key), document.fonts.load('500 66px Jost', 'Ая'), document.fonts.load('500 46px Inter', '0₽'), new Promise(r => setTimeout(r, calm ? 0 : 420))]);
    const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d'), k0 = Math.max(SW / im.naturalWidth, SH / im.naturalHeight), iw = im.naturalWidth * k0, ih = im.naturalHeight * k0; x.imageSmoothingQuality = 'high'; x.drawImage(im, (SW - iw) / 2, (SH - ih) / 2, iw, ih);
    let g = x.createLinearGradient(0, 0, 0, 340); g.addColorStop(0, 'rgba(22,13,7,.5)'); g.addColorStop(1, 'rgba(22,13,7,0)'); x.fillStyle = g; x.fillRect(0, 0, SW, 340);
    g = x.createLinearGradient(0, SH - 560, 0, SH); g.addColorStop(0, 'rgba(22,13,7,0)'); g.addColorStop(.6, 'rgba(22,13,7,.6)'); g.addColorStop(1, 'rgba(22,13,7,.82)'); x.fillStyle = g; x.fillRect(0, SH - 560, SW, 560);
    x.save(); const lw = 340, k = lw / 708; x.translate((SW - lw) / 2 - 122 * k, 130 - 46 * k); x.scale(k, k); x.fillStyle = '#fff'; x.fill(new Path2D(markPath(LOGO)), 'evenodd'); x.restore();
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '500 66px Jost, sans-serif'; x.fillText(p.name, SW / 2, SH - 232, 960); x.fillStyle = '#f0d9bb'; x.font = '500 46px Inter, sans-serif'; x.fillText(rub(p.price), SW / 2, SH - 156);
    shotOut(c, 'verdan-' + key + '-na-mne.jpg');
  } catch { toast('Снимок не загрузился, попробуйте ещё раз'); } snapMe.busy = false;
}
$('#shotb').onclick = snapshot; $('#shotx').onclick = () => show('shot', false);
$('#shots').onclick = () => { if (!shot.url) return; const a = document.createElement('a'); a.href = shot.url; a.download = shot.name; document.body.append(a); a.click(); a.remove(); $('#shots').textContent = 'Сохранено'; };
$('#shotsh').onclick = () => { try { navigator.share({ files: [new File([shot.blob], shot.name, { type: 'image/jpeg' })], title: 'VERDAN' }).catch(() => { }); } catch { } };

/* ---------- стилист: комплект под образ ---------- */
const STYLE = [['Чёрное платье, вечер', 'night'], ['Белая рубашка и джинсы', 'white'], ['Смокинг, премьера', 'tux'], ['Красное платье, праздник', 'red'], ['Бежевый костюм, офис', 'beige'], ['Синее платье, свадьба подруги', 'blue']];
// комплект на случай без ответа Claude: украшения и цвета под наряд
const SETS = { night: { keys: [['tower', 'halo'], ['vitrage', 'midnight'], ['spire', 'cascade']], e: 'emerald', s: 'emerald', why: 'К чёрному хорошо идёт глубокая зелень: камень и эмаль становятся единственным цветным пятном, а золото собирает образ.' }, white: { keys: [['orbit', 'halo'], ['compass'], ['metro', 'broadway']], e: 'coral', s: 'ruby', why: 'К простой белой рубашке подойдёт графика и один яркий цвет. Коралловая эмаль оживляет образ, и ничего больше не нужно.' }, tux: { keys: [['club'], ['arrow', 'gate'], ['cascade']], e: 'onyx', s: 'emerald', why: 'К смокингу нужны строгие вещи: чёрная эмаль, чистые грани и немного золота у манжет и на лацкане.' }, red: { keys: [['fan', 'orbit'], ['sunrise'], ['steps', 'broadway']], e: 'ivory', s: 'ruby', why: 'Красное платье уже яркое, поэтому эмаль берём сливочную. Она светлая и тёплая, а веер и лучи добавляют праздника.' }, beige: { keys: [['halo', 'orbit'], ['vitrage', 'compass'], ['line', 'metro']], e: 'emerald', s: 'emerald', why: 'К бежевому подойдут небольшие украшения с зелёным акцентом. Спокойно для офиса, но видно, что образ продуман.' }, blue: { keys: [['tower', 'fan'], ['sunrise', 'vitrage'], ['prospect', 'duet']], e: 'lapis', s: 'sapphire', why: 'К синему платью берём синюю эмаль и сапфиры: цвет поддерживает ткань, а бриллианты добавляют света.' } };
const guessLook = q => { q = q.toLowerCase(); return /смокинг|бабочк|мужч|муж|парн/.test(q) ? 'tux' : /красн|бордо|алое|алый/.test(q) ? 'red' : /син|голуб|бирюз/.test(q) ? 'blue' : /бел|джинс|футбол|повседнев|кажд/.test(q) ? 'white' : /беж|офис|делов|костюм|кофейн|корич/.test(q) ? 'beige' : 'night'; };
const wearSkin = (keys, e, s) => { for (const k of keys) { const o = PRODUCTS[k].opt || ''; if (o.includes('e') && ENAMELS[e]) setSkin(k, 'e', e); if (o.includes('s') && STONES[s]) setSkin(k, 's', s); } };
function setFor(look) { const S = SETS[look], keys = S.keys.map(l => l[Math.floor(Math.random() * l.length)]); wearSkin(keys, S.e, S.s); return keys; }
const styleBrief = q => `Ты стилист бутика VERDAN: ар-деко, жёлтое золото, эмаль, камни ступенчатой огранки. Посетитель описал образ: «${q}». Собери комплект из трёх украшений каталога из разных залов, которые сочетаются между собой и с образом, и выбери один цвет эмали и один камень для всего комплекта.
Ответ строго такой: сначала два коротких предложения по-русски о том, почему комплект подходит к образу. Без списков, без английских слов, без смайликов, без цен и без выдуманных характеристик. Потом отдельной строкой >>> и через запятую: три кода украшений, код эмали (emerald изумрудная, onyx чёрная, lapis синяя, coral коралловая, ivory сливочная), код камня (emerald изумруд, sapphire сапфир, ruby рубин).
Каталог (код | название | цена в рублях | зал | камень):
${Object.entries(PRODUCTS).map(([k, p]) => `${k} | ${p.name} | ${p.price} | ${hallName(p.hall)} | ${p.stone}`).join('\n')}`;
function pickHome() {
  $('#pq').innerHTML = '<h2>Как подобрать украшение?</h2><div class="opts two"><button id="pq3"><b>Три вопроса</b><span>Что ищете, что нравится и какой бюджет</span></button><button id="pqs"><b>Под образ</b><span>Стилист соберёт комплект к вашей одежде</span></button></div>';
  $('#pq3').onclick = () => { want = {}; pickStep(0); }; $('#pqs').onclick = styleStep;
}
function styleStep() {
  caps(); $('#pq').innerHTML = `<p class="eye">Стилист</p><h2>Что вы наденете?</h2><form id="sf"><input id="si" type="text" maxlength="160" autocomplete="off" placeholder="Например: бежевый костюм, ужин в ресторане" aria-label="Опишите образ"><button class="pri">Собрать комплект</button></form><div class="chipsq">${STYLE.map(s => `<button>${s[0]}</button>`).join('')}</div><button class="lk" id="pback">Назад</button>`;
  $('#sf').onsubmit = e => { e.preventDefault(); styleGo($('#si').value); }; $('#pq').querySelectorAll('.chipsq button').forEach(b => b.onclick = () => styleGo(b.textContent)); $('#pback').onclick = pickHome; if (!touch) $('#si').focus();
}
async function styleGo(q) {
  q = q.trim(); if (!q || styleGo.busy) return; styleGo.busy = true; $('#pq').innerHTML = `<p class="eye">Стилист</p><h2>Собираю комплект</h2><p class="txt wait">${esc(q)}</p>`; let keys = [], text = '';
  try {
    if (!askClaude) throw 0; const r = await Promise.race([askClaude(styleBrief(q), { cache: false }), new Promise((_, no) => setTimeout(no, 30000))]), [a, tail = ''] = String(r.text || '').split('>>>');
    text = a.trim(); const w = tail.split(/[\s,;]+/).filter(Boolean); keys = [...new Set(w.filter(k => PRODUCTS[k]))].slice(0, 3); if (keys.length < 2 || !text) throw 0; const rest = w.slice(w.lastIndexOf(keys[keys.length - 1]) + 1); wearSkin(keys, rest.find(x => ENAMELS[x]), [...rest].reverse().find(x => STONES[x]));
  } catch (e) { if (e && e.code === 'not_granted') askClaude = null; const look = (STYLE.find(s => s[0] === q) || [])[1] || guessLook(q); keys = setFor(look); text = SETS[look].why; }
  styleGo.busy = false; show('pick', false); openStage('set', keys, text, q);
}

/* ---------- контур руки для масштаба: только там, где размер задаёт само украшение (кольцо на пальце, браслет на запястье) ---------- */
const ghostM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float ax;varying vec3 vN,vP;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=m.xyz;vA=ax;gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 vN,vP;varying float vA;void main(){float f=1.-abs(dot(normalize(vN),normalize(-vP)));float a=smoothstep(.66,.94,f)*vA;gl_FragColor=vec4(vec3(1.,.9,.76)*.95,a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
function lathe(prof, fade) { const g = new THREE.LatheGeometry(new THREE.SplineCurve(prof.map(([a, r]) => new THREE.Vector2(r, a))).getPoints(72).map(q => (q.x = Math.max(q.x, 0), q)), 72), p = g.attributes.position, f = new Float32Array(p.count); for (let i = 0; i < p.count; i++) f[i] = fade(p.getY(i)); g.setAttribute('ax', new THREE.BufferAttribute(f, 1)); return g; }
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GHO = { mesh: null, on: false };
const scaleKind = e => !e ? '' : RINGS.includes(e.key) ? 'ring' : LOOPS.includes(e.key) ? 'loop' : '';
function ghostOff() { if (GHO.mesh) { GHO.mesh.parent?.remove(GHO.mesh); GHO.mesh.geometry.dispose(); GHO.mesh = null; } }
function ghostFit() {       // ставит или убирает контур у текущего украшения
  ghostOff(); const e = insp.e, kind = scaleKind(e), b = $('#scaleb'); b.hidden = !kind; b.setAttribute('aria-pressed', GHO.on && !!kind); b.lastChild.textContent = kind === 'ring' ? 'На пальце' : 'На руке'; if (!kind || !GHO.on) return;
  let g, host;
  if (kind === 'ring') { g = lathe([[-36, 10], [-24, 9.4], [-11, 8.7], [0, 8.3], [8, 8.55], [14, 8.95], [20, 8.5], [30, 7.7], [37, 7], [41, 5.6], [43.2, 3.4], [44, 0]], y => sstep(-36, -16, y)); g.rotateX(Math.PI / 2); host = e.piece.userData.model; }
  else { const wrist = [[-62, 1.2], [-40, 1.1], [-18, 1.02], [0, 1], [14, 1.06], [30, 1.22], [46, 1.36]], fd = y => sstep(-62, -34, y) * sstep(46, 22, y); g = lathe(wrist, fd);
    g.scale(24.4, 1, 18.8); host = e.piece.userData.model; }
  GHO.mesh = new THREE.Mesh(g, ghostM); GHO.mesh.renderOrder = 5; host.add(GHO.mesh);
}
$('#scaleb').onclick = () => { GHO.on = !GHO.on; ghostFit(); insp.tz = GHO.on ? .58 : 1; insp.idle = 0; };

/* ---------- мини-карта ---------- */
const mm = miniMap({ el: $('#map'), HALLS, NAVE, HALL, POOLS, shelf: world.shelf, onHall: id => { if (mode === 'walk') visit(id); }, onPoint: (x, z) => {
  if (mode !== 'walk') return; let q = free(x, z) ? [x, z] : null; if (!q) { let d = 9; for (let i = 0; i < 48; i++) for (const r of [.4, .8, 1.3, 2]) { const s = [x + r * Math.cos(i / 48 * 6.283), z + r * Math.sin(i / 48 * 6.283)]; if (r < d && free(...s)) { d = r; q = s; } } }
  if (q && go(q[0], q[1], null, -.03, null, true)) { spot = q; flash = clock + 1.2; setHint(); } } });
let mapOn = innerWidth > 820 && innerHeight > 600; try { const s = localStorage.getItem('vd-map'); if (s) mapOn = s === '1'; } catch { }
const setMap = on => { mapOn = on; document.body.classList.toggle('map', on); $('#mapb').setAttribute('aria-pressed', on); try { localStorage.setItem('vd-map', on ? '1' : '0'); } catch { } }; setMap(mapOn); $('#mapb').onclick = () => setMap(!mapOn);

$('#favb').onclick = openFav; $('#favx').onclick = () => show('fav', false); $('#stx').onclick = closeStage; for (const i of ['fav', 'shot']) $('#' + i).addEventListener('click', e => e.target.id === i && show(i, false));
drawFav();

{ const b = document.createElement('button'); b.textContent = 'Комплект под образ'; b.onclick = () => { closeGuide(); styleStep(); show('pick'); }; $('#gq').append(b); }
$('#halls').innerHTML = '<button id="pickm">Подобрать</button>' + HALLS.map(h => `<button data-h="${h.id}">${h.name}</button>`).join(''); $('#halls').querySelectorAll('[data-h]').forEach(b => b.onclick = () => visit(b.dataset.h));
$('#catb').onclick = () => { drawCat(); show('cat'); }; $('#catx').onclick = () => show('cat', false); $('#bagb').onclick = () => { drawBag(); show('bag'); }; $('#bagx').onclick = () => show('bag', false); const ask = () => { pickHome(); show('pick'); }; $('#pickb').onclick = ask; $('#pickm').onclick = ask; $('#pickx').onclick = () => show('pick', false); for (const i of ['bag', 'pick']) $('#' + i).addEventListener('click', e => e.target.id === i && show(i, false));
$('#fs').onchange = e => { flt.stone = e.target.value; drawCat(); }; $('#fp').onchange = e => { flt.max = +e.target.value; drawCat(); }; $('#fq').oninput = e => { flt.q = e.target.value.trim().toLowerCase(); drawCat(); };
drawBag();

(async () => {
  resize(); try { await Promise.race([Promise.all([document.fonts.load('500 40px Jost', 'Кольца'), document.fonts.load('400 16px Inter', 'Кольца')]), new Promise(r => setTimeout(r, 2500))]); } catch { }
  try { await build(); } catch (e) { console.error(e); fail('Не удалось загрузить бутик'); return; }
  place(); animate(.016); document.body.classList.add('ready'); $('#go').disabled = false; $('#go').textContent = 'Войти';
  if (TEST) { window.__t = { me, place, draw, animate, inspect, insp, exhibits, HALLS, R, THREE, scene, cam, pieces, closeInsp, visit, step, go, route, free, set mode(m) { mode = m; document.body.dataset.mode = m; }, get mode() { return mode; }, set clock(c) { clock = c; }, hit, approach, post, setNight, setMe, openMe, runMe, showBanners, ME, snapMe, get BN() { return BN; }, get lounge() { return lounge3; }, st, atelier, skin, setSkin, PRODUCTS, show, drawCat, flt, openGuide,  get extras() { return extras; }, fav, setFav, openFav, openStage, closeStage, SG, snapshot, shot, pickHome, styleStep, styleGo, setFor, GHO, ghostFit, mm, setMap, world, closeAll, shelf3, bag, card, HOT }; document.title = 'done'; return; }
  requestAnimationFrame(t => { last = t; loop(t); });
  const enter = () => { if (mode !== 'intro') return; started = true; mode = 'walk'; document.body.dataset.mode = 'walk'; setSound(sound); if (!calm) go(0, -.4, 0, .02); setTimeout(() => mode === 'walk' && setHint(touch ? 'Проведите пальцем, чтобы осмотреться. Коснитесь пола или украшения, чтобы подойти' : 'Потяните мышью, чтобы осмотреться. Идите клавишами W A S D или кликните по полу'), 1800); setTimeout(() => setHint(), 11000); };
  $('#go').onclick = enter;
})();
