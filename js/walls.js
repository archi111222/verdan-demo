// Баннеры на стенах: живые видео, фото на модели и предметные кадры. Их можно убрать кнопкой; в сценке «на себе» модель сменяется покупательницей
import * as THREE from 'three';
import { NAVE, HALL, HALLS } from './world.js';

const TONE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// что висит: в галерее крупные кадры, в залах по одному на боковых стенах. c — кусок кадра [x0, y0, x1, y1], если нужен крупный план
const NAVE_SET = [[-1, .55, 'spire'], [1, .55, 'tower'], [-1, -10.5, 'sunrise'], [1, -10.5, 'steps'], [-1, -21.5, 'day'], [1, -21.5, 'eve']];
const HALL_SET = {
  rings: [{ s: 'about', k: 'grand' }, { m: 'spire', k: 'spire', c: [.02, .02, .66, .66] }], earrings: [{ s: 'ears', k: 'orbit' }, { m: 'tower', k: 'tower', c: [.34, .22, .98, .86] }],
  necklaces: [{ s: 'neck', k: 'sunrise' }, { m: 'sunrise', k: 'sunrise', c: [.17, 0, .87, .70] }], bracelets: [{ s: 'brac', k: 'broadway' }, { m: 'steps', k: 'steps', c: [.30, .06, .98, .74] }],
  brooches: [{ s: 'broo', k: 'star' }, { s: 'cuff', k: 'club' }], high: [{ s: 'high', k: 'manhattan', w: 2.7, h: 2.025 }, { m: 'eve', k: 'sunrise', c: [.02, 0, .442, 1] }]
};
const ITEM = { day: 'tower', eve: 'sunrise' };
// где вместо фото идёт видео: без звука и по кругу. Пока файл не загрузился, висит фото
const LIVE = { spire: 'ring', tower: 'ear', day: 'day', eve: 'gold' };

export function buildBanners({ scene, hallGroups, brass, tex, onPick }) {
  const all = [], picks = [], root = new THREE.Group(); scene.add(root);
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  function hang(parent, { x, y, z, ry, w, h, a, me, key, vid, c = [0, 0, 1, 1] }) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const mat = new THREE.ShaderMaterial({ uniforms: { a: { value: tex[a] }, b: { value: black }, k: { value: 0 }, v: { value: 0 }, g: { value: .72 }, c: { value: new THREE.Vector4(...c) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec2 u;uniform sampler2D a,b;uniform float k,g,v;uniform vec4 c;vec3 lin(vec3 p){return mix(p/12.92,pow((p+.055)/1.055,vec3(2.4)),step(.04045,p));}void main(){vec2 q=mix(c.xy,c.zw,u);float e=k*1.06-.03,m=1.-smoothstep(e-.004,e+.004,u.x),on=step(.001,k)*step(k,.999);vec3 A=texture2D(a,q).rgb;if(v>.5)A=lin(A);vec3 p=mix(A,texture2D(b,q).rgb,k>=.999?1.:m*step(.001,k));p+=vec3(1.,.86,.62)*on*(exp(-abs(u.x-e)*42.)*.9+exp(-abs(u.x-e)*260.)*2.);gl_FragColor=vec4(p*g,1.);' + TONE + '}' });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); face.position.z = .035; face.userData.act = () => onPick(key); g.add(face);
    const f = .035; for (const [px, py, bw, bh] of [[0, h / 2 + f / 2, w + f * 2, f], [0, -h / 2 - f / 2, w + f * 2, f], [-w / 2 - f / 2, 0, f, h], [w / 2 + f / 2, 0, f, h]]) { const q = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, .06), brass); q.position.set(px, py, .03); g.add(q); }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w + .5, h + .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: new THREE.Vector2(w, h) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec2 s;void main(){vec2 d=abs(u)*(s+.5)*.5-s*.5+vec2(.02);float l=length(max(d,0.))/.23;gl_FragColor=vec4(.10,.06,.03,.34*pow(max(1.-l,0.),2.));}' })); sh.position.set(.02, -.05, .004); g.add(sh);   // мягкая тень на стене
    g.updateMatrixWorld(true); picks.push(face); all.push({ g, mat, me, vid, t: -1, d: 0, at: g.getWorldPosition(new THREE.Vector3()) });
  }
  for (const [s, z, n] of NAVE_SET) { const wide = n === 'day' || n === 'eve', w = wide ? 3.7 : 1.95, h = wide ? 3.7 / 1.777 : 2.6; hang(root, { x: s * (NAVE.x - .004), y: wide ? 2.15 : 2.2, z, ry: -s * Math.PI / 2, w, h, a: 'm_' + n, me: 'me_' + n, key: ITEM[n] || n, vid: LIVE[n] }); }
  for (const H of HALLS) (HALL_SET[H.id] || []).forEach((o, i) => { const sd = i ? 1 : -1, w = o.w || 1.65, h = o.h || w / .75; hang(hallGroups[H.id], { x: H.side * (NAVE.x + HALL.t + 5), y: 2.12, z: H.z + sd * (HALL.w / 2 - .004), ry: sd < 0 ? 0 : Math.PI, w, h, a: o.s ? 's_' + o.s : 'm_' + o.m, me: o.m && 'me_' + o.m, key: o.k, c: o.c && [o.c[0], 1 - o.c[3], o.c[2], 1 - o.c[1]] }); });
  let on = true, dir = 0, look = 0;
  return {
    all, picks,
    visible(v) { on = v; for (const b of all) b.g.visible = v; }, get on() { return on; },
    night(v) { for (const b of all) b.mat.uniforms.g.value = v ? .5 : .72; },
    // смена модели на покупательницу: ближние к зрителю начинают первыми
    swap(me, T, x, z) { dir = me ? 1 : -1; const p = new THREE.Vector3(); for (const b of all) { if (!b.me) continue; if (T) b.mat.uniforms.b.value = T[b.me]; b.g.getWorldPosition(p); b.d = Math.min(.9, Math.hypot(p.x - x, p.z - z) * .06); b.t = 0; } },
    // видео подгружаются после открытия зала, ближние к входу первыми
    async live() {
      for (const b of all) {
        if (!b.vid) continue;
        try {
          const v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); const r = await fetch('video/' + b.vid + '.mp4'); if (!r.ok) continue;
          const ready = new Promise((ok, no) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', no, { once: true }); setTimeout(no, 15000); }); v.src = URL.createObjectURL(await r.blob()); v.load(); await ready;
          const t = new THREE.VideoTexture(v); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; b.v = v; b.mat.uniforms.a.value = t; b.mat.uniforms.v.value = 1;
        } catch { }
      }
    },
    // идут только видео рядом с посетителем, дальние стоят на паузе
    watch(dt, x, z) { if ((look -= dt) > 0) return; look = .3; for (const b of all) { if (!b.v) continue; const go = on && b.mat.uniforms.k.value < 1 && Math.hypot(b.at.x - x, b.at.z - z) < 15; if (go && b.v.paused) b.v.play().catch(() => { }); else if (!go && !b.v.paused) b.v.pause(); } },
    tick(dt) { if (!dir) return; let live = false; for (const b of all) { if (!b.me || b.t < 0) continue; b.t += dt; const q = Math.min(1, Math.max(0, (b.t - b.d) / 1.5)), e = q * q * (3 - 2 * q); b.mat.uniforms.k.value = dir > 0 ? e : 1 - e; if (q < 1) live = true; else b.t = -1; } if (!live) dir = 0; }
  };
}
