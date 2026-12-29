// Nạp mô hình súng thật (CC0) từ assets/gun
import * as THREE from 'three';
import { patch } from './gfx.js';
import { pack } from './pack.js';
export const GUNS = {}; const IDS = ['glock', 'usp', 'p228', 'doppia', 'toro', 'fiveseven', 'm3', 'xm', 'mac10', 'tmp', 'calabrone', 'ump', 'p90', 'galil', 'famas', 'lupo', 'falco', 'sg552', 'aug', 'scout', 'aquila', 'g3', 'sg550', 'martello', 'mazza', 'he'];
// lưới nén của các súng tự dựng (tools/models/gunkit.py): vị trí int16, pháp tuyến int8, màu + lớp; uv suy từ vị trí
function small(j, b, p) {
  const n = p.nv, g = new THREE.BufferGeometry(); let o = p.o; const V = new Int16Array(b, o, n * 3), P = new Float32Array(n * 3), U = new Float32Array(n * 2); o += n * 6; o += (4 - (o - p.o) % 4) % 4; const N = new Int8Array(b, o, n * 4); o += n * 4; const D = new Uint8Array(b, o, n * 4); o += n * 4;
  for (let i = 0; i < n; i++) { const x = (P[i * 3] = V[i * 3] * j.sc), y = (P[i * 3 + 1] = V[i * 3 + 1] * j.sc), z = (P[i * 3 + 2] = V[i * 3 + 2] * j.sc), a = Math.abs(N[i * 4]), c = Math.abs(N[i * 4 + 1]), d = Math.abs(N[i * 4 + 2]); if (c > a && c > d) { U[i * 2] = x; U[i * 2 + 1] = z; } else if (a > d) { U[i * 2] = z; U[i * 2 + 1] = y; } else { U[i * 2] = x; U[i * 2 + 1] = y; } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aData', new THREE.BufferAttribute(D, 4)); g.setIndex(new THREE.BufferAttribute(p.s ? new Uint16Array(b, o, p.ni) : new Uint32Array(b, o, p.ni), 1)); return g;
}
export async function loadGuns(step) {
  const P = await pack('assets/gun/meshes.json'), tl = new THREE.TextureLoader(); let k = 0; await Promise.all(IDS.map(async (id) => {
    const { j, b } = P[id]; const g = (GUNS[id] = { j }); for (const r in j.parts) { if (j.q) { g[r] = small(j, b, j.parts[r]); continue; } const p = j.parts[r], q = new THREE.BufferGeometry(); let o = p.o; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute(j.tex ? 'uv' : 'aUv', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 2), 2)); o += p.nv * 8; if (!j.tex) { q.setAttribute('aData', new THREE.BufferAttribute(new Uint8Array(b, o, p.nv * 4), 4)); o += p.nv * 4; } q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, p.ni), 1)); g[r] = q; }
    if (j.tex) { const [m, n, o] = await Promise.all(['c', 'n', 'm'].map((x) => tl.loadAsync(`assets/gun/${id}_${x}.webp`))); m.colorSpace = THREE.SRGBColorSpace; for (const t of [m, n, o]) { t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; } const mk = (v) => patch(new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: o, metalnessMap: o, roughness: 1, metalness: 1 }), 'plain', { key: 'gun' + (v ? 'v' : ''), view: v }); g.mat = mk(false); g.vmat = mk(true); } step && (await step(++k / IDS.length));
  }));
}
