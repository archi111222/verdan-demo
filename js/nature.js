// Небо, океан, вода в бассейнах, растения
import * as THREE from 'three';
import { SUN, POOLS, NAVE } from './world.js';
export const NIGHT = { value: 0 };     // 0 день, 1 вечер
export const SKY = `
  float ss(float a,float b,float x){return smoothstep(a,b,x);}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
  vec3 skyBase(vec3 d,vec3 S){float y=max(d.y,0.),sw=max(dot(d,S),0.);
    vec3 c=mix(vec3(1.15,.62,.36),vec3(.62,.50,.52),ss(0.,.22,y));c=mix(c,vec3(.24,.34,.56),ss(.1,.75,y));
    c*=.72+.28*(dot(d,S)*.5+.5);return c+vec3(1.,.5,.2)*pow(sw,8.)*.9+vec3(1.,.7,.4)*pow(sw,60.)*1.6;}`;
export function sky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { S: { value: SUN }, t: { value: 0 }, uN: NIGHT },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 S;uniform float t;uniform float uN;${SKY}
      void main(){vec3 D=normalize(d);vec3 c=skyBase(D,S);float sw=max(dot(D,S),0.);
        if(D.y>.0){vec2 q=D.xz/(D.y+.10);float w=ss(.02,.16,D.y);
          float a=fb(q*vec2(.55,1.5)+vec2(t*.004,0.)),b=fb(q*vec2(1.3,3.6)+7.+vec2(t*.007,0.));float k=ss(.50,.80,a*.72+b*.38)*w;
          vec3 lit=mix(vec3(.55,.42,.50),vec3(1.7,.86,.50),ss(-.2,1.,dot(D,S)))*(1.-.55*ss(.2,.9,D.y));c=mix(c,lit,k*.62);}
        float g=acos(min(1.,sw));c+=(vec3(14.,9.2,4.6)*(1.-ss(.0165,.0195,g))+vec3(1.,.62,.3)*exp(-g*14.)*.9)*(1.-uN*.93);
        gl_FragColor=vec4(pow(min(max(c,0.),vec3(mix(1000.,2.6,uN))),vec3(1.12))*.52*mix(vec3(1.),vec3(.035,.055,.12),uN),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
export function sea() {
  const g = new THREE.PlaneGeometry(1600, 1200, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, -.92, NAVE.z1 - 5.6 - 600);
  const m = new THREE.ShaderMaterial({
    uniforms: { S: { value: SUN }, t: { value: 0 }, uN: NIGHT },
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;uniform vec3 S;uniform float t;uniform float uN;${SKY}
      vec2 wave(vec2 p,float k){vec2 g=vec2(0.);float a=1.;for(int i=0;i<6;i++){float f=float(i),an=f*1.3+.35;vec2 d=vec2(sin(an*1.7)*.75,cos(an)*.6+.65);float q=dot(p,d)*k+t*(1.1+f*.32);float e=vn(p*k*.6+f*9.+t*.1);g+=a*d*cos(q+e*4.)*k;k*=1.72;a*=.52;}return g;}
      void main(){vec3 V=w-cameraPosition;float L=length(V);V/=L;float far=exp(-L*.012);
        vec2 g=wave(w.xz,.62)*.085*(.18+.82*far);g+=(vec2(fb(w.xz*2.6+t*.4),fb(w.zx*2.4-t*.35))-.48)*.42*exp(-L*.03);
        vec3 N=normalize(vec3(-g.x,1.,-g.y));float c=max(dot(-V,N),.0),F=.02+.98*pow(1.-c,5.);vec3 R=reflect(V,N);R.y=abs(R.y);
        vec3 deep=mix(vec3(.012,.055,.072),vec3(.05,.17,.18),exp(-L*.05));vec3 col=mix(deep*1.5,skyBase(R,S),clamp(F,0.,1.));
        float sp=pow(max(dot(R,S),0.),900.);float tw=.6+.8*vn(w.xz*3.1+t*1.7);col+=vec3(1.,.66,.34)*sp*13.*tw;col+=vec3(1.,.56,.26)*pow(max(dot(R,S),0.),70.)*.45;
        float sh=exp(-abs(w.z+${(-NAVE.z1 + 7.2).toFixed(1)}+.5*sin(w.x*.5+t*.4)+.5*sin(t*.55))*1.8)*ss(.42,.72,fb(w.xz*2.2+t*.25));col=mix(col,vec3(1.05,.86,.74),sh*.7);
        float hz=1.-exp(-L*.0024);col=mix(col,skyBase(normalize(vec3(V.x,.012,V.z)),S)*.97,hz*.8);gl_FragColor=vec4(pow(min(max(col,0.),vec3(mix(1000.,2.6,uN))),vec3(1.12))*.52*mix(vec3(1.),vec3(.035,.055,.12),uN),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  return new THREE.Mesh(g, m);
}
export function pools(refl) {
  const g = new THREE.Group(), m = new THREE.ShaderMaterial({
    transparent: true, uniforms: { ...refl, t: { value: 0 }, S: { value: SUN } },
    vertexShader: 'varying vec3 w;varying vec4 r;uniform mat4 tM;void main(){w=(modelMatrix*vec4(position,1.)).xyz;r=tM*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w;varying vec4 r;uniform sampler2D tR;uniform float t,on;uniform vec3 S;${SKY}
      void main(){vec2 p=w.xz;float e=.04;
        #define H(q) (sin(q.x*7.+t*.9+vn(q*2.5+t*.2)*5.)*.35+sin(q.y*5.+t*.7+vn(q*3.1-t*.17)*6.)*.4+vn(q*6.+t*.5)*.5)
        vec2 g=vec2(H((p+vec2(e,0.)))-H((p-vec2(e,0.))),H((p+vec2(0.,e)))-H((p-vec2(0.,e))))*.09;vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(w-cameraPosition);
        float F=.03+.97*pow(1.-max(dot(-V,N),0.),4.);vec3 R=reflect(V,N);R.y=abs(R.y);
        vec3 c=on>.5?texture2D(tR,r.xy/r.w+g*.32,.6).rgb:mix(vec3(.34,.27,.21),skyBase(R,S)*.55,ss(-.2,.6,-R.z)*(1.-ss(.1,.5,R.y)));
        c+=vec3(1.,.66,.34)*pow(max(dot(R,S),0.),500.)*5.;
        float ca=pow(vn(p*5.+t*.35)*vn(p*6.3-t*.3+4.)*2.2,2.);vec3 b=vec3(.03,.115,.125)+vec3(.35,.5,.42)*ca*.10;
        gl_FragColor=vec4(mix(b,c,F),mix(.62,1.,F));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  for (const [a, b, c, d] of POOLS) { const q = new THREE.PlaneGeometry(b - a, d - c); q.rotateX(-Math.PI / 2); q.translate((a + b) / 2, -.07, (c + d) / 2); g.add(new THREE.Mesh(q, m)); }
  g.material = m; return g;
}
/* ---------- растения ---------- */
const rand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function blade(out, base, dir, len, w, droop, twist, col, r, seg = 16) {      // длинный лист с прогибом
  const u = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(dir, u).normalize(), P = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = base.clone().addScaledVector(dir, len * t * (1 - .12 * t)).add(new THREE.Vector3(0, len * (.62 * t - droop * t * t), 0)); const k = w * Math.sin(Math.PI * Math.min(1, t * .94 + .06)) ** .75; const s = side.clone().applyAxisAngle(dir, twist * t); P.push([p.clone().addScaledVector(s, -k), p.clone().add(new THREE.Vector3(0, -k * .28, 0)), p.clone().addScaledVector(s, k), t]); }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 2; j++) { const a = P[i][j], b = P[i][j + 1], c = P[i + 1][j], d = P[i + 1][j + 1]; for (const [x, tt] of [[a, i], [b, i], [c, i + 1], [b, i], [d, i + 1], [c, i + 1]]) { out.pos.push(x.x, x.y, x.z); const s = col(tt / seg, j, r); out.col.push(...s); } }
}
const build = (o, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3)); return new THREE.Mesh(g, mat); };
export function plants(pots) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  pots.forEach(([x, z, y, k], n) => {
    const r = rand(91 + n * 37), o = { pos: [], col: [] }, N = 13;
    for (let i = 0; i < N; i++) { const a = i * 2.4 + r() * .6, up = r(), tone = .75 + r() * .5; blade(o, new THREE.Vector3(x, y - .05, z), new THREE.Vector3(Math.cos(a) * (.55 + .4 * up), 0, Math.sin(a) * (.55 + .4 * up)), 1.15 + r() * .75, .13 + r() * .06, .34 + .22 * up, r() - .5, (t, j) => { const l = (.18 + .82 * t) * tone * k * (j ? 1.15 : .74); return [.085 * l + .055 * t * t * k, .135 * l + .02 * t * k, .055 * l]; }); }
    g.add(build(o, mat));
  }); return g;
}
export function palms() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  [[-10.5, -40, 8.2, .9], [-13.5, -45, 9.6, 1.1], [11.6, -41, 7.6, -1], [15, -47, 10, -.8], [-19, -52, 9, .7], [21, -55, 10.5, -1.2]].forEach(([x, z, h, lean], n) => {
    const r = rand(17 + n * 71), o = { pos: [], col: [] }, dark = [.045, .042, .036]; const T = t => new THREE.Vector3(x + lean * 1.9 * t * t, -1.4 + h * t, z + .5 * t * t);
    for (let i = 0; i < 14; i++) { const a = T(i / 14), b = T((i + 1) / 14), ra = .2 - .08 * i / 14, rb = .2 - .08 * (i + 1) / 14; for (let k = 0; k < 7; k++) { const u = k / 7 * 6.283, w = (k + 1) / 7 * 6.283, q = [[a, ra, u], [a, ra, w], [b, rb, u], [a, ra, w], [b, rb, w], [b, rb, u]]; for (const [p, R, an] of q) { o.pos.push(p.x + R * Math.cos(an), p.y, p.z + R * Math.sin(an)); const s = 1 + .9 * Math.max(0, Math.cos(an) * -.2 - Math.sin(an)); o.col.push(dark[0] * s * 1.5, dark[1] * s * 1.2, dark[2] * s); } } }
    const top = T(1); for (let f = 0; f < 17; f++) { const a = f * 2.4 + r(), L = 2.9 + r() * 1.1, up = .15 + r() * .75, dr = .55 + r() * .5, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), sd = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); const C = t => top.clone().addScaledVector(d, L * t).add(new THREE.Vector3(0, L * (up * t - dr * t * t * 1.25), 0));
      for (let i = 2; i < 30; i++) { const t = i / 30, p = C(t), q = C(t + .022), l = .72 * Math.sin(Math.PI * (t * .86 + .1)) * (.9 + .2 * r()); for (const s of [-1, 1]) { const e = p.clone().addScaledVector(sd, s * l * .8).addScaledVector(d, l * .5).add(new THREE.Vector3(0, -l * .42, 0)); for (const v of [p, q, e]) { o.pos.push(v.x, v.y, v.z); const k = v === e ? 1.5 : .8; o.col.push(.05 * k, .058 * k, .035 * k); } } } }
    g.add(build(o, mat));
  }); return g;
}
