// Витрины с каталогом, афиши акций, экраны консультантов, светильники и латунная отделка
import * as THREE from 'three';
import { HALLS, NAVE, HALL, POOLS } from './world.js';
import { VAR } from './variants.js';

const TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n', V3 = THREE.Vector3;
// прямоугольники в пространстве: центр, оси, размер, участок текстуры
function quads(list) {
  const p = [], u = [], ix = [];
  list.forEach((q, i) => {
    const a = q.ux.clone().multiplyScalar(q.w / 2), b = q.uy.clone().multiplyScalar(q.h / 2);
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const v = q.o.clone().addScaledVector(a, sx).addScaledVector(b, sy); p.push(v.x, v.y, v.z); }
    const [u0, v0, u1, v1] = q.uv; u.push(u0, v0, u1, v0, u1, v1, u0, v1); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}
const UVS = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// k: контраст, яркость, усиление тонких линий
export const itemMaterial = (t, k = [1.22, 1.0, 1]) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: t }, k: { value: new THREE.Vector3(...k) } }, vertexShader: UVS, fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform vec3 k;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(pow(c.rgb,vec3(k.x))*k.y,mix(c.a,smoothstep(0.,.6,c.a),k.z));' + TONE + '}' });
export const shadeMaterial = (t, o = .36) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: t } }, vertexShader: UVS, fragmentShader: `varying vec2 u;uniform sampler2D t;void main(){float a=texture2D(t,u,4.6).a;gl_FragColor=vec4(.10,.06,.03,a*${o.toFixed(2)});}` });

