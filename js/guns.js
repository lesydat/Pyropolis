// Nạp mô hình súng thật (CC0) từ assets/gun
import * as THREE from 'three';
import { patch } from './gfx.js';
import { pack } from './pack.js';
export const GUNS = {}; const IDS = ['gufo', 'volpe', 'toro', 'zanzara', 'glock', 'm16', 'svd', 'benelli', 'mac10', 'g3', 'm3', 'cinghiale', 'lupo', 'falco', 'nibbio', 'mazza', 'he'];
export async function loadGuns(step) {
  const P = await pack('assets/gun/meshes.json'), tl = new THREE.TextureLoader(); let k = 0; await Promise.all(IDS.map(async (id) => {
    const { j, b } = P[id]; const g = (GUNS[id] = { j }); for (const r in j.parts) { const p = j.parts[r], q = new THREE.BufferGeometry(); let o = p.o; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute(j.tex ? 'uv' : 'aUv', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 2), 2)); o += p.nv * 8; if (!j.tex) { q.setAttribute('aData', new THREE.BufferAttribute(new Uint8Array(b, o, p.nv * 4), 4)); o += p.nv * 4; } q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, p.ni), 1)); g[r] = q; }
    if (j.tex) { const [m, n, o] = await Promise.all(['c', 'n', 'm'].map((x) => tl.loadAsync(`assets/gun/${id}_${x}.webp`))); m.colorSpace = THREE.SRGBColorSpace; for (const t of [m, n, o]) { t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; } const mk = (v) => patch(new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: o, metalnessMap: o, roughness: 1, metalness: 1 }), 'plain', { key: 'gun' + (v ? 'v' : ''), view: v }); g.mat = mk(false); g.vmat = mk(true); } step && (await step(++k / IDS.length));
  }));
}
