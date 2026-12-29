// Đồ vật quét thật của Poly Haven (CC0), thay cho hình khối dựng tay
import * as THREE from 'three';
import { patch } from './gfx.js';
import { pack } from './pack.js';
import { T } from './items.js';
export const PROPS = {};
export async function loadProps() {
  const idx = await pack('assets/prop/meshes.json'), tl = new THREE.TextureLoader(); await Promise.all(Object.entries(idx).map(async ([k, { j, b }]) => {
    const [c, n, m] = await Promise.all(['c', 'n', 'm'].map((x) => tl.loadAsync(`assets/prop/${k}_${x}.webp`))); c.colorSpace = THREE.SRGBColorSpace; for (const t of [c, n, m]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; } const g = new THREE.BufferGeometry(), v = j.nv; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 0, v * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, v * 12, v * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, v * 24, v * 2), 2)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, v * 32, j.ni), 1));
    PROPS[k] = { geo: () => g.clone(), mat: patch(new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, alphaTest: j.a ? 0.45 : 0, side: j.a ? THREE.DoubleSide : THREE.FrontSide }), 'plain', { key: 'prop3' + (j.a ? 'a' : '') }) }; if (T[k]) { T[k].h = j.h; }
  }));
}
