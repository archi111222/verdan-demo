// Гостиная у океана и живые отражения: настоящие модели мебели, панорама интерьера для металла
import * as THREE from 'three';

// панорама настоящего зала для отражений в украшениях и латуни (Royal Esplanade, Poly Haven, CC0)
export async function realEnv(R, url, gain = 1) {
  const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
  const t = await new Promise((ok, no) => new RGBELoader().setDataType(THREE.FloatType).load(url, ok, undefined, no));
  { const d = t.image.data, n = t.image.width * t.image.height, st = d.length / n; for (let i = 0; i < d.length; i += st) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; for (let k = 0; k < 3; k++) d[i + k] = (l + (d[i + k] - l) * .45) * gain; } }
  t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(R), env = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); return env;
}

// диван и кресла (Wayfair, библиотека образцов Khronos). Освещаются снимком самой комнаты, поэтому меняются вместе с днём и вечером
export async function buildLounge({ scene, R, lounge }) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const L = new GLTFLoader(), load = u => new Promise((ok, no) => L.load(u, ok, undefined, no));
  const [sofa, chair] = await Promise.all([load('models/sofa.glb'), load('models/chair.glb')]);
  const variant = async (g, word) => {
    const ext = g.parser.json.extensions?.KHR_materials_variants, i = ext ? ext.variants.findIndex(q => q.name.toLowerCase().includes(word)) : -1; if (i < 0) return; const jobs = [];
    g.scene.traverse(o => { const m = o.isMesh && o.userData.gltfExtensions?.KHR_materials_variants?.mappings?.find(q => q.variants.includes(i)); if (m) jobs.push(g.parser.getDependency('material', m.material).then(mm => { o.material = mm; })); }); await Promise.all(jobs);
  };
  await variant(chair, 'peacock'); await variant(sofa, 'champagne');
  const group = new THREE.Group(), mats = new Set(), clean = root => { const kill = []; root.traverse(o => { if (o.isLight) kill.push(o); if (o.isMesh) mats.add(o.material); }); kill.forEach(o => o.removeFromParent()); return root; };
  const put = (o, p) => { o.position.set(p.x, 0, p.z); o.rotation.y = p.ry; group.add(o); return o; };
  put(clean(sofa.scene), lounge.sofa); clean(chair.scene); lounge.chairs.forEach((c, i) => put(i ? chair.scene.clone() : chair.scene, c)); scene.add(group);
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(.1, 400, rt), pm = new THREE.PMREMGenerator(R); let env = null;
  const refresh = () => {
    const ac = R.autoClear, target = R.getRenderTarget(); group.visible = false; R.autoClear = true; cc.position.set(0, 1.3, lounge.table[1]); cc.update(R, scene); R.autoClear = ac; R.setRenderTarget(target); group.visible = true;
    const e = pm.fromCubemap(rt.texture).texture; env?.dispose(); env = e; for (const m of mats) { m.envMap = env; m.envMapIntensity = 2.1; m.needsUpdate = true; }
  };
  refresh(); return { group, refresh };
}