export function buildExtras({ scene, world, st, hallGroups, T, PRODUCTS, promos, guideTex, onGuide }) {
  const picks = [], flat = {}, up = new V3(0, 1, 0);
  const brass = new THREE.MeshStandardMaterial({ color: 0xb6977a, metalness: 1, roughness: .26, envMap: st.env, envMapIntensity: .6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b211a, metalness: .6, roughness: .42, envMap: st.env, envMapIntensity: .45 });
  const add = (g, m, parent = scene) => { const o = new THREE.Mesh(g, m); parent.add(o); return o; };

  /* стеклянные витрины: украшения парят перед светящейся стенкой и отбрасывают мягкую тень */
  const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { env: { value: st.cube } },
    vertexShader: 'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: 'varying vec3 vW,vN;uniform samplerCube env;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float f=.03+.62*pow(1.-max(dot(N,V),0.),3.);vec3 r=reflect(-V,N);vec3 c=vec3(1.,.95,.86)*(.3+.7*smoothstep(-.3,.7,r.y));float s=smoothstep(.25,.0,abs(fract((vW.y*.55+vW.x*.2+vW.z*.2))-.5))*.035;gl_FragColor=vec4(c*f+s,1.);' + TONE + '}' });
  const pickG = new THREE.PlaneGeometry(1, 1), pickM = new THREE.MeshBasicMaterial(), mats = {};
  for (const cs of world.cases) {
    const S = HALLS.find(q => q.id === cs.hall).sets[cs.side < 0 ? 0 : 1], tex = T['case_' + cs.hall], ux = new V3(...cs.ux), n = new V3(...cs.n), c = new V3(...cs.c), items = [], shades = [], G = hallGroups[cs.hall], C = S.cols, R = S.rows.length, sp = C === 5 ? .515 : .82, sz = C === 5 ? .49 : R > 1 ? .62 : .76;
    S.rows.forEach(([key, t], row) => { const ids = Object.keys(VAR).filter(q => q.startsWith(key + '~') && VAR[q].t === t); ids.forEach((id, col) => {
      const o = c.clone().addScaledVector(ux, (col - (C - 1) / 2) * sp).addScaledVector(n, .105), [cx, cy] = VAR[id].cell, uv = [cx / 5, 1 - (cy + 1) / 4, (cx + 1) / 5, 1 - cy / 4]; o.y = R > 1 ? (row ? 1.325 : 1.975) : 1.66;
      items.push({ o, ux, uy: up, w: sz, h: sz, uv }); const s = o.clone().addScaledVector(n, -.072).addScaledVector(ux, .006); s.y -= .02; shades.push({ o: s, ux, uy: up, w: sz, h: sz, uv });
      const pick = new THREE.Mesh(pickG, pickM); pick.position.copy(o); pick.scale.setScalar(sz * 1.05); pick.lookAt(o.clone().add(n)); pick.updateMatrixWorld(); pick.userData.flat = id; picks.push(pick); flat[id] = { key, id, t, hall: cs.hall, pos: o, n, h: sz };
    }); });
    const m = mats[cs.hall] ||= [itemMaterial(tex, [1.06, 1.05, 0]), shadeMaterial(tex, .34)];
    add(quads(shades), m[1], G).renderOrder = 1; add(quads(items), m[0], G).renderOrder = 2;
    const gl = add(new THREE.PlaneGeometry(cs.w, cs.y1 - cs.y0), glass, G); gl.position.copy(c).addScaledVector(n, cs.dep - .012); gl.position.y = (cs.y0 + cs.y1) / 2; gl.lookAt(gl.position.clone().add(n)); gl.renderOrder = 3;
  }

  /* экраны консультантов */
  const screen = new THREE.MeshBasicMaterial({ map: guideTex, color: new THREE.Color(1.3, 1.26, 1.18) });
  for (const k of world.kiosks) {
    const g = new THREE.Group(); g.position.set(k.x, 0, k.z); g.rotation.y = k.ry; hallGroups[k.hall].add(g);
    add(new THREE.CylinderGeometry(.21, .23, .03, 48), brass, g).position.y = .015; add(new THREE.CylinderGeometry(.017, .017, .9, 12), brass, g).position.y = .48;
    add(new THREE.BoxGeometry(.7, 1.2, .045), dark, g).position.y = 1.5; add(new THREE.PlaneGeometry(.62, 1.12), screen, g).position.set(0, 1.5, .024);
    const b = add(new THREE.CircleGeometry(.36, 32), new THREE.MeshBasicMaterial({ color: 0x1a0f07, transparent: true, opacity: .22, depthWrite: false }), g); b.rotation.x = -Math.PI / 2; b.position.y = .006;
    const pick = new THREE.Mesh(new THREE.BoxGeometry(.8, 2.15, .3), pickM); pick.position.set(k.x, 1.08, k.z); pick.rotation.y = k.ry; pick.updateMatrixWorld(); pick.userData.act = () => onGuide(k.hall); picks.push(pick);
  }

  /* афиши акций в нефе */
  world.banners.forEach((b, i) => {
    const pr = promos[i]; if (!pr) return; const g = new THREE.Group(); g.position.set(b.x, b.y + b.h / 2, b.z); g.rotation.y = b.side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(g);
    const face = add(new THREE.PlaneGeometry(b.w, b.h), new THREE.MeshBasicMaterial({ map: pr.tex, color: new THREE.Color(1.22, 1.2, 1.14) }), g); face.position.z = .03; face.userData.act = pr.act; g.updateMatrixWorld(true); picks.push(face);
    const f = .04; for (const [x, y, w, h] of [[0, b.h / 2 + f / 2, b.w + f * 2, f], [0, -b.h / 2 - f / 2, b.w + f * 2, f], [-b.w / 2 - f / 2, 0, f, b.h], [b.w / 2 + f / 2, 0, f, b.h]]) add(new THREE.BoxGeometry(w, h, .06), brass, g).position.set(x, y, .03);
  });

  /* светильники: точки на потолке и подвесные шары */
  const cans = world.lights.filter(l => l.p[1] > 4.4), M = new THREE.Matrix4();
  const can = new THREE.InstancedMesh(new THREE.CylinderGeometry(.055, .062, .1, 16), dark, cans.length), dg = new THREE.CircleGeometry(.04, 20); dg.rotateX(Math.PI / 2);
  const dot = new THREE.InstancedMesh(dg, new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 5.4, 3.6) }), cans.length);
  cans.forEach((l, i) => { const y = (Math.abs(l.p[0]) < NAVE.x ? NAVE.h : HALL.h) - .05; can.setMatrixAt(i, M.makeTranslation(l.p[0], y, l.p[2])); dot.setMatrixAt(i, M.makeTranslation(l.p[0], y - .052, l.p[2])); });
  can.frustumCulled = dot.frustumCulled = false; scene.add(can, dot);
  const L = world.lamps, globe = new THREE.InstancedMesh(new THREE.SphereGeometry(.12, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 1.95, 1.3) }), L.length);
  const cord = new THREE.InstancedMesh(new THREE.CylinderGeometry(.005, .005, 1, 6), dark, L.length), cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .05, .07, 16), brass, L.length);
  L.forEach(([x, y, z], i) => { globe.setMatrixAt(i, M.makeTranslation(x, y, z)); cap.setMatrixAt(i, M.makeTranslation(x, y + .14, z)); const len = NAVE.h - y - .17; cord.setMatrixAt(i, M.makeScale(1, len, 1).setPosition(x, y + .17 + len / 2, z)); });
  globe.frustumCulled = cord.frustumCulled = cap.frustumCulled = false; scene.add(globe, cord, cap);

  /* латунь: контур арок и плинтус в нефе */
  const R = 2.2, arc = [[-R, 0]]; for (let i = 0; i <= 40; i++) { const a = Math.PI - Math.PI * i / 40; arc.push([R * Math.cos(a), 2.3 + R * Math.sin(a)]); } arc.push([R, 0]);
  for (const h of HALLS) { const path = new THREE.CurvePath(), pts = arc.map(p => new V3(h.side * (NAVE.x - .014), p[1], h.z + p[0])); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i])); add(new THREE.TubeGeometry(path, 140, .024, 8), brass); }
  for (const s of [-1, 1]) for (const [a, b] of [[NAVE.z0, -2.8], [-7.2, -13.8], [-18.2, -24.8], [-29.2, NAVE.z1]]) add(new THREE.BoxGeometry(.016, .07, a - b), brass).position.set(s * (NAVE.x - .008), .035, (a + b) / 2);

  /* жемчужины на воде бассейнов: покачиваются, вечером светятся */
  const PN = 13, pearls = [], pm = new THREE.MeshStandardMaterial({ color: 0xfff4e6, metalness: .25, roughness: .2, envMap: st.env, envMapIntensity: 1.1, emissive: new THREE.Color(1, .8, .58), emissiveIntensity: .04 });
  const pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), pm, PN * POOLS.length), gq = new THREE.PlaneGeometry(1, 1); gq.rotateX(-Math.PI / 2);
  const gm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: .1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.8,.55)*k*pow(max(1.-length(u),0.),2.2),1.);' + TONE + '}' });
  const gMesh = new THREE.InstancedMesh(gq, gm, PN * POOLS.length); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  POOLS.forEach(([a, b, c, d]) => { for (let i = 0; i < PN; i++) pearls.push({ x: a + .24 + rnd() * (b - a - .48), z: c + .3 + rnd() * (d - c - .6), r: .034 + rnd() * .05, ph: rnd() * 6.28, sp: .25 + rnd() * .35, ax: .05 + rnd() * .09 }); });
  pMesh.frustumCulled = gMesh.frustumCulled = false; gMesh.renderOrder = 4; scene.add(pMesh, gMesh);
  const tick = t => { pearls.forEach((p, i) => { const x = p.x + Math.sin(t * p.sp * .5 + p.ph) * p.ax, z = p.z + Math.cos(t * p.sp * .37 + p.ph * 1.7) * p.ax * 1.6, y = -.07 + p.r * .45 + Math.sin(t * p.sp * 1.6 + p.ph) * .008; M.makeScale(p.r, p.r, p.r).setPosition(x, y, z); pMesh.setMatrixAt(i, M); const g = p.r * 9; M.makeScale(g, 1, g).setPosition(x, -.06, z); gMesh.setMatrixAt(i, M); }); pMesh.instanceMatrix.needsUpdate = gMesh.instanceMatrix.needsUpdate = true; };
  /* дельфины в океане за выходом: силуэты по очереди выпрыгивают из воды */
  const DP = [[1.25, .02], [.95, .16], [.6, .26], [.1, .32], [-.05, .34], [-.32, .62], [-.4, .3], [-.95, .1], [-1.36, .3], [-1.2, .02], [-1.4, -.22], [-.95, -.05], [-.2, -.22], [.3, -.2], [.2, -.48], [.5, -.2], [.8, -.13], [1.05, -.05]], dsh = new THREE.Shape(); dsh.moveTo(...DP[0]); DP.slice(1).forEach(q => dsh.lineTo(...q)); dsh.closePath();
  const dolG = new THREE.ExtrudeGeometry(dsh, { depth: .3, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 2 }); dolG.translate(0, 0, -.15);
  const dolM = new THREE.MeshBasicMaterial({ color: 0x39434d }), SEA = NAVE.z1 - 52, dol = [{ T: 12, o: 0, x: -8, d: 1 }, { T: 12, o: 1.15, x: -13.2, d: 1 }, { T: 19, o: 7, x: 9, d: -1 }].map(c => { const m = new THREE.Mesh(dolG, dolM); m.scale.setScalar(1.35); m.visible = false; scene.add(m); return { ...c, m }; });
  const pearlTick = tick, tick2 = t => { pearlTick(t); for (const c of dol) { const u = ((t + c.o) % c.T) / 1.8; if (u > 1) { c.m.visible = false; continue; } c.m.visible = true; c.m.position.set(c.x + c.d * u * 6.5, -1.3 + 3 * Math.sin(Math.PI * u), SEA); c.m.rotation.set(0, c.d > 0 ? 0 : Math.PI, 0); c.m.rotateZ(Math.atan2(3 * Math.PI * Math.cos(Math.PI * u), 6.5)); } };
  tick(0); const setNight = on => { pm.emissiveIntensity = on ? 1.5 : .04; gm.uniforms.k.value = on ? .85 : .1; dolM.color.set(on ? 0x05080e : 0x39434d); };
  return { picks, flat, tick: tick2, setNight, glass, brass };
}
