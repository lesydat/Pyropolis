// Thế giới voxel 25 cm: lưới vật liệu, dựng mesh, bắn tia, phá hủy, kiểm tra liên kết kết cấu, thể tích ánh sáng
import * as THREE from 'three';
import { L } from './textures.js';
import { hash, clamp } from './util.js';
export const VS = 0.25, NX = 384, NY = 80, NZ = 384, CS = 32, CY = 20, NCX = 12, NCY = 4, NCZ = 12;
export const SX = 1, SZ = NX, SY = NX * NZ, NV = NX * NY * NZ;
export const M = { AIR: 0, CARVED: 1, BED: 2, OCHRE: 3, ROSE: 4, CREAM: 5, SAFF: 6, PEACH: 7, SAGE: 8, WHITE: 9, BRICK: 10, ASHLAR: 11, COBBLE: 12, PLANK: 13, BEAM: 14, MARBLE: 15, ROOF: 16, RUBBLE: 17, DIRT: 18, COTTO: 19, CHECK: 20, METAL: 21, FLAG: 22, TRAV: 23, VANG: 24, MOC: 25, XAM: 26, HONG: 27, KEM: 28, LAM: 29, ASPH: 30, HEX: 31, TON: 32, BATT: 33, NGOI: 34, SON: 35, TAU: 36, CUON: 37, GOX: 38, DAX: 39, THAN: 40, BETONG: 41, BTVO: 42, THEP: 43 };
const m = (l, t, inner, hp, pen, snd, deb) => ({ l, t, inner, hp, pen, snd, deb });
// inner: vật liệu lộ ra khi vỡ · hp: độ bền · pen: cản đạn trên mỗi voxel
export const MAT = [null, null,
  m(L.ASHLAR, [0.72, 0.7, 0.68], 2, Infinity, 99, 'stone', [0.5, 0.48, 0.44]),
  m(L.PLASTER, [0.86, 0.6, 0.31], 10, 34, 9, 'stone', [0.8, 0.6, 0.38]),
  m(L.PLASTER, [0.8, 0.43, 0.33], 10, 34, 9, 'stone', [0.75, 0.45, 0.36]),
  m(L.PLASTER, [0.93, 0.83, 0.65], 10, 34, 9, 'stone', [0.85, 0.77, 0.62]),
  m(L.PLASTER, [0.93, 0.7, 0.36], 10, 34, 9, 'stone', [0.85, 0.66, 0.38]),
  m(L.PLASTER, [0.91, 0.62, 0.45], 10, 34, 9, 'stone', [0.82, 0.6, 0.46]),
  m(L.PLASTER, [0.62, 0.66, 0.5], 10, 34, 9, 'stone', [0.62, 0.64, 0.5]),
  m(L.PLASTER, [0.93, 0.9, 0.83], 10, 34, 9, 'stone', [0.88, 0.85, 0.78]),
  m(L.BRICK, [1, 1, 1], 17, 52, 13, 'stone', [0.6, 0.34, 0.25]),
  m(L.ASHLAR, [1, 1, 1], 17, 85, 20, 'stone', [0.66, 0.62, 0.55]),
  m(L.COBBLE, [1, 1, 1], 18, 210, 40, 'stone', [0.4, 0.38, 0.35]),
  m(L.PLANK, [0.85, 0.8, 0.75], 13, 26, 4, 'wood', [0.55, 0.38, 0.22]),
  m(L.GRAIN, [0.5, 0.42, 0.36], 14, 60, 8, 'wood', [0.36, 0.24, 0.15]),
  m(L.MARBLE, [1, 0.99, 0.97], 17, 75, 18, 'stone', [0.88, 0.86, 0.82]),
  m(L.ROOF, [1, 0.92, 0.86], 10, 26, 7, 'stone', [0.7, 0.4, 0.27]),
  m(L.RUBBLE, [1, 1, 1], 17, 40, 9, 'stone', [0.55, 0.47, 0.4]),
  m(L.DIRT, [1, 1, 1], 18, 120, 30, 'dirt', [0.4, 0.31, 0.22]),
  m(L.COTTO, [0.86, 0.9, 0.92], 17, 60, 12, 'stone', [0.68, 0.42, 0.29]),
  m(L.CHECK, [1, 1, 1], 17, 75, 16, 'stone', [0.7, 0.68, 0.64]),
  m(L.METAL, [0.3, 0.31, 0.32], 21, 260, 30, 'metal', [0.3, 0.3, 0.32]),
  m(L.FLAG, [1, 0.97, 0.92], 18, 200, 40, 'stone', [0.55, 0.52, 0.47]),
  m(L.ASHLAR, [1.12, 1.09, 1.02], 17, 80, 18, 'stone', [0.75, 0.71, 0.63]),
  m(L.PLASTER, [0.9, 0.66, 0.24], 10, 34, 9, 'stone', [0.82, 0.62, 0.3]), // vôi vàng
  m(L.PLASTER, [0.52, 0.66, 0.56], 10, 34, 9, 'stone', [0.55, 0.64, 0.55]),
  m(L.PLASTER, [0.6, 0.6, 0.56], 10, 34, 9, 'stone', [0.58, 0.57, 0.53]),
  m(L.PLASTER, [0.82, 0.5, 0.42], 10, 34, 9, 'stone', [0.78, 0.5, 0.43]),
  m(L.PLASTER, [0.88, 0.8, 0.6], 10, 34, 9, 'stone', [0.82, 0.75, 0.58]),
  m(L.PLASTER, [0.5, 0.63, 0.7], 10, 34, 9, 'stone', [0.52, 0.62, 0.68]),
  m(L.ASPH, [1, 1, 1], 18, 210, 40, 'stone', [0.24, 0.24, 0.23]),
  m(L.HEX, [1, 1, 1], 18, 180, 36, 'stone', [0.55, 0.42, 0.36]),
  m(L.TON, [0.75, 0.8, 0.82], 32, 40, 6, 'metal', [0.5, 0.52, 0.54]),
  m(L.BATT, [0.8, 0.84, 0.86], 17, 60, 12, 'stone', [0.6, 0.32, 0.22]),
  m(L.NGOI, [1, 1, 1], 14, 26, 7, 'stone', [0.6, 0.33, 0.24]),
  m(L.GRAIN, [0.42, 0.075, 0.055], 14, 60, 8, 'wood', [0.6, 0.14, 0.09]), // gỗ sơn son
  m(L.TON, [0.3, 0.45, 0.38], 32, 60, 8, 'metal', [0.25, 0.36, 0.3]),
  m(L.CUON, [0.72, 0.78, 0.8], 37, 40, 5, 'metal', [0.5, 0.53, 0.55]),
  m(L.PLANK, [0.42, 0.62, 0.5], 13, 26, 4, 'wood', [0.3, 0.42, 0.33]), // cửa gỗ sơn xanh
  m(L.ASHLAR, [0.72, 0.76, 0.76], 17, 85, 20, 'stone', [0.48, 0.5, 0.5]), // đá xanh
  m(L.BARK, [1, 1, 1], 40, 110, 14, 'wood', [0.3, 0.24, 0.17]), // vỏ cây
  m(L.CONC, [0.6, 0.59, 0.56], 42, 330, 27, 'stone', [0.56, 0.55, 0.52]), // bê tông cốt thép
  m(L.RUBBLE, [0.66, 0.65, 0.63], 42, 300, 26, 'stone', [0.56, 0.55, 0.52]),
  m(L.METAL, [0.2, 0.22, 0.24], 43, 2400, 60, 'metal', [0.26, 0.27, 0.29]), // thép hình
];
// bf / af: phần sát thương mà đạn thường / đạn xuyên giáp gây được lên vật liệu (nổ dùng thẳng hp)
MAT.forEach((k, i) => { if (!k) return; const S = (a, b) => { k.bf = a; k.af = b; }; if (i === M.THEP || i === M.METAL) { k.hp = 2400; k.pen = 60; S(0.02, 0.1); } else if (k.snd === 'metal') { k.hp = 105; S(0.05, 0.4); } else if (i === M.BETONG || i === M.BTVO) S(0.32, 1.7); else if (k.snd === 'wood') i === M.THAN ? S(1, 1.2) : S(1.7, 1.8); else if (k.l === L.PLASTER) S(1, 1.6); else if (k.l === L.BRICK || k.l === L.RUBBLE) S(1, 1.7); else S(0.7, 1.5); });
const ST = [SX, SY, SZ];
const jit = (X, Y, Z, k) => (hash(X, Y * 3 + k, Z * 7 + k * 5) - 0.5) * 0.17;
const q = new Float32Array(12);
let P = new Float32Array(3 << 16), Nn = new Int8Array(3 << 16), D = new Uint8Array(4 << 16), I = new Uint32Array(6 << 16);
function grow(nv, ni) {
  if ((nv + 5) * 4 > D.length) { const g = (a, C) => { const b = new C(a.length * 2); b.set(a); return b; }; P = g(P, Float32Array); Nn = g(Nn, Int8Array); D = g(D, Uint8Array); }
  if (ni + 12 > I.length) { const b = new Uint32Array(I.length * 2); b.set(I); I = b; }
}
const mask = new Int16Array(CS * CS * 4);
// Dựng mesh tham lam cho vùng [o, o+n) của khối vol; mặt cạnh vùng vỡ được làm lởm chởm
export function meshVolume(vol, st, dim, o, n, carved, off) {
  let nv = 0, ni = 0; const p = [0, 0, 0];
  const cel = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= dim[0] || y >= dim[1] || z >= dim[2] ? 0 : vol[x * st[0] + y * st[1] + z * st[2]]);
  const isC = (X, Y, Z) => { for (let a = -1; a < 1; a++) for (let b = -1; b < 1; b++) for (let c = -1; c < 1; c++) { const k = cel(X + a, Y + b, Z + c); if (k === 1 || k === 40) return true; } return false; };
  // đỉnh trơn: trung bình tâm các mặt lộ quanh đỉnh (kiểu surface nets) + pháp tuyến mềm
  const smooth = (X, Y, Z) => { let n = 0, x = 0, y = 0, z = 0, nx = 0, ny = 0, nz = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { let p = cel(X - 1, Y - a, Z - b) > 1, q = cel(X, Y - a, Z - b) > 1; if (p !== q) { n++; y += 0.5 - a; z += 0.5 - b; nx += p ? 1 : -1; } p = cel(X - a, Y - 1, Z - b) > 1; q = cel(X - a, Y, Z - b) > 1; if (p !== q) { n++; x += 0.5 - a; z += 0.5 - b; ny += p ? 1 : -1; } p = cel(X - a, Y - b, Z - 1) > 1; q = cel(X - a, Y - b, Z) > 1; if (p !== q) { n++; x += 0.5 - a; y += 0.5 - b; nz += p ? 1 : -1; } } n = n || 1; const l = Math.hypot(nx, ny, nz) || 1; sm[0] = x / n; sm[1] = y / n; sm[2] = z / n; sm[3] = nx / l * 127; sm[4] = ny / l * 127; sm[5] = nz / l * 127; }, sm = [0, 0, 0, 0, 0, 0], vn = new Float32Array(12);
  for (let d = 0; d < 3; d++) {
    const u = (d + 1) % 3, v = (d + 2) % 3, nu = n[u], nw = n[v], su = st[u], sv = st[v], sd = st[d];
    for (let s = -1; s < 2; s += 2) for (let k = 0; k < n[d]; k++) {
      const D0 = o[d] + k, nd = D0 + s, border = nd < 0 || nd >= dim[d]; if (border && !(d === 1 && s === 1) && !off) continue;
      let any = false, base = D0 * sd + o[u] * su + o[v] * sv;
      for (let j = 0, mi = 0; j < nw; j++) for (let i = 0, a = base + j * sv; i < nu; i++, mi++, a += su) {
        const m0 = vol[a]; let key = 0;
        if (m0 > 1) { const b = border ? 0 : vol[a + s * sd]; if (b < 2) { key = b === 1 ? MAT[m0].inner | 256 : m0; any = true; } }
        mask[mi] = key;
      }
      if (!any) continue;
      for (let j = 0, mi = 0; j < nw; j++) for (let i = 0; i < nu;) {
        const key = mask[mi]; if (!key) { i++; mi++; continue; }
        const face = D0 + (s > 0 ? 1 : 0); let w = 1, h = 1, jm = 0;
        const jitc = (a, b) => { p[d] = face; p[u] = o[u] + a; p[v] = o[v] + b; return isC(p[0], p[1], p[2]); };
        if (carved) jm = (jitc(i, j) ? 1 : 0) | (jitc(i + 1, j) ? 2 : 0) | (jitc(i + 1, j + 1) ? 4 : 0) | (jitc(i, j + 1) ? 8 : 0);
        const clean = (a, b) => !carved || !(jitc(a, b) || jitc(a + 1, b) || jitc(a + 1, b + 1) || jitc(a, b + 1));
        if (!jm) {
          while (i + w < nu && mask[mi + w] === key && clean(i + w, j)) w++;
          out: for (; j + h < nw; h++) for (let x = 0; x < w; x++) if (mask[mi + h * nu + x] !== key || !clean(i + x, j + h)) break out;
          for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) mask[mi + b * nu + a] = 0;
        } else mask[mi] = 0;
        grow(nv, ni);
        const mt = MAT[key & 255], cr = Math.min(255, mt.t[0] * 200), cg = Math.min(255, mt.t[1] * 200), cb = Math.min(255, mt.t[2] * 200);
        const co = [[i, j, 1], [i + w, j, 2], [i + w, j + h, 4], [i, j + h, 8]];
        for (let c = 0; c < 4; c++) {
          p[d] = face; p[u] = o[u] + co[c][0]; p[v] = o[v] + co[c][1]; const X = p[0], Y = p[1], Z = p[2], J = jm & co[c][2];
          if (J) { smooth(X, Y, Z); q[c * 3] = (X + sm[0]) * VS + jit(X, Y, Z, 1) * 0.55; q[c * 3 + 1] = (Y + sm[1]) * VS + jit(X, Y, Z, 2) * 0.55; q[c * 3 + 2] = (Z + sm[2]) * VS + jit(X, Y, Z, 3) * 0.55; vn[c * 3] = sm[3]; vn[c * 3 + 1] = sm[4]; vn[c * 3 + 2] = sm[5]; } else { q[c * 3] = X * VS; q[c * 3 + 1] = Y * VS; q[c * 3 + 2] = Z * VS; vn[c * 3] = d === 0 ? s * 127 : 0; vn[c * 3 + 1] = d === 1 ? s * 127 : 0; vn[c * 3 + 2] = d === 2 ? s * 127 : 0; }
        }
        let nx = 0, ny = 0, nz = 0;
        if (jm) {
          const ax = q[6] - q[0], ay = q[7] - q[1], az = q[8] - q[2], bx = q[9] - q[3], by = q[10] - q[4], bz = q[11] - q[5]; nx = (ay * bz - az * by) * s; ny = (az * bx - ax * bz) * s; nz = (ax * by - ay * bx) * s; const l = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
        } else { if (d === 0) nx = s * 127; else if (d === 1) ny = s * 127; else nz = s * 127; }
        const push = (x, y, z, nx, ny, nz) => { const a = nv * 3, b = nv * 4; P[a] = x - (off ? off[0] : 0); P[a + 1] = y - (off ? off[1] : 0); P[a + 2] = z - (off ? off[2] : 0); Nn[a] = nx; Nn[a + 1] = ny; Nn[a + 2] = nz; D[b] = cr; D[b + 1] = cg; D[b + 2] = cb; D[b + 3] = mt.l; return nv++; };
        const v0 = nv; for (let c = 0; c < 4; c++) push(q[c * 3], q[c * 3 + 1], q[c * 3 + 2], jm ? vn[c * 3] * 0.75 + nx * 0.25 : nx, jm ? vn[c * 3 + 1] * 0.75 + ny * 0.25 : ny, jm ? vn[c * 3 + 2] * 0.75 + nz * 0.25 : nz);
        if (key & 256) { // mặt vỡ: thêm đỉnh giữa nhô/lõm
          const H = (hash(face * 31 + d, o[u] + i, o[v] + j) - 0.6) * 0.09 * s; const cx = (q[0] + q[3] + q[6] + q[9]) / 4, cy = (q[1] + q[4] + q[7] + q[10]) / 4, cz = (q[2] + q[5] + q[8] + q[11]) / 4;
          const e = push(cx + (d === 0 ? H : 0), cy + (d === 1 ? H : 0), cz + (d === 2 ? H : 0), nx, ny, nz);
          for (let c = 0; c < 4; c++) { const a = v0 + c, b = v0 + (c + 1) % 4; I[ni++] = e; if (s > 0) { I[ni++] = a; I[ni++] = b; } else { I[ni++] = b; I[ni++] = a; } }
        } else if (s > 0) { I[ni++] = v0; I[ni++] = v0 + 1; I[ni++] = v0 + 2; I[ni++] = v0; I[ni++] = v0 + 2; I[ni++] = v0 + 3; } else { I[ni++] = v0; I[ni++] = v0 + 2; I[ni++] = v0 + 1; I[ni++] = v0; I[ni++] = v0 + 3; I[ni++] = v0 + 2; }
        i += w; mi += w;
      }
    }
  }
  if (!ni) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, nv * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn.slice(0, nv * 3), 3, true)); g.setAttribute('aData', new THREE.BufferAttribute(D.slice(0, nv * 4), 4));
  g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(I.subarray(0, ni)) : I.slice(0, ni), 1)); return g;
}

