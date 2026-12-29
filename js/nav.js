// Lưới di chuyển nhiều tầng 0.5 m, tự cập nhật khi tường sập
import { NX, NY, NZ, SY, SZ, VS } from './voxel.js';
import { clamp } from './util.js';
export const NN = NX / 2, K = 6; const NT = NN * NN * K, D8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
export class Nav {
  constructor(w, items) { this.w = w; this.items = items; this.occ = new Uint8Array(NN * NN * NY); this.po = new Uint8Array(NX * NY * NZ); this.h = new Uint8Array(NT); this.g = new Float32Array(NT); this.from = new Int32Array(NT); this.st = new Int32Array(NT); this.cl = new Uint8Array(NT); this.run = 0; this.heap = []; this.q = []; }
  raster(it, on) {
    const b = on ? it.bb : it.nb; if (!b) return; const f = Math.floor, x0 = clamp(f((b[0] + 0.06) / VS), 0, NX - 1), x1 = clamp(f((b[3] - 0.06) / VS), 0, NX - 1), y0 = clamp(f((b[1] + 0.06) / VS), 0, NY - 1), y1 = clamp(f((b[4] - 0.06) / VS), 0, NY - 1), z0 = clamp(f((b[2] + 0.06) / VS), 0, NZ - 1), z1 = clamp(f((b[5] - 0.06) / VS), 0, NZ - 1);
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.po[x + z * SZ + y * SY] += on ? 1 : -1;
    it.nb = on ? b.slice() : null; this.queue(x0, z0, x1, z1);
  }
  item(it) { if (it.d.door) return; if (it.nb) this.raster(it, false); if (it.st < 2) this.raster(it, true); }
  queue(x0, z0, x1, z1) { this.q.push([(x0 >> 1) - 1, (z0 >> 1) - 1, (x1 >> 1) + 2, (z1 >> 1) + 2]); }
  flush() { let n = 0; while (this.q.length && n < 900) { const r = this.q.shift(); this.build(...r); n += (r[2] - r[0]) * (r[3] - r[1]); } }
  full() { for (const it of this.items.solids) if (!it.d.door) this.raster(it, true); this.q.length = 0; this.build(0, 0, NN - 1, NN - 1); }
  build(x0, z0, x1, z1) {
    x0 = clamp(x0, 1, NN - 2); x1 = clamp(x1, 1, NN - 2); z0 = clamp(z0, 1, NN - 2); z1 = clamp(z1, 1, NN - 2); const v = this.w.v, po = this.po, occ = this.occ, H = this.h;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const c = x + z * NN, b = x * 2 - 2 + (z * 2 - 2) * SZ; for (let y = 0; y < NY; y++) { let o = 0; const B = b + y * SY; for (let j = 0; j < 4 && !o; j++) for (let i = 0; i < 4; i++) { const k = B + i + j * SZ; if (v[k] > 1 || po[k]) { o = 1; break; } } occ[c * NY + y] = o; }
      let k = 0, f = 9; for (let y = 1; y < NY && k < K; y++) { if (occ[c * NY + y]) f = 0; else { f++; if (f === 7 && y >= 7 && occ[c * NY + y - 7]) H[c * K + k++] = y - 6; } } while (k < K) H[c * K + k++] = 0;
    }
  }
  near(x, y, z, r = 3) { // nút gần nhất
    const cx = Math.round(x / 0.5), cz = Math.round(z / 0.5), vy = y / VS; let b = -1, bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = cx + i, Z = cz + j; if (X < 1 || Z < 1 || X >= NN - 1 || Z >= NN - 1) continue; for (let k = 0; k < K; k++) { const h = this.h[(X + Z * NN) * K + k]; if (!h) break; const dy = h - vy, d = (X * 0.5 - x) ** 2 + (Z * 0.5 - z) ** 2 + dy * dy * (dy > 2 ? 0.6 : 0.12); if (d < bd) { bd = d; b = (X + Z * NN) * K + k; } } } return b;
  }
  pos(n) { const c = (n / K) | 0; return [(c % NN) * 0.5, this.h[n] * VS, ((c / NN) | 0) * 0.5]; }
  step(n, dx, dz) { // hàng xóm đi được: [nút, loại] 0 đi, 1 nhảy, 2 rơi
    const c = (n / K) | 0, h = this.h[n], m = c + dx + dz * NN; let best = -1, t = 0, bh = -99; for (let k = 0; k < K; k++) { const g = this.h[m * K + k]; if (!g) break; const d = g - h; if (d > 4 || d < -14) continue; if (d < -2) { let ok = true; for (let y = g; y < h + 7; y++) if (this.occ[m * NY + y]) { ok = false; break; } if (!ok) continue; } if (d > 2 && dx && dz) continue; if (d > 0) { let ok = true; for (let y = h + 7; y < g + 7; y++) if (this.occ[c * NY + y]) { ok = false; break; } if (!ok) continue; } if (g > bh) { bh = g; best = m * K + k; t = d > 2 ? 1 : d < -2 ? 2 : 0; } } this.sk = t; return best;
  }
  path(ax, ay, az, bx, by, bz, max = 60000) {
    const s = this.near(ax, ay, az), e = this.near(bx, by, bz, 4); if (s < 0 || e < 0) return null; const R = ++this.run, { g, from, st, cl } = this, hp = this.heap; hp.length = 0; const ec = (e / K) | 0, ex = ec % NN, ez = (ec / NN) | 0; const hh = (n) => { const c = (n / K) | 0, dx = Math.abs(c % NN - ex), dz = Math.abs(((c / NN) | 0) - ez); return Math.max(dx, dz) + Math.min(dx, dz) * 0.414; };
    const push = (n, f) => { let i = hp.length; hp.push([f, n]); while (i) { const p = (i - 1) >> 1; if (hp[p][0] <= f) break; hp[i] = hp[p]; i = p; } hp[i] = [f, n]; }; const pop = () => { const t = hp[0], l = hp.pop(); if (hp.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hp.length) break; if (c + 1 < hp.length && hp[c + 1][0] < hp[c][0]) c++; if (hp[c][0] >= l[0]) break; hp[i] = hp[c]; i = c; } hp[i] = l; } return t[1]; };
    g[s] = 0; st[s] = R; cl[s] = 0; from[s] = -1; push(s, hh(s)); let n = 0, best = s, bd = hh(s);
    while (hp.length && n++ < max) { const a = pop(); if (cl[a]) continue; cl[a] = 1; if (a === e) { best = e; break; } const ha = hh(a) + Math.abs(this.h[a] - this.h[e]) * 0.4; if (ha < bd) { bd = ha; best = a; }
      for (const [dx, dz, c] of D8) { const m = this.step(a, dx, dz); if (m < 0) continue; const sk = this.sk; if (dx && dz && (this.step(a, dx, 0) < 0 || this.step(a, 0, dz) < 0)) continue; const G = g[a] + c + (sk === 1 ? 4 : sk === 2 ? 5 : 0); if (st[m] !== R) { st[m] = R; cl[m] = 0; g[m] = 1e9; } if (G < g[m]) { g[m] = G; from[m] = a; push(m, G + hh(m)); } } }
    const out = []; for (let a = best; a >= 0; a = from[a]) out.push(this.pos(a)); out.reverse(); out.ok = best === e; return this.smooth(out);
  }
  smooth(p) { if (p.length < 3) return p; const o = [p[0]]; o.ok = p.ok; let i = 0; while (i < p.length - 1) { let j = Math.min(p.length - 1, i + 24); while (j > i + 1 && !this.line(p[i], p[j])) j--; o.push(p[j]); i = j; } return o; }
  line(a, b) { if (Math.abs(a[1] - b[1]) > 0.01 && Math.hypot(b[0] - a[0], b[2] - a[2]) < 0.6) return false; let n = this.near(...a, 0); if (n < 0) return false; let x = Math.round(a[0] * 2), z = Math.round(a[2] * 2); const X = Math.round(b[0] * 2), Z = Math.round(b[2] * 2), N = Math.max(Math.abs(X - x), Math.abs(Z - z)), ax = x, az = z; for (let i = 1; i <= N; i++) { const nx = Math.round(ax + (X - ax) * i / N), nz = Math.round(az + (Z - az) * i / N), dx = nx - x, dz = nz - z; n = this.step(n, dx, dz); if (n < 0 || this.sk) return false; if (dx && dz) { const c = nx - dx + nz * NN, d = nx + (nz - dz) * NN, h = this.h[n]; if (this.occ[c * NY + h + 2] || this.occ[d * NY + h + 2]) return false; } x = nx; z = nz; } return Math.abs(this.h[n] * VS - b[1]) < 0.3; }
}
