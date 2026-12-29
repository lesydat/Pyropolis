// Bộ công cụ dựng bản đồ: hộp voxel, nhà, mái, cầu thang, cửa, đèn, dây leo
import { VS, NX, NY, NZ, SY, SZ, M } from './voxel.js';
import { rng, hash } from './util.js';
import { T } from './items.js';
export const G = 4;
// Trả về các hàm dựng hình dùng chung cho mọi bản đồ
export function kit(W, I, seed) {
  const V = W.v, R = rng(seed), v = (a) => Math.round(a / VS), PI = Math.PI;
  const box = (x0, y0, z0, x1, y1, z1, m) => { x0 = Math.max(0, v(x0)); x1 = Math.min(NX, v(x1)); y0 = Math.max(0, v(y0)); y1 = Math.min(NY, v(y1)); z0 = Math.max(0, v(z0)); z1 = Math.min(NZ, v(z1)); for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) { const a = z * SZ + y * SY; V.fill(m, a + x0, a + x1); } };
  const at = (x, y, z) => Math.floor(x / VS + 1e-4) + Math.floor(z / VS + 1e-4) * SZ + Math.floor(y / VS + 1e-4) * SY;
  const setv = (x, y, z, m) => { if (x >= 0 && z >= 0 && y >= 0 && x < NX && z < NZ && y < NY) V[x + z * SZ + y * SY] = m; };
  const lamp = (it, p) => { it.lamp = { x: it.p.x, y: it.p.y, z: it.p.z, p, off: false }; W.lamps.push(it.lamp); return it; };
  // hướng: s nam(+z) n bắc e đông w tây
  const DIR = { s: { ry: 0, n: [0, 1], t: [1, 0] }, n: { ry: PI, n: [0, -1], t: [-1, 0] }, e: { ry: PI / 2, n: [1, 0], t: [0, -1] }, w: { ry: -PI / 2, n: [-1, 0], t: [0, 1] } };
  const glassList = [];
  function wallPt(b, side) { return side === 's' ? (a) => [b.x0 + a, b.z1 - 0.25] : side === 'n' ? (a) => [b.x0 + a, b.z0 + 0.25] : side === 'e' ? (a) => [b.x1 - 0.25, b.z0 + a] : (a) => [b.x0 + 0.25, b.z0 + a]; }
  function cut(side, cx, cz, w, y0, y1, arch, dep = 0.25) { const ew = side === 'e' || side === 'w', d = dep; if (!arch) { if (ew) box(cx - d, y0, cz - w / 2, cx + d, y1, cz + w / 2, 0); else box(cx - w / 2, y0, cz - d, cx + w / 2, y1, cz + d, 0); return; } const r = w / 2, sy = y1 - r; cut(side, cx, cz, w, y0, sy, false, dep); for (let y = v(sy); y < v(y1) + 1; y++) for (let k = -v(r); k < v(r); k++) { const a = (k + 0.5) * VS, b = (y + 0.5) * VS - sy; if (a * a + b * b < (r + 0.1) ** 2) for (let q = -v(d); q < v(d); q++) ew ? setv(v(cx) + q, y, v(cz) + k, 0) : setv(v(cx) + k, y, v(cz) + q, 0); } }
  function windowAt(side, cx, cz, y, sh, glass = true) { // tâm cửa sổ trong lớp tường, y: bậu
    const D = DIR[side], cy = y + 0.75, o = D.ry; cut(side, cx, cz, 1, y, y + 1.5, false); const an = at(cx, y - 0.1, cz);
    I.put('frame', cx, cy, cz, o, { fix: 1, anchor: an }); if (glass) I.put('glass', cx, cy, cz, o, { fix: 1, anchor: an });
    if (sh) for (const s of [-1, 1]) { const x = cx + D.t[0] * s * 0.9 + D.n[0] * 0.3, z = cz + D.t[1] * s * 0.9 + D.n[1] * 0.3; I.put(sh, x, cy, z, o + s * 0.09, { fix: 1, anchor: at(x - D.n[0] * 0.2, cy, z - D.n[1] * 0.2) }); }
  }
  function fakeWindow(side, x, z, y, sh) { const D = DIR[side], an = at(x - D.n[0] * 0.2, y + 0.75, z - D.n[1] * 0.2); I.put('frame', x - D.n[0] * 0.22, y + 0.75, z - D.n[1] * 0.22, D.ry, { fix: 1, anchor: an }); for (const s of [-1, 1]) I.put(sh, x + D.t[0] * s * 0.26 + D.n[0] * 0.05, y + 0.75, z + D.t[1] * s * 0.26 + D.n[1] * 0.05, D.ry, { fix: 1, anchor: an }); }
  function roof(b, y, o) { // mái dốc voxel + ngói; sống mái theo trục dài
    const { x0, z0, x1, z1 } = b, alongX = o.ridge ? o.ridge === 'x' : x1 - x0 >= z1 - z0, sl = o.slope || 0.36, half = (alongX ? z1 - z0 : x1 - x0) / 2, ang = Math.atan(sl), L0 = alongX ? x0 : z0, L1 = alongX ? x1 : z1, C = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2;
    for (let a = 0; a < v(half); a++) { const h = Math.floor((a + 0.5) * sl); for (const s of [-1, 1]) { const c = s < 0 ? v(C - half) + a : v(C + half) - 1 - a; for (let l = v(L0); l < v(L1); l++) { const end = l < v(L0) + 2 || l >= v(L1) - 2; for (let k = end ? 0 : Math.max(0, h - 1); k <= h; k++) alongX ? setv(l, v(y) + k, c, k === h ? (o.mat || M.ROOF) : end ? o.wall : M.BEAM) : setv(c, v(y) + k, l, k === h ? (o.mat || M.ROOF) : end ? o.wall : M.BEAM); } } }
    const n = Math.ceil((half + 0.35) / Math.cos(ang)), cs = Math.cos(ang), tl = (half + 0.35) / cs / n; // số hàng ngói
    for (const s of [-1, 1]) for (let r = 0; r < n; r++) { const d = (r + 0.5) * tl * cs - 0.35; for (let l = L0 + 0.5; l < L1; l++) { const c = C + s * (half - d), yy = y + d * sl + 0.3, an = at(alongX ? l : Math.min(Math.max(c, x0 + 0.1), x1 - 0.1), y + Math.max(0, Math.floor(Math.max(0, d) / VS * sl)) * VS + 0.1, alongX ? Math.min(Math.max(c, z0 + 0.1), z1 - 0.1) : l); I.put(o.item || 'roof', alongX ? l : c, yy, alongX ? c : l, alongX ? (s > 0 ? 0 : PI) : (s > 0 ? PI / 2 : -PI / 2), { rx: ang, fix: 1, anchor: V[an] > 1 ? an : null, s: { x: 1, y: 1, z: tl * 1.05 } }); } }
    for (let l = L0 + 0.5; l < L1; l++) { const Y = y + half * sl + 0.36, an = at(alongX ? l : C, y + Math.floor((v(half) - 0.5) * sl) * VS + 0.1, alongX ? C : l); I.put(o.item ? 'boNoc' : 'ridge', alongX ? l : C, Y, alongX ? C : l, alongX ? 0 : PI / 2, { fix: 1, anchor: an }); }
  }
  // Nhà: vỏ 2 voxel (vữa ngoài, vữa trắng trong), sàn gỗ + gạch, gờ đá, cửa sổ tự động
  function bld(b) {
    const { x0, z0, x1, z1, wall } = b, y0 = b.y ?? G, fl = b.fl || [3.25, 3], sh = b.sh || 'shutG'; let y = y0; b.lv = [];
    box(x0 + 0.5, y0 - 0.25, z0 + 0.5, x1 - 0.5, y0, z1 - 0.5, b.floor || M.COTTO);
    fl.forEach((h, k) => { const y1 = y + h; b.lv.push(y); box(x0, y, z0, x1, y1, z1, wall); box(x0 + 0.25, y, z0 + 0.25, x1 - 0.25, y1, z1 - 0.25, M.WHITE); box(x0 + 0.5, y, z0 + 0.5, x1 - 0.5, y1 - 0.5, z1 - 0.5, 0);
      const alongX = x1 - x0 < z1 - z0; box(x0 + 0.5, y1 - 0.5, z0 + 0.5, x1 - 0.5, y1 - 0.25, z1 - 0.5, M.PLANK); box(x0 + 0.5, y1 - 0.25, z0 + 0.5, x1 - 0.5, y1, z1 - 0.5, k < fl.length - 1 ? M.COTTO : M.PLANK);
      if (alongX) for (let z = z0 + 1.5; z < z1 - 1; z += 1.75) box(x0 + 0.5, y1 - 0.75, z, x1 - 0.5, y1 - 0.5, z + 0.25, M.BEAM); else for (let x = x0 + 1.5; x < x1 - 1; x += 1.75) box(x, y1 - 0.75, z0 + 0.5, x + 0.25, y1 - 0.5, z1 - 0.5, M.BEAM); y = y1; });
    const top = y; b.top = top;
    const ring = (yy, m, o = 0.25) => { box(x0 - o, yy, z0 - o, x1 + o, yy + 0.25, z0, m); box(x0 - o, yy, z1, x1 + o, yy + 0.25, z1 + o, m); box(x0 - o, yy, z0, x0, yy + 0.25, z1, m); box(x1, yy, z0, x1 + o, yy + 0.25, z1, m); };
    if (!b.plain) { for (let k = 1; k < fl.length; k++) ring(b.lv[k] - 0.25, M.TRAV); ring(top - 0.25, M.TRAV); }
    const shell = (x, yy, z, m) => { if (V[at(x, yy, z)] === wall) V[at(x, yy, z)] = m; };
    for (let x = x0 + 0.1; x < x1; x += 0.25) for (let h = 0; h < 0.75; h += 0.25) { shell(x, y0 + h, z0 + 0.1, M.TRAV); shell(x, y0 + h, z1 - 0.1, M.TRAV); } for (let z = z0 + 0.1; z < z1; z += 0.25) for (let h = 0; h < 0.75; h += 0.25) { shell(x0 + 0.1, y0 + h, z, M.TRAV); shell(x1 - 0.1, y0 + h, z, M.TRAV); }
    for (let h = 0.75, i = 0; h < top - y0 - 0.25; h += 0.25, i++) { const w = (i >> 1) & 1 ? 2 : 3; for (let k = 0; k < w; k++) for (const [cx, sx] of [[x0 + 0.1, 1], [x1 - 0.1, -1]]) for (const [cz, sz] of [[z0 + 0.1, 1], [z1 - 0.1, -1]]) { shell(cx + sx * k * 0.25, y0 + h, cz, M.TRAV); shell(cx, y0 + h, cz + sz * k * 0.25, M.TRAV); } }
    if (b.roof !== 'none') roof(b, top, { wall, ridge: b.ridge, slope: b.slope }); else { ring(top, M.TRAV, 0); box(x0, top, z0, x1, top + 0.75, z1, wall); box(x0 + 0.25, top, z0 + 0.25, x1 - 0.25, top + 0.75, z1 - 0.25, 0); }
    b.used = { s: [], n: [], e: [], w: [] }; return b;
  }
  function open(b, side, a, type, o = {}) { // cửa/vòm tại vị trí a dọc tường
    const f = o.f || 0, y = b.lv[f] + (o.dy || 0), [cx, cz] = wallPt(b, side)(a), D = DIR[side], w = o.w || 1.5, h = o.h || (type === 'arch' ? 2.4 + w / 4 : 2.5); b.used[side].push([a, w / 2 + 0.3, f]);
    if (type === 'arch') { const H = o.h || 1.9 + w / 2; cut(side, cx, cz, w, y, y + H, true); const nm = { 1.5: 'arch15', 2: 'arch20', 3: 'arch30' }[w]; if (nm) I.put(nm, cx, y + H - w / 2, cz, D.ry, { fix: 1, anchor: at(cx, y + H + 0.3, cz) }); return; }
    cut(side, cx, cz, w, y, y + h, false); if (type === 'door') { I.put(o.k || 'door', cx, y + 1.22, cz, D.ry, { fix: 1, anchor: at(cx - D.t[0] * 0.9, y + 1, cz - D.t[1] * 0.9), sgn: o.sgn || 1 }); if (!o.bare) for (const s of [-1, 1]) { const px = cx + D.t[0] * s * 0.875 + D.n[0] * 0.125, pz = cz + D.t[1] * s * 0.875 + D.n[1] * 0.125; for (let k = 0; k < 2.75; k += 0.25) if (V[at(px, y + k, pz)] === b.wall) V[at(px, y + k, pz)] = M.TRAV; } }
  }
  function autoWin(b, sides = 'nsew', o = {}) {
    for (const s of sides) { const len = s === 'n' || s === 's' ? b.x1 - b.x0 : b.z1 - b.z0, n = Math.max(1, Math.floor((len - 1.5) / (o.gap || 3.25))); b.lv.forEach((y, f) => { for (let i = 0; i < n; i++) { const a = Math.round((len / n * (i + 0.5)) * 4) / 4; if (b.used[s].some(([p, w, g]) => g === f && Math.abs(p - a) < w + 1.4)) continue; if ((o.skip || []).includes(s + f)) continue; const [cx, cz] = wallPt(b, s)(a); windowAt(s, cx, cz, y + 1, b.sh || 'shutG'); if (f > 0 && R() < 0.45) { const D = DIR[s]; I.put('pot', cx + D.n[0] * 0.42, y + 1.17, cz + D.n[1] * 0.42, R() * 6, { fix: 1, anchor: at(cx, y + 0.9, cz) }); } } }); }
  }
  // cầu thang đặc: bắt đầu (x,z), lên theo hướng d; dài 0.5m/bậc
  function stair(x, z, d, w, y, h, m = M.TRAV, o = {}) {
    const D = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] }[d], n = Math.round(h / VS), run = o.run || 0.5; // ô khoét sàn phía trên
    const seg = (a0, a1, yy0, yy1, mm) => { const X0 = x + D[0] * a0, X1 = x + D[0] * a1, Z0 = z + D[1] * a0, Z1 = z + D[1] * a1; if (D[0]) box(Math.min(X0, X1), yy0, z, Math.max(X0, X1), yy1, z + w, mm); else box(x, yy0, Math.min(Z0, Z1), x + w, yy1, Math.max(Z0, Z1), mm); };
    seg(0, n * run, y, y + h + 1.5, 0); const from = Math.max(0, Math.floor((h - 0.75 - 2.2) / VS)); seg(from * run, n * run, y + h - 0.75, y + h + 1.75, 0);
    for (let i = 0; i < n; i++) seg(i * run, (i + 1) * run, o.solid ? y : Math.max(y, y + (i - 3) * VS), y + (i + 1) * VS, m);
  }
  const put = (t, x, y, z, ry = R() * 6.28, o) => I.put(t, x, y + (T[t].h ? T[t].h[1] : T[t].ball || 0), z, ry, o);
  const I_h = { crate: 0.45, crateS: 0.28, barrel: 0.45, gas: 0.38, amph: 0.3, pot: 0.14, lemon: 0.27, cypress: 0.3, chair: 0.45, table: 0.37, tableL: 0.38, bench: 0.23, pew: 0.45, shelf: 0.95, bed: 0.35, trayO: 0.08, trayL: 0.08, trayT: 0.08, melon: 0.16, cheese: 0.07, bread: 0.06, bottle: 0.15, bucket: 0.15, sack: 0.32, radio: 0.16, stall: 0.45, cart: 0.4, scooter: 0.5, statue: 0.8, boat: 0.3 };
  const table4 = (x, z, y = G) => { put('table', x, y, z); for (let i = 0; i < 3; i++) { const a = i * 2.09 + R(); put('chair', x + Math.sin(a) * 0.72, y, z + Math.cos(a) * 0.72, a); } put('bottle', x + 0.1, y + 0.75, z + 0.08); };
  const wl = (x, y, z, side) => { const D = DIR[side]; lamp(I.put('wlamp', x + D.n[0] * 0.2, y, z + D.n[1] * 0.2, D.ry, { fix: 1, anchor: at(x - D.n[0] * 0.1, y, z - D.n[1] * 0.1) }), 0.9); };
  const cl = (x, y, z, p = 1.4) => lamp(I.put('clamp', x, y, z, R(), { fix: 1, anchor: at(x, y + 0.55, z) }), p);
  const ivy = (x, y, z, side, w, h) => { const D = DIR[side]; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if (hash(i + x * 4, j, z * 4) < 0.92 - j / h * 0.35) { const X = x + D.t[0] * i * 0.75 + D.n[0] * 0.08, Z = z + D.t[1] * i * 0.75 + D.n[1] * 0.08; const a = at(X - D.n[0] * 0.2, y + j * 0.75, Z - D.n[1] * 0.2); if (V[a] > 1) I.put('ivy', X, y + j * 0.75, Z, D.ry, { fix: 1, anchor: a, rz: R() * 6 }); } };

  return { V, R, v, PI, box, at, setv, lamp, DIR, wallPt, cut, windowAt, fakeWindow, roof, bld, open, autoWin, stair, put, I_h, table4, wl, cl, ivy };
}