export class World {
  constructor() {
    this.v = new Uint8Array(NV); this.hp = new Uint8Array(NV); this.vis = new Uint8Array(NV); this.orig = null;
    this.chunks = new Array(NCX * NCY * NCZ).fill(null); this.carved = new Uint8Array(NCX * NCY * NCZ); this.dirty = new Set(); this.touched = new Set();
    this.group = new THREE.Group(); this.mat = null; this.onRemoved = () => {}; this.onIsland = () => {}; this.onCarry = () => null;
    this.vw = NX / 4; this.vh = NY / 4; this.vd = NZ / 4; this.vol = new Uint8Array(this.vw * this.vh * this.vd * 4); this.sunv = new Uint8Array(this.vw * this.vh * this.vd);
    this.sun = [-0.5, 0.62, 0.6]; this.lamps = []; this.volQ = []; this.hit = { x: 0, y: 0, z: 0, t: 0, nx: 0, ny: 0, nz: 0, m: 0 };
    this.volTex = new THREE.Data3DTexture(this.vol, this.vw, this.vh, this.vd); Object.assign(this.volTex, { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 });
    const l = Math.hypot(...this.sun); this.sun = this.sun.map((a) => a / l);
    this.rays = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 26 * 1.35, r = Math.sqrt(1 - y * y), a = i * 2.39996; this.rays.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  }
  get(x, y, z) { if (x < 0 || z < 0 || x >= NX || z >= NZ || y < 0) return 2; if (y >= NY) return 0; return this.v[x + z * SZ + y * SY]; }
  solidAt(x, y, z) { return this.get(Math.floor(x / VS), Math.floor(y / VS), Math.floor(z / VS)) > 1; }
  mark(x, y, z, carve) {
    const a = x >> 5, c = z >> 5, b = (y / CY) | 0, lx = x & 31, lz = z & 31, ly = y - b * CY;
    for (let i = lx === 0 ? -1 : 0; i <= (lx === 31 ? 1 : 0); i++) for (let j = ly === 0 ? -1 : 0; j <= (ly === CY - 1 ? 1 : 0); j++) for (let k = lz === 0 ? -1 : 0; k <= (lz === 31 ? 1 : 0); k++) {
      const X = a + i, Y = b + j, Z = c + k; if (X < 0 || Y < 0 || Z < 0 || X >= NCX || Y >= NCY || Z >= NCZ) continue;
      const id = X + NCX * (Z + NCZ * Y); this.dirty.add(id); this.touched.add(id); if (carve) this.carved[id] = 1;
    }
  }
  remesh(id) {
    const X = id % NCX, Z = ((id / NCX) | 0) % NCZ, Y = (id / (NCX * NCZ)) | 0;
    const g = meshVolume(this.v, ST, [NX, NY, NZ], [X * CS, Y * CY, Z * CS], [CS, CY, CS], this.carved[id], null); let me = this.chunks[id];
    if (!g) { if (me) { this.group.remove(me); me.geometry.dispose(); this.chunks[id] = null; } return; }
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3((X + 0.5) * 8, (Y + 0.5) * 5, (Z + 0.5) * 8), 6.4);
    if (!me) { me = new THREE.Mesh(g, this.mat); me.castShadow = me.receiveShadow = true; me.matrixAutoUpdate = false; this.group.add(me); this.chunks[id] = me; } else { me.geometry.dispose(); me.geometry = g; }
  }
  flush(max, cx, cz) { // dựng lại vài khối mỗi khung hình, ưu tiên gần người chơi
    if (!this.dirty.size) return; const a = [...this.dirty];
    if (a.length > max) { const d = (i) => { const x = (i % NCX + 0.5) * 8 - cx, z = (((i / NCX) | 0) % NCZ + 0.5) * 8 - cz; return x * x + z * z; }; a.sort((p, r) => d(p) - d(r)); a.length = max; }
    for (const i of a) { this.dirty.delete(i); this.remesh(i); }
  }
  bark() { for (let i = 0; i < NV; i++) if (this.v[i] === 40) { const x = i % NX, z = ((i / NX) | 0) % NZ, y = (i / SY) | 0; this.mark(x, y, z, true); } this.bk = this.carved.slice(); }
  snapshot() { this.bark(); this.orig = this.v.slice(); this.touched.clear(); }
  restore() { // dựng lại công trình đầu hiệp
    for (const id of this.touched) {
      const X = id % NCX * CS, Z = ((id / NCX) | 0) % NCZ * CS, Y = ((id / (NCX * NCZ)) | 0) * CY;
      for (let y = Y; y < Y + CY; y++) for (let z = Z; z < Z + CS; z++) { const a = X + z * SZ + y * SY; this.v.set(this.orig.subarray(a, a + CS), a); this.hp.fill(0, a, a + CS); }
      this.carved[id] = this.bk[id]; this.dirty.add(id); this.queueVol(X * VS, Y * VS, Z * VS, (X + CS) * VS, (Y + CY) * VS, (Z + CS) * VS);
    }
    const t = [...this.touched]; this.touched.clear(); return t;
  }
  ray(ox, oy, oz, dx, dy, dz, max) {
    ox /= VS; oy /= VS; oz /= VS; max /= VS; let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const ix = dx ? Math.abs(1 / dx) : 1e9, iy = dy ? Math.abs(1 / dy) : 1e9, iz = dz ? Math.abs(1 / dz) : 1e9; let tx = (dx > 0 ? x + 1 - ox : ox - x) * ix, ty = (dy > 0 ? y + 1 - oy : oy - y) * iy, tz = (dz > 0 ? z + 1 - oz : oz - z) * iz, t = 0, f = -1; const v = this.v;
    while (t <= max) {
      if (x < 0 || z < 0 || y < 0 || x >= NX || z >= NZ) return null; if (y >= NY) { if (dy >= 0) return null; } else {
        const k = v[x + z * SZ + y * SY]; if (k > 1) { const h = this.hit; h.x = x; h.y = y; h.z = z; h.t = t * VS; h.nx = f === 0 ? -sx : 0; h.ny = f === 1 ? -sy : 0; h.nz = f === 2 ? -sz : 0; h.m = k; return h; }
      }
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += ix; f = 0; } else if (ty < tz) { y += sy; t = ty; ty += iy; f = 1; } else { z += sz; t = tz; tz += iz; f = 2; }
    } return null;
  }
  los(ax, ay, az, bx, by, bz) { let dx = bx - ax, dy = by - ay, dz = bz - az; const l = Math.hypot(dx, dy, dz) || 1; return !this.ray(ax, ay, az, dx / l, dy / l, dz / l, l - 0.05); }
  hurt(x, y, z, dmg, out) { // gây sát thương lên 1 voxel; true nếu vỡ
    if (x < 1 || z < 1 || y < 1 || x >= NX - 1 || z >= NZ - 1 || y >= NY) return false; const i = x + z * SZ + y * SY, k = this.v[i]; if (k < 2) return false; const h = MAT[k].hp; if (h === Infinity) return false;
    const a = this.hp[i] + dmg / (this.core?.has(i) && h < 200 ? h * 2.6 : h) * 255; if (a < 255) { this.hp[i] = a; return false; }
    this.v[i] = 1; this.hp[i] = 0; this.mark(x, y, z, true); out.push(i, k); return true;
  }
  hurtB(x, y, z, dmg, out, ap) { const k = MAT[this.get(x, y, z)]; return k ? this.hurt(x, y, z, dmg * (ap ? k.af : k.bf), out) : false; }
  impact(x, y, z, dmg, out, ap) { // đạn: voxel trúng + lan sang hàng xóm
    this.hurtB(x, y, z, dmg, out, ap); const s = dmg * 0.3; this.hurtB(x + 1, y, z, s, out, ap); this.hurtB(x - 1, y, z, s, out, ap); this.hurtB(x, y + 1, z, s, out, ap); this.hurtB(x, y - 1, z, s, out, ap); this.hurtB(x, y, z + 1, s, out, ap); this.hurtB(x, y, z - 1, s, out, ap);
  }
  blast(px, py, pz, r, dmg, out) {
    const cx = px / VS, cy = py / VS, cz = pz / VS, R = r / VS;
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let z = Math.floor(cz - R); z <= cz + R; z++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz) / R * (0.86 + hash(x, y, z) * 0.34); if (d < 1) this.hurt(x, y, z, dmg * (1 - d * d), out);
    }
  }
  snapCol(x0, y0, z0, x1, y1, z1, out) { for (let y = Math.round(y0 * 4); y < Math.round(y1 * 4); y++) for (let z = Math.round(z0 * 4); z < Math.round(z1 * 4); z++) for (let x = Math.round(x0 * 4); x < Math.round(x1 * 4); x++) { const i = x + z * SZ + y * SY, k = this.v[i]; if (k > 1 && MAT[k].hp !== Infinity) { this.v[i] = 1; this.hp[i] = 0; this.mark(x, y, z, true); out.push(i, k); } } this.onRemoved(out); }
  // Cắt rời phần mái mất chỗ tựa rồi cho rơi
  // opt.hinge = { p, dir, h }: xoay quanh hàng cột còn đứng, chia hai dải (xa / gần bản lề)
  drop(box, y0, y1, fall, opt = {}) {
    const idx = [], mats = []; for (let y = Math.round(y0 * 4); y < Math.min(NY, Math.round(y1 * 4)); y++) for (let z = Math.max(1, Math.round(box[1] * 4)); z < box[3] * 4; z++) for (let x = Math.max(1, Math.round(box[0] * 4)); x < box[2] * 4; x++) { const i = x + z * SZ + y * SY, k = this.v[i]; if (k > 1 && MAT[k].hp !== Infinity && fall(x, z)) { idx.push(i); mats.push(k); } }
    if (idx.length >= 12) this.dropList(idx, mats, opt);
  }
  crushSet(out) { for (let n = 0; n < out.length; n += 2) { const i = out[n]; this.v[i] = 1; this.hp[i] = 0; this.mark(i % NX, (i / SY) | 0, ((i / NX) | 0) % NZ, true); } this.onRemoved(out); this.settle(out); }
  // mảng lớn rơi thẳng thì vỡ thành từng khối khoảng 5 m
  dropSet(idx, opt = {}) { if (opt.hinge || idx.length < 1600) { this.dropList(idx, idx.map((i) => this.v[i]), opt); return; } const G = new Map(); for (const i of idx) { const x = i % NX, z = ((i / NX) | 0) % NZ, k = ((x + hash(z >> 1, 7, 1) * 5) / 21 | 0) + ',' + ((z + hash(x >> 1, 3, 2) * 5) / 21 | 0); let g = G.get(k); if (!g) G.set(k, (g = [])); g.push(i); } for (const q of G.values()) { const g = q.filter((i) => this.v[i] > 1); if (g.length) this.dropList(g, g.map((i) => this.v[i]), opt); } }
  dropList(idx, mats, opt) {
    const H = opt.hinge, G = [[[], []], [[], []]]; let cut = -1e9; if (H) { let m = 0; const S = (i) => ((i % NX + 0.5) * VS - H.p.x) * H.dir.x + ((((i / NX) | 0) % NZ + 0.5) * VS - H.p.z) * H.dir.z; for (const i of idx) m = Math.max(m, S(i)); H.len = m; cut = m * 0.5; idx.forEach((i, e) => { const g = G[S(i) + (hash(i % NX + (((i / NX) | 0) % NZ) * 7, 3, 1) - 0.5) * 0.5 > cut ? 0 : 1]; g[0].push(i); g[1].push(mats[e]); }); } else G[0] = [idx, mats];
    const L = G.filter((g) => g[0].length), ride = L.map((g) => this.onCarry(g[0])), rem = []; for (const g of L) for (let e = 0; e < g[0].length; e++) { const i = g[0][e]; this.v[i] = 1; this.hp[i] = 0; this.mark(i % NX, (i / SY) | 0, ((i / NX) | 0) % NZ, true); rem.push(i, g[1][e]); }
    this.onRemoved(rem); L.forEach((g, k) => this.onIsland(g[0], g[1], { ...opt, lead: k === 0, ride: ride[k] })); this.settle(rem);
  }
  // Sau khi phá: tìm mảng không còn nối xuống nền → rơi
  settle(out) {
    if (!out.length) return; const v = this.v, vis = this.vis, seen = []; let lx = 1e9, ly = 1e9, lz = 1e9, hx = 0, hy = 0, hz = 0;
    for (let n = 0; n < out.length; n += 2) { const i = out[n], x = i % NX, z = ((i / NX) | 0) % NZ, y = (i / SY) | 0; lx = Math.min(lx, x); hx = Math.max(hx, x); ly = Math.min(ly, y); hy = Math.max(hy, y); lz = Math.min(lz, z); hz = Math.max(hz, z); }
    this.onRemoved(out); const N6 = [SY, SX, -SX, SZ, -SZ, -SY], stack = [];
    for (let n = 0; n < out.length; n += 2) for (let k = 0; k < 6; k++) {
      const s = out[n] + N6[k]; if (s < 0 || s >= NV || v[s] < 2 || vis[s]) continue;
      const from = seen.length; stack.length = 0; stack.push(s); vis[s] = 2; seen.push(s); let ok = false;
      while (stack.length) { const c = stack.pop(); if (c < SY * 3 || v[c] === 2) { ok = true; break; } let br = false; for (let e = 0; e < 6; e++) { const w = c + N6[e]; if (w < 0 || w >= NV || v[w] < 2) continue; if (vis[w] === 1) { br = true; break; } if (!vis[w]) { vis[w] = 2; seen.push(w); stack.push(w); } } if (br || seen.length - from > 70000) { ok = true; break; } }
      for (let e = from; e < seen.length; e++) vis[seen[e]] = 1;
      if (!ok) { const isl = seen.slice(from), mats = isl.map((i) => v[i]); const rem = [], ride = isl.length > 24 ? this.onCarry(isl) : null; for (let e = 0; e < isl.length; e++) { const i = isl[e], x = i % NX, z = ((i / NX) | 0) % NZ, y = (i / SY) | 0; v[i] = 1; this.hp[i] = 0; this.mark(x, y, z, true); rem.push(i, mats[e]); lx = Math.min(lx, x); hx = Math.max(hx, x); ly = Math.min(ly, y); hy = Math.max(hy, y); lz = Math.min(lz, z); hz = Math.max(hz, z); } this.onRemoved(rem); this.onIsland(isl, mats, { ride }); }
    }
    for (const i of seen) vis[i] = 0;
    this.changed(lx, ly, lz, hx, hy, hz);
  }
  changed(lx, ly, lz, hx, hy, hz) { this.queueVol(lx * VS - 3, ly * VS - 2, lz * VS - 3, hx * VS + 3, hy * VS + 3, hz * VS + 3); if (this.onChange) this.onChange(lx, ly, lz, hx, hy, hz); }
  // ---- thể tích ánh sáng: R trời, G nắng phản xạ, B đèn ----
  queueVol(x0, y0, z0, x1, y1, z1) { x0 = clamp(Math.floor(x0), 0, this.vw - 1); x1 = clamp(Math.ceil(x1), 0, this.vw - 1); z0 = clamp(Math.floor(z0), 0, this.vd - 1); z1 = clamp(Math.ceil(z1), 0, this.vd - 1); y0 = clamp(Math.floor(y0), 0, this.vh - 1); y1 = clamp(Math.ceil(y1), 0, this.vh - 1); if (this.volQ.length < 60) this.volQ.push({ x0, x1, y0, y1, z0, z1, x: x0, y: y0, z: z0 }); }
  volStep(ms) {
    if (!this.volQ.length) return; const t = performance.now(); let ch = false;
    while (this.volQ.length && performance.now() - t < ms) { const j = this.volQ[0]; for (let n = 0; n < 12; n++) { this.sunCell(j.x, j.y, j.z); this.cell(j.x, j.y, j.z); ch = true; if (++j.x > j.x1) { j.x = j.x0; if (++j.z > j.z1) { j.z = j.z0; if (++j.y > j.y1) { this.volQ.shift(); break; } } } } }
    if (ch) this.volTex.needsUpdate = true;
  }
  open(x, y, z) { // tìm tâm mẫu thoáng trong ô 1m
    const v = this.v; const b = (a, c, d) => v[a + d * SZ + c * SY] < 2; const X = x * 4, Y = y * 4, Z = z * 4; if (b(X + 2, Y + 2, Z + 2)) return [x + 0.6, y + 0.6, z + 0.6];
    for (let k = 0; k < 8; k++) { const i = k & 1 ? 3 : 0, j = k & 2 ? 3 : 0, l = k & 4 ? 3 : 0; if (b(X + i, Y + j, Z + l)) return [x + i / 4 + 0.125, y + j / 4 + 0.125, z + l / 4 + 0.125]; } return null;
  }
  sunCell(x, y, z) { const p = this.open(x, y, z), i = x + this.vw * (y + this.vh * z); this.sunv[i] = p && !this.ray(p[0], p[1], p[2], this.sun[0], this.sun[1], this.sun[2], 40) ? 1 : 0; }
  cell(x, y, z) {
    const p = this.open(x, y, z), i = (x + this.vw * (y + this.vh * z)) * 4, V = this.vol; if (!p) { V[i + 3] = 0; return; }
    let sky = 0, b = 0, n = 0;
    for (const r of this.rays) { const w = 0.35 + Math.max(0, r[1]); n += w; const h = this.ray(p[0], p[1], p[2], r[0], r[1], r[2], 16); if (!h) { if (r[1] > 0.02) sky += w; } else { const hx = p[0] + r[0] * (h.t - 0.3), hy = p[1] + r[1] * (h.t - 0.3), hz = p[2] + r[2] * (h.t - 0.3); if (hy < this.vh && this.sunv[(hx | 0) + this.vw * ((hy | 0) + this.vh * (hz | 0))]) b += w; else sky += w * 0.1; } }
    let lm = 0; for (const l of this.lamps) { if (l.off) continue; const dx = l.x - p[0], dy = l.y - p[1], dz = l.z - p[2], d = dx * dx + dy * dy + dz * dz; if (d < 70 && this.los(p[0], p[1], p[2], l.x, l.y, l.z)) lm += l.p / (1 + d * 0.55); }
    V[i] = sky / n * 1.35 > 1 ? 255 : sky / n * 1.35 * 255; V[i + 1] = Math.min(255, b / n * 1.6 * 255); V[i + 2] = Math.min(255, lm * 1.7 * 255); V[i + 3] = 255;
  }
  async buildVol(step) {
    const { vw, vh, vd, vol } = this;
    for (let z = 0; z < vd; z++) { for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) this.sunCell(x, y, z); if (z % 16 === 0) await step(z / vd * 0.15); }
    for (let z = 0; z < vd; z++) { for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) this.cell(x, y, z); if (z % 4 === 0) await step(0.15 + z / vd * 0.85); }
    // lấp ô đặc bằng trung bình hàng xóm để nội suy không bị tối
    const src = vol.slice(); for (let z = 0; z < vd; z++) for (let y = 0; y < vh; y++) for (let x = 0; x < vw; x++) { const i = (x + vw * (y + vh * z)) * 4; if (src[i + 3]) continue; let r = 0, g = 0, b = 0, n = 0; for (const [a, c, d] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + a, Y = y + c, Z = z + d; if (X < 0 || Y < 0 || Z < 0 || X >= vw || Y >= vh || Z >= vd) continue; const j = (X + vw * (Y + vh * Z)) * 4; if (src[j + 3]) { r += src[j]; g += src[j + 1]; b += src[j + 2]; n++; } } if (n) { vol[i] = r / n; vol[i + 1] = g / n; vol[i + 2] = b / n; } }
    this.volTex.needsUpdate = true;
  }
  // độ sáng quanh một điểm (0 tối – 1 ngoài trời), lấy cả nơi mắt đang nhìn tới
  bright(p, f) { let s = 0, w = 0; const g = (x, y, z, k) => { const i = this.volAt(x, y, z), V = this.vol; if (!V[i + 3]) return; s += k * Math.min(1, V[i] / 255 + V[i + 1] / 255 * 0.7 + V[i + 2] / 255 * 0.35 + this.sunv[i >> 2] * 0.6); w += k; }; g(p.x, p.y, p.z, 1); const h = this.ray(p.x, p.y, p.z, f.x, f.y, f.z, 14), t = h ? h.t : 14; for (const k of [0.35, 0.65, 0.92]) g(p.x + f.x * t * k, p.y + f.y * t * k, p.z + f.z * t * k, 0.9); return w ? s / w : 1; }
  volAt(x, y, z) { const a = clamp(x | 0, 0, this.vw - 1), b = clamp(y | 0, 0, this.vh - 1), c = clamp(z | 0, 0, this.vd - 1); return (a + this.vw * (b + this.vh * c)) * 4; }
}
