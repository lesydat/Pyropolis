// Nạp mô hình súng thật (CC0) từ assets/gun
import * as THREE from 'three';
import { patch } from './gfx.js';
import { pack } from './pack.js';
export const GUNS = {}; const IDS = ['glock', 'usp', 'p228', 'doppia', 'toro', 'fiveseven', 'm3', 'xm', 'mac10', 'tmp', 'calabrone', 'ump', 'p90', 'galil', 'famas', 'lupo', 'falco', 'sg552', 'aug', 'scout', 'aquila', 'g3', 'sg550', 'martello', 'mazza', 'he'];
const FINE = { 5: 3, 12: 7, 14: 5, 16: 4 }; // vân bề mặt thu nhỏ theo cỡ súng (gỗ, thép, nhựa nhám, nhựa bóng)
// lưới nén của các súng tự dựng (tools/models/gunkit.py): vị trí int16, pháp tuyến int8, màu + lớp; uv suy từ vị trí
function small(j, b, p) {
  const n = p.nv, g = new THREE.BufferGeometry(); let o = p.o; const V = new Int16Array(b, o, n * 3), P = new Float32Array(n * 3), U = new Float32Array(n * 2); o += n * 6; o += (4 - (o - p.o) % 4) % 4; const N = new Int8Array(b, o, n * 4); o += n * 4; let D = new Uint8Array(b, o, n * 4); o += n * 4; if (j.g) { const q = D; D = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) D[i] = i % 4 === 3 ? q[i] : q[i] * q[i] * (200 / 65025); } // màu lưu theo căn bậc hai để sắc tối không bị vỡ mức
  for (let i = 0; i < n; i++) { const x = (P[i * 3] = V[i * 3] * j.sc), y = (P[i * 3 + 1] = V[i * 3 + 1] * j.sc), z = (P[i * 3 + 2] = V[i * 3 + 2] * j.sc), a = Math.abs(N[i * 4]), c = Math.abs(N[i * 4 + 1]), d = Math.abs(N[i * 4 + 2]); if (c > a && c > d) { U[i * 2] = x; U[i * 2 + 1] = z; } else if (a > d) { U[i * 2] = z; U[i * 2 + 1] = y; } else { U[i * 2] = x; U[i * 2 + 1] = y; } if (j.g) { const s = FINE[D[i * 4 + 3]] || 1; U[i * 2] *= s; U[i * 2 + 1] *= s; } }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aUv', new THREE.BufferAttribute(U, 2)); g.setAttribute('aData', new THREE.BufferAttribute(D, 4)); g.setIndex(new THREE.BufferAttribute(p.s ? new Uint16Array(b, o, p.ni) : new Uint32Array(b, o, p.ni), 1)); return g;
}
// gộp nhiều phần lưới nén thành một (cho người khác cầm, súng rơi, khối đặc)
export function mergeParts(L) {
  if (L.length === 1) return L[0]; const g = new THREE.BufferGeometry(), nv = L.reduce((s, q) => s + q.attributes.position.count, 0), I = new Uint32Array(L.reduce((s, q) => s + q.index.count, 0));
  for (const k of ['position', 'normal', 'aUv', 'aData']) { const a = L[0].attributes[k], r = new a.array.constructor(nv * a.itemSize); let o = 0; for (const q of L) { r.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(r, a.itemSize, a.normalized)); }
  let o = 0, v = 0; for (const q of L) { const a = q.index.array; for (let i = 0; i < a.length; i++) I[o + i] = a[i] + v; o += a.length; v += q.attributes.position.count; } g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
export async function loadGuns(step) {
  const P = await pack('assets/gun/meshes.json'), tl = new THREE.TextureLoader(); let k = 0; await Promise.all(IDS.map(async (id) => {
    const { j, b } = P[id]; const g = (GUNS[id] = { j }); for (const r in j.parts) { if (j.q) { g[r] = small(j, b, j.parts[r]); continue; } const p = j.parts[r], q = new THREE.BufferGeometry(); let o = p.o; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 3), 3)); o += p.nv * 12; q.setAttribute(j.tex ? 'uv' : 'aUv', new THREE.BufferAttribute(new Float32Array(b, o, p.nv * 2), 2)); o += p.nv * 8; if (!j.tex) { q.setAttribute('aData', new THREE.BufferAttribute(new Uint8Array(b, o, p.nv * 4), 4)); o += p.nv * 4; } q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, p.ni), 1)); g[r] = q; }
    if (j.tex) { const [m, n, o] = await Promise.all(['c', 'n', 'm'].map((x) => tl.loadAsync(`assets/gun/${id}_${x}.webp`))); m.colorSpace = THREE.SRGBColorSpace; for (const t of [m, n, o]) { t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; } const mk = (v) => patch(new THREE.MeshStandardMaterial({ map: m, normalMap: n, roughnessMap: o, metalnessMap: o, roughness: 1, metalness: 1 }), 'plain', { key: 'gun' + (v ? 'v' : ''), view: v }); g.mat = mk(false); g.vmat = mk(true); } step && (await step(++k / IDS.length));
  })); { const g = GUNS.lupo.body, p = g.attributes.position, I = g.index.array, K = [], q = (i) => p.getX(i) > -0.0124 && p.getX(i) < 0.0136 && p.getY(i) > -0.032 && p.getY(i) < 0.0295 && p.getZ(i) > -0.1865 && p.getZ(i) < -0.109; for (let i = 0; i < I.length; i += 3) if (!(q(I[i]) && q(I[i + 1]) && q(I[i + 2]))) K.push(I[i], I[i + 1], I[i + 2]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(K), 1)); } // mẫu AK: bỏ mảnh băng cũ dính trong thân
  for (const id of IDS) { const X = P[id + '_x']; if (X) for (const r in X.j.parts) { GUNS[id][r] = small(X.j, X.b, X.j.parts[r]); GUNS[id][r].userData.prop = 1; } } // phần tự dựng ghép vào mẫu có sẵn (băng đạn AK)
}
