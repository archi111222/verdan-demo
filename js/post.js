// Постобработка кадра: свечение ярких мест, лучи заката, тональная кривая, виньетка и зерно
import * as THREE from 'three';

const VS = 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export function makePost(R, { levels = 5, msaa = 4 } = {}) {
  const tri = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))); tri.frustumCulled = false;
  const cam = new THREE.Camera(), mk = (fs, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, ...o });
  const down = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float first;
    void main(){ vec3 s=texture2D(t,u).rgb*.2; s+=(texture2D(t,u+px*vec2(-1.,-1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px).rgb)*.2;
      if(first>.5){ s=min(s,vec3(16.)); float l=max(s.r,max(s.g,s.b)); s*=smoothstep(.95,2.2,l); } gl_FragColor=vec4(s,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }, { toneMapped: false });
  const up = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 px;
    void main(){ vec3 s=texture2D(t,u+px*vec2(-.5,-.5)).rgb+texture2D(t,u+px*vec2(.5,-.5)).rgb+texture2D(t,u+px*vec2(-.5,.5)).rgb+texture2D(t,u+px*.5).rgb; gl_FragColor=vec4(s*.25,1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } }, { toneMapped: false, blending: THREE.AdditiveBlending, transparent: true });
  const ray = mk(`varying vec2 u;uniform sampler2D t;uniform vec2 sun;
    void main(){ vec2 d=(sun-u)/22.,p=u; vec3 g=vec3(0.); float w=1.; for(int i=0;i<22;i++){ p+=d; g+=texture2D(t,p).rgb*w; w*=.93; } gl_FragColor=vec4(g/22.,1.); }`, { t: { value: null }, sun: { value: new THREE.Vector2() } }, { toneMapped: false });
  const fin = mk(`varying vec2 u;uniform sampler2D t,b,r;uniform float kb,kr,time,vig;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+time)*43758.5453); }
    void main(){ vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*kb+texture2D(r,u).rgb*kr*vec3(1.,.82,.6); vec2 q=u-.5; c*=1.-vig*smoothstep(.25,.95,dot(q,q)*1.9);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 o=gl_FragColor.rgb; o=mix(o,o*o*(3.-2.*o),.16); float l=dot(o,vec3(.3,.59,.11)); o=mix(vec3(l),o,1.07); o+=(h(gl_FragCoord.xy)-.5)*.014; gl_FragColor=vec4(o,1.); }`,
    { t: { value: null }, b: { value: null }, r: { value: null }, kb: { value: .55 }, kr: { value: 0 }, time: { value: 0 }, vig: { value: .42 } });
  const P = { rt: null, on: true, bloom: .42, rays: 0, sun: new THREE.Vector2(.5, .5), mips: [], rayRT: null };
  const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  P.resize = (w, h) => {
    P.rt?.dispose(); P.mips.forEach(m => m.dispose()); P.rayRT?.dispose();
    P.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: msaa, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    P.mips = []; for (let i = 0; i < levels; i++) P.mips.push(new THREE.WebGLRenderTarget(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)), opt));
    P.rayRT = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), opt);
  };
  const pass = (m, target) => { tri.material = m; R.setRenderTarget(target); R.render(tri, cam); };
  P.render = time => {
    const M = P.mips; let src = P.rt;
    for (let i = 0; i < M.length; i++) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; pass(down, M[i]); src = M[i]; }
    if (P.rays > .003) { ray.uniforms.t.value = M[1].texture; ray.uniforms.sun.value.copy(P.sun); pass(ray, P.rayRT); }
    for (let i = M.length - 2; i >= 0; i--) { up.uniforms.t.value = M[i + 1].texture; up.uniforms.px.value.set(1 / M[i + 1].width, 1 / M[i + 1].height); pass(up, M[i]); }
    const f = fin.uniforms; f.t.value = P.rt.texture; f.b.value = M[0].texture; f.r.value = P.rayRT.texture; f.kb.value = P.bloom; f.kr.value = P.rays > .003 ? P.rays : 0; f.time.value = time % 10; pass(fin, null);
  };
  return P;
}
