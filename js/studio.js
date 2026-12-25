// Студийный свет для металла и камней: светлые панели и тёмные флаги дают контраст серебра
import * as THREE from 'three';
export function studio(renderer, warm = 1) {
  const s = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m;
  };
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;void main(){float y=normalize(p).y;vec3 c=mix(vec3(.27,.255,.24),vec3(.42,.42,.44),smoothstep(-.6,.6,y));float a=atan(p.z,p.x);c*=mix(.10,1.,smoothstep(.02,.34,abs(y+.12+.10*sin(a*2.))));gl_FragColor=vec4(c,1.);}` }));
  s.add(room);
  box(9, 5, .2, 0, 11, 3, 0xffffff, 5.5); box(3, 9, .2, -10, 3, 6, 0xfff3e2, 6 * warm); box(2.2, 8, .2, 11, 2, 4, 0xeaf3ff, 5);
  box(5, 2.2, .2, 3, 5, 11, 0xffffff, 3.2); box(1.4, 7, .2, 6, 1, -10, 0xffdcb8, 6 * warm); box(1.4, 7, .2, -7, 2, -9, 0xffffff, 4.5);
  box(15, 10, .2, 0, 1.5, 14, 0xfff0d8, .95);      // мягкий свет от зрителя: плоские золотые пластины не проваливаются в темноту
  box(12, 5, .2, 0, -9, 6, 0xfffaf2, 2.0); box(3, 7, .2, -11, -2, -2, 0xffffff, 2.2);
  box(3, 9, .2, -5.2, 2, 10.5, 0x000000, 1); box(2.6, 9, .2, 8.6, 0, 8.4, 0x000000, 1); box(9, 1.6, .2, 0, 7.6, 8, 0x000000, 1);
  for (let i = 0; i < 26; i++) { const a = i * 2.399, y = 1 - i / 13, r = Math.sqrt(Math.max(0, 1 - y * y)); box(.55, .55, .1, 13 * r * Math.cos(a), 13 * y, 13 * r * Math.sin(a), i % 3 ? 0xffffff : 0xffe2bd, 13); }
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const t = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  new THREE.CubeCamera(.1, 50, rt).update(renderer, s);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(s, .012, .1, 50).texture; renderer.toneMapping = t;
  return { cube: rt.texture, env };
}
export function textures() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, ['rgba(190,225,235,.35)', 'rgba(245,205,215,.32)', 'rgba(255,255,255,.5)', 'rgba(205,215,240,.3)'][i % 4]); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate((i * 97) % 256, (i * 57) % 256); x.rotate(i); x.scale(1.2, .35); x.fillStyle = g; x.fillRect(-60, -60, 120, 120); x.restore(); }
  const nacre = new THREE.CanvasTexture(c); nacre.colorSpace = THREE.SRGBColorSpace; return { nacre };
}
