// Kết cấu: tính đường truyền lực của mọi công trình sau khi bị phá, so với bản nguyên vẹn
import * as THREE from 'three';
import { NX, NY, NZ, SY, MAT, M, VS } from './voxel.js';
import { hash } from './util.js';
const V3 = THREE.Vector3, Y0 = 15, HL = NY - Y0, R = 8; // Y0: lớp mặt đất; R: bán kính san tải (2 m)
// wt: trọng lượng, sp: tầm vươn tối đa tính bằng voxel, cp: tải mỗi voxel chịu được
const wt = new Float32Array(MAT.length), sp = new Uint8Array(MAT.length), cp = new Float32Array(MAT.length);
MAT.forEach((k, i) => { if (!k) return; const a = i === M.THEP || i === M.METAL ? [1.2, 13, 900] : i === M.BETONG || i === M.BTVO ? [1.2, 11, 260] : k.snd === 'metal' ? [0.3, 9, 200] : i === M.BEAM || i === M.SON ? [0.6, 11, 150] : k.snd === 'wood' ? [0.5, 8, 110] : i === M.ROOF || i === M.NGOI ? [0.6, 6, 80] : i === M.ASHLAR || i === M.DAX || i === M.TRAV || i === M.MARBLE ? [1, 8, 170] : [1, 7, 105]; wt[i] = a[0]; sp[i] = a[1]; cp[i] = a[2]; });
export class Struct {
  constructor(w) { this.w = w; this.jobs = []; this.cur = null; this.base = new Map(); this.onCrush = () => {}; this.t = 0; this.log = null; }
  reset() { this.jobs.length = 0; this.cur = null; }
  add(lx, lz, hx, hz, wait = 0.12) { for (const j of this.jobs) if (Math.max(j.hx, hx) - Math.min(j.lx, lx) < 60 && Math.max(j.hz, hz) - Math.min(j.lz, lz) < 60) { j.lx = Math.min(j.lx, lx); j.lz = Math.min(j.lz, lz); j.hx = Math.max(j.hx, hx); j.hz = Math.max(j.hz, hz); return; } this.jobs.push({ lx, lz, hx, hz, t: this.t + wait }); }
  step(dt, ms) {
    this.t += dt; if (!this.cur) { const i = this.jobs.findIndex((j) => j.t <= this.t); if (i < 0) return; this.cur = this.run(this.jobs.splice(i, 1)[0]); }
    const t = performance.now(); do { if (this.cur.next().done) { this.cur = null; return; } } while (performance.now() - t < ms);
  }
  // Truyền lực trong ô cửa sổ: S = quãng vươn ngang ngắn nhất tới chỗ tựa thẳng xuống đất, tải dồn dần về chỗ tựa
  *solve(src, W, live) {
    const { x0, z0, w, d } = W, A = w * d, N = A * HL, g = new Uint8Array(N); for (let y = 0; y < HL; y++) { for (let z = 0; z < d; z++) { const o = x0 + (z0 + z) * NX + (y + Y0) * SY; g.set(src.subarray(o, o + w), z * w + y * A); } if (y % 12 === 11) yield; }
    const S = new Uint8Array(N).fill(255), par = new Int32Array(N).fill(-1), done = new Uint8Array(N), ord = []; let cur = [], nxt = [], n = 0;
    for (let i = 0; i < A; i++) if (g[i] > 1) { S[i] = 0; cur.push(i); }
    for (let y = 1; y < HL; y++) { const o = y * A, e = (i) => { if (g[i] > 1 && S[i]) { S[i] = 0; done[i] = 2; cur.push(i); } }; for (let x = 0; x < w; x++) { e(o + x); e(o + x + (d - 1) * w); } for (let z = 0; z < d; z++) { e(o + z * w); e(o + z * w + w - 1); } }
    for (let s = 0; s < 250 && (cur.length || nxt.length); s++) {
      while (cur.length) {
        const c = cur.pop(); if (done[c] & 1 || S[c] !== s) continue; done[c] |= 1; ord.push(c); if (++n % 6000 === 0) yield; const u = c + A; if (u < N && g[u] > 1 && S[u] > s) { S[u] = s; par[u] = c; cur.push(u); }
        if (c < A) continue; const x = c % w, z = ((c / w) | 0) % d, q = s + 1; if (x > 0 && g[c - 1] > 1 && S[c - 1] > q) { S[c - 1] = q; par[c - 1] = c; nxt.push(c - 1); } if (x < w - 1 && g[c + 1] > 1 && S[c + 1] > q) { S[c + 1] = q; par[c + 1] = c; nxt.push(c + 1); } if (z > 0 && g[c - w] > 1 && S[c - w] > q) { S[c - w] = q; par[c - w] = c; nxt.push(c - w); } if (z < d - 1 && g[c + w] > 1 && S[c + w] > q) { S[c + w] = q; par[c + w] = c; nxt.push(c + w); } const b = c - A; if (b >= A && g[b] > 1 && S[b] > q) { S[b] = q; par[b] = c; nxt.push(b); }
      } [cur, nxt] = [nxt, cur];
    }
    const load = new Float32Array(N); for (let k = ord.length - 1; k >= 0; k--) { const c = ord[k]; load[c] += wt[g[c]]; if (par[c] >= 0) load[par[c]] += load[c]; if (k % 20000 === 0) yield; }
    const st = new Float32Array(N), PL = new Float64Array((w + 1) * (d + 1)), PN = new Int32Array((w + 1) * (d + 1)), a = w + 1;
    for (let y = 1; y < HL; y++) { let any = false; const o = y * A; for (let z = 0; z < d; z++) { let l = 0, m = 0; for (let x = 0; x < w; x++) { const i = o + z * w + x; if (g[i] > 1 && S[i] === 0) { l += load[i]; m++; any = true; } const k = (z + 1) * a + x + 1; PL[k] = PL[k - a] + l; PN[k] = PN[k - a] + m; } } if (any) for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const i = o + z * w + x; if (g[i] < 2 || S[i]) continue; const xa = Math.max(0, x - R), xb = Math.min(w, x + R + 1), za = Math.max(0, z - R) * a, zb = Math.min(d, z + R + 1) * a; st[i] = (PL[zb + xb] - PL[zb + xa] - PL[za + xb] + PL[za + xa]) / (PN[zb + xb] - PN[zb + xa] - PN[za + xb] + PN[za + xa]); } if (y % 4 === 0) yield; }
    // từng mảng nằm ngang: trọng tâm có nằm trong vùng các chỗ tựa không
    const B = new Uint8Array(N), seen = new Uint8Array(N), bad = []; for (const c0 of ord) {
      if (!S[c0] || seen[c0]) continue; const L = [c0], ct = []; seen[c0] = 1; let mx = 0, W0 = 0, cx = 0, cz = 0; for (let k = 0; k < L.length; k++) { const c = L[k], x = c % w, z = ((c / w) | 0) % d, q = wt[g[c]]; mx = Math.max(mx, S[c]); W0 += q; cx += x * q; cz += z * q; for (const e of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, z > 0 ? c - w : -1, z < d - 1 ? c + w : -1, c - A, c + A]) { if (e < A || e >= N || g[e] < 2 || S[e] === 255) continue; if (!S[e]) ct.push(e); else if (!seen[e]) { seen[e] = 1; L.push(e); } } if (k % 5000 === 4999) yield; }
      if (mx <= 6 || !ct.length) continue; cx /= W0; cz /= W0; let vio = 0, dir = null; for (let k = 0; k < 32; k++) { const X = Math.cos(k * Math.PI / 16), Z = Math.sin(k * Math.PI / 16); let m = -1e9; for (const e of ct) m = Math.max(m, (e % w) * X + (((e / w) | 0) % d) * Z); const v = cx * X + cz * Z - m - 1.5; if (v > vio) { vio = v; dir = [X, Z]; } } if (dir) { for (const c of L) B[c] = 1; if (live) bad.push({ L, ct, dir }); }
    }
    return { g, S, st, B, bad };
  }
  *run(j) {
    const al = (v) => v & ~15, x0 = Math.max(0, al(j.lx - 40)), z0 = Math.max(0, al(j.lz - 40)), W = { x0, z0, w: Math.min(NX, al(j.hx + 56)) - x0, d: Math.min(NZ, al(j.hz + 56)) - z0 }, w = W.w, A = w * W.d, key = [x0, z0, w, W.d].join(); let b = this.base.get(key); if (!b) { const o = yield* this.solve(this.w.orig, W, false); b = { S: o.S, st: o.st, B: o.B, g: o.g }; this.base.set(key, b); if (this.base.size > 4) this.base.delete(this.base.keys().next().value); }
    const o = yield* this.solve(this.w.v, W, true), { g, S, st, bad } = o, N = g.length;
    const I = (c) => x0 + c % w + (z0 + ((c / w) | 0) % W.d) * NX + (((c / A) | 0) + Y0) * SY, F = new Uint8Array(N), sets = [];
    // 2. mất thăng bằng: cả mảng đổ về phía không còn chỗ tựa
    for (const { L, ct } of bad) { let q = 0; for (const c of L) q += b.B[c]; if (q > L.length * 0.5) continue; for (const c of L) F[c] = 1; for (const c of new Set(ct)) { const x = c % w, z = ((c / w) | 0) % W.d, o = c - x - z * w; let m = 0; for (let e = Math.max(0, z - 4); e <= Math.min(W.d - 1, z + 4); e++) for (let f = Math.max(0, x - 4); f <= Math.min(w - 1, x + 4); f++) if (g[o + e * w + f] > 1 && !S[o + e * w + f]) m++; if (m <= 10) F[c] = 1; } } // đầu cột mảnh gãy theo mái
    yield; // 1. vươn quá xa
    for (let c = A; c < N; c++) { const s = S[c]; if (g[c] < 2 || !s || s === 255 || F[c] || b.S[c] === 255 && b.g[c] > 1) continue; const s0 = b.g[c] > 1 ? b.S[c] : 0; if (s > sp[g[c]] && s > s0 + 4 || s > sp[g[c]] * 1.6 && s > s0) F[c] = 1; }
    const cap = (c) => Math.max(cp[g[c]], b.st[c] * 2.1); // 3. chỗ tựa bị nghiền
    let wr = 1, wc = -1; for (let c = A; c < N; c++) if (st[c] && st[c] > cp[g[c]] && !F[c]) { const r = st[c] / cap(c); if (r > wr && MAT[g[c]].hp !== Infinity) { wr = r; wc = c; } } yield;
    for (let c0 = A; c0 < N; c0++) { if (F[c0] !== 1) continue; const L = [c0], ct = []; F[c0] = 2; for (let k = 0; k < L.length; k++) { const c = L[k], x = c % w, z = ((c / w) | 0) % W.d; for (const e of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, z > 0 ? c - w : -1, z < W.d - 1 ? c + w : -1, c - A, c + A]) { if (e < A || e >= N || g[e] < 2) continue; if (F[e] === 1) { F[e] = 2; L.push(e); } else if (!F[e] && S[e] !== 255) ct.push(e); } } sets.push([L, ct]); }
    this.log?.push({ sets: sets.map((s) => s[0].length), wr: +wr.toFixed(2) }); let hit = false;
    for (const [L, ct] of sets) { const l = L.map(I).filter((i) => this.w.v[i] > 1 && MAT[this.w.v[i]].hp !== Infinity); if (!l.length) continue; hit = true; this.w.dropSet(l, this.hinge(L, ct, W)); }
    if (wc >= 0) { const X = wc % w, Z = ((wc / w) | 0) % W.d, Yc = (wc / A) | 0, out = []; for (let y = Math.max(1, Yc - 1); y <= Math.min(HL - 1, Yc + 1); y++) for (let z = Math.max(0, Z - 14); z < Math.min(W.d, Z + 15); z++) for (let x = Math.max(0, X - 14); x < Math.min(w, X + 15); x++) { const c = x + z * w + y * A; if (g[c] > 1 && !S[c] && st[c] / cap(c) > Math.max(1, wr * 0.8)) { const i = I(c); if (this.w.v[i] > 1 && MAT[this.w.v[i]].hp !== Infinity) out.push(i, this.w.v[i]); } } if (out.length) { hit = true; this.w.crushSet(out); this.onCrush(out); } }
    if (hit) this.add(j.lx, j.lz, j.hx, j.hz, 0.16);
  }
  hinge(L, ct, W) { // còn dính một phía thì gập xuống quanh mép gãy, dính nhiều phía hoặc không dính thì rơi thẳng
    if (!ct.length || L.length < 60) return {}; const A = W.w * W.d, m = (Q) => { let x = 0, y = 0, z = 0; for (const c of Q) { x += c % W.w; z += ((c / W.w) | 0) % W.d; y += (c / A) | 0; } const n = Q.length; return new V3((W.x0 + x / n + 0.5) * VS, (y / n + Y0 + 0.5) * VS, (W.z0 + z / n + 0.5) * VS); }; const p = m(ct), c = m(L), dir = new V3(c.x - p.x, 0, c.z - p.z), l = dir.length(); if (l < 0.9) return {}; dir.multiplyScalar(1 / l); if (Math.abs(dir.x) > 0.93) dir.set(Math.sign(dir.x), 0, 0); else if (Math.abs(dir.z) > 0.93) dir.set(0, 0, Math.sign(dir.z)); return { hinge: { p, dir, ax: new V3(dir.z, 0, -dir.x) } };
  }
}
