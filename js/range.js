// Thao trường — bãi thử súng, không có địch. Vạch bắn ở phía nam, bắn về phía bắc (-z)
import { VS, M } from './voxel.js';
import { kit, G } from './kit.js';
import { rangeCell } from './signs.js';
export const LINE = 76; // vạch bắn
export function buildRange(W, I) {
  const { R, PI, box, at, lamp, put, wl, cl, roof, stair, cut, windowAt, bld, open, autoWin } = kit(W, I, 909);
  // ===== Nền, đường đi, bờ đất chắn đạn =====
  box(0, 0, 0, 96, 0.75, 96, M.BED); box(0, 0.75, 0, 96, G - 0.25, 96, M.DIRT); box(0, G - 0.25, 0, 96, G, 96, M.DIRT);
  box(4, G - 0.25, LINE - 2, 92, G, 92, M.HEX); for (const x of [34.5, 61]) box(x, G - 0.25, 8, x + 2, G, LINE - 2, M.COBBLE); for (const d of [10, 25, 50]) box(37, G - 0.25, LINE - d - 0.25, 60.5, G, LINE - d, M.KEM);
  const berm = (x0, z0, x1, z1) => { for (let i = 0; i < 5; i++) { const k = (4 - i) * 0.9; box(x0 - (x0 > 4 ? k : 0), G + i * 1.25, z0 - (z0 > 4 ? k : 0), x1 + (x1 < 92 ? k : 0), G + (i + 1) * 1.25, z1 + (z1 < 92 ? k : 0), M.DIRT); } };
  berm(0, 0, 96, 3); berm(0, 0, 3, 96); berm(93, 0, 96, 96); box(0, G, 92, 96, G + 5, 96, M.BED); box(0, G, 91.5, 96, G + 5, 92, M.BETONG);
  box(0, 0.75, 0, 96, G + 7, 1.25, M.BED); box(0, 0.75, 0, 1.25, G + 7, 96, M.BED); box(94.75, 0.75, 0, 96, G + 7, 96, M.BED);
  // ===== Mái che vạch bắn: cột bê tông, vì kèo thép =====
  for (let x = 8; x <= 88; x += 10) { box(x, G, 79, x + 0.5, G + 3.5, 79.5, M.BETONG); box(x, G, 87, x + 0.5, G + 3.5, 87.5, M.BETONG); box(x, G + 3.5, 77, x + 0.5, G + 3.75, 88.5, M.THEP); } box(7, G + 3.75, 76.5, 90, G + 4, 89, M.TON);
  for (let x = 13; x < 88; x += 10) cl(x, G + 3.7, 83, 1.3);
  // bàn đặt súng: chân bê tông, mặt gỗ
  const rack = [], ids = ['glock', 'usp', 'p228', 'doppia', 'fiveseven', 'toro', 'mac10', 'tmp', 'calabrone', 'ump', 'p90', 'm3', 'xm', 'galil', 'famas', 'lupo', 'falco', 'sg552', 'aug', 'scout', 'aquila', 'g3', 'sg550', 'martello']; box(39, G, LINE - 0.5, 59.5, G + 0.75, LINE + 0.25, M.BETONG); box(38.75, G + 0.75, LINE - 0.75, 59.75, G + 1, LINE + 0.5, M.PLANK);
  ids.forEach((id, i) => rack.push({ id, p: [i < 12 ? 39.3 + i * 0.765 : 50.6 + (i - 12) * 0.8, G + 1.06, LINE - 0.1] })); box(48, G, LINE - 0.5, 50, G + 1, LINE + 0.25, 0); box(48, G, LINE - 0.75, 50, G + 1, LINE + 0.5, 0);
  const sign = (x, y, z, i, ry = 0, w = 1.6) => { const it = I.put('bien', x, y, z, ry, { fix: 1, anchor: at(x, y - 0.4, z), col: rangeCell(i), s: { x: w / 2.6, y: w / 2.6 * 1.5, z: 1 } }); return it; };
  // ===== Khu bia: 10, 25, 50, 66 m =====
  const post = (x, z, i) => { box(x - 0.125, G, z - 0.125, x + 0.125, G + 1.75, z + 0.125, M.BEAM); sign(x, G + 1.6, z + 0.2, i, 0, 1.3); };
  [[LINE - 10, 9], [LINE - 25, 10], [LINE - 50, 11]].forEach(([z, i]) => post(37.8, z, i));
  for (const [z, xs] of [[LINE - 10, [41, 44, 53, 56]], [LINE - 25, [41, 45, 53, 57]], [LINE - 50, [42, 46, 52, 56]], [10, [44, 49, 54]]]) for (const x of xs) { box(x - 0.25, G - 0.25, z - 0.25, x + 0.25, G + 0.25, z + 0.25, M.BETONG); I.put('biaNguoi', x, G + 0.25 + 0.92, z, 0, { fix: 1, anchor: at(x, G, z), dist: LINE - z }); }
  for (const [x, z] of [[48.9, LINE - 25], [49, LINE - 50], [58.6, LINE - 50]]) { for (const s of [-0.75, 0.625]) box(x + s, G, z, x + s + 0.125, G + 2.25, z + 0.25, M.THEP); box(x - 0.75, G + 2.25, z, x + 0.75, G + 2.5, z + 0.25, M.THEP); I.put('biaThep', x, G + 1.45, z + 0.12, 0, { fix: 1, anchor: at(x, G + 2.3, z + 0.1), dist: LINE - z }); }
  const nga = [], chay = []; for (const x of [47.2, 48.6, 50]) nga.push(I.put('biaNga', x, G + 0.45, LINE - 15, 0, { fix: 1, anchor: at(x, G - 0.1, LINE - 15), dist: 15 }));
  chay.push({ it: I.put('biaNguoi', 49, G + 1.15, LINE - 35, 0, { fix: 1, anchor: at(49, G - 0.1, LINE - 35), dist: 35 }), x0: 40, x1: 58, v: 3 }); box(39, G - 0.25, LINE - 35.25, 59, G, LINE - 34.75, M.THEP); box(39, G, LINE - 34.5, 59, G + 0.25, LINE - 34, M.BETONG);
  // ===== Khu vật liệu: tường mẫu cách vạch bắn 14 m, mỗi loại một tấm và một cột =====
  const mats = [[M.PLANK, 0.25], [M.VANG, 0.5], [M.BRICK, 0.5], [M.DAX, 0.5], [M.BETONG, 0.5], [M.TON, 0.25], [M.THEP, 0.25]]; mats.forEach(([m, t], i) => { const x = 8 + i * 3.6, z = LINE - 14; box(x, G, z, x + 2.25, G + 2.5, z + t, m); box(x + 0.75, G, z - 8, x + 1.5, G + 3, z - 7.25, m); box(x + 0.5, G, z + 2, x + 1.75, G + 0.5, z + 2.25, M.BETONG); I.put('bien', x + 1.1, G + 0.72, z + 2.1, 0, { fix: 1, anchor: at(x + 1.1, G + 0.3, z + 2.1), col: rangeCell(i), s: { x: 0.62, y: 0.9, z: 1 } }); });
  // kính và đồ dễ vỡ
  for (let i = 0; i < 4; i++) { const x = 9 + i * 1.6, z = LINE - 32; box(x - 0.5, G, z - 0.25, x + 0.5, G + 0.75, z + 0.25, M.BRICK); I.put('glass', x, G + 1.5, z, 0, { fix: 1, anchor: at(x, G + 0.6, z) }); } sign(17, G + 1.2, LINE - 31.5, 7, 0, 1.4); box(16.875, G, LINE - 31.75, 17.125, G + 1.25, LINE - 31.5, M.BEAM);
  put('tableL', 21, G, LINE - 30, 0); put('tableL', 24, G, LINE - 30, 0); for (let i = 0; i < 7; i++) put(['amph', 'bottle', 'pot', 'amph', 'bottle', 'pot', 'amph'][i], 20.4 + i * 0.7, G + 0.76, LINE - 30, 0);
  for (const [x, z, y] of [[27.5, 46, 0], [28.5, 46, 0], [28, 46, 0.9], [30, 47, 0]]) put('crate', x, G + y, z, 0.1); put('barrel', 31.4, G, 46); put('barrel', 32.2, G, 46.4); for (const [x, z] of [[21, 52], [22, 52.4], [23, 51.8]]) put(I.has('gheD') ? 'gheD' : 'chair', x, G, z, x);
  // ===== Khu công trình: bốn cột gạch, bốn cột bê tông =====
  const structs = []; const pav = (cx, cz, col, base, roofM, item) => { const X0 = cx - 4, X1 = cx + 4, Z0 = cz - 3.5, Z1 = cz + 3.5, h = 3.5, cols = []; box(X0, G - 0.25, Z0, X1, G, Z1, M.HEX); for (const sx of [0, 1]) for (const sz of [0, 1]) { const x = sx ? X1 - 1 : X0 + 0.25, z = sz ? Z1 - 1 : Z0 + 0.25; box(x, G, z, x + 0.75, G + h, z + 0.75, col); box(x - 0.25, G, z - 0.25, x + 1, G + 0.5, z + 1, base); cols.push([x, z, x + 0.75, z + 0.75]); } box(X0, G + h, Z0, X1, G + h + 0.5, Z1, col === M.BETONG ? M.BETONG : M.BEAM); roof({ x0: X0 - 0.5, x1: X1 + 0.5, z0: Z0 - 0.5, z1: Z1 + 0.5 }, G + h + 0.5, { wall: M.KEM, ridge: 'x', slope: 0.5, item, mat: roofM }); structs.push({ box: [X0 - 0.5, Z0 - 0.5, X1 + 0.5, Z1 + 0.5], cols, y0: G + 0.5, y1: G + h - 0.25, top: G + 9, need: 2 }); };
  pav(71, 52, M.BRICK, M.DAX, M.ROOF, 'roof'); pav(83, 52, M.BETONG, M.BETONG, M.ROOF, 'roof'); pav(83, 28, M.GOX, M.DAX, M.ROOF, 'roof');
  // xe và bình gas: cách nhau đủ để nổ từng chiếc hoặc dây chuyền
  put('otoX', 68, G, 33, 0.4); put('otoK', 74.5, G, 32, -0.5); put('otoX', 71, G, 20, PI / 2); for (const [t, x, z] of [['xemayD', 66, 38.5], ['xemayX', 67.4, 38.6], ['xemayT', 75, 24]]) put(t, x, G, z, 0.3); for (const [x, z] of [[78.5, 41], [79, 41.4], [64.5, 26]]) put('gas', x, G, z); sign(65.6, G + 1.6, LINE - 14, 8, 0, 1.6); box(65.5, G, LINE - 14.25, 65.75, G + 1.75, LINE - 14, M.BEAM);
  // ===== Nhà tập: thử súng trong nhà, khói, chỗ tối =====
  const b = bld({ x0: 9, z0: 16, x1: 21, z1: 27, wall: M.VANG, fl: [3.25, 3], sh: 'shutG', floor: M.COTTO, roof: 'none' }); open(b, 's', 6, 'arch', { w: 2 }); open(b, 'e', 5.5, 'door', { k: 'doorG' }); autoWin(b, ['n', 's', 'w']); for (const [x, z] of [[12.5, 21], [17.5, 21]]) { cl(x, G + 2.3, z, 1.6); cl(x, G + 5.4, z, 1.4); }
  for (const [x, z] of [[25, 22], [25.9, 22], [25, 30]]) put('crate', x, G, z, 0);
  const sp = { x0: 47, z0: 80, x1: 51, z1: 82, yaw: 0, zone: [0, 0, 96, 96] };
  return { spawnA: sp, spawnD: sp, sites: { A: { x: 0, z: 0, y: -50, r: [0, 0, 0, 0], name: '' }, B: { x: 0, z: 0, y: -50, r: [0, 0, 0, 0], name: '' } }, captives: [], rescue: [0, 0, 0, 0], hold: { A: [[49, 82, G]], B: [[49, 82, G]], M: [[49, 82, G]] }, lanes: [[[49, 60]]], structs, crates: null, rack, nga, chay, lever: [36.2, G + 1.1, LINE + 1.5],
    zones: [['Vạch bắn', 4, 74, 92, 92], ['Khu vật liệu', 4, 38, 34.5, 74], ['Khu bia', 36.5, 4, 61, 74], ['Khu công trình', 63, 42, 92, 74], ['Khu xe', 63, 4, 92, 42], ['Nhà tập', 8, 15, 22, 28]], pigeons: [[30, 70]], base: [49, 82], waters: [], names: ['', ''], view: { c: [49, 8.4, 70], r: [16, 14], look: 6 } };
}
