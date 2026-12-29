// Toàn bộ texture được sinh bằng thuật toán lúc tải (không dùng ảnh ngoài)
import * as THREE from 'three';
import { fbm, tn, rng } from './util.js';
export const L = { PLASTER: 0, BRICK: 1, ASHLAR: 2, COBBLE: 3, PLANK: 4, GRAIN: 5, MARBLE: 6, ROOF: 7, RUBBLE: 8, DIRT: 9, COTTO: 10, CHECK: 11, METAL: 12, FABRIC: 13, PLAIN: 14, FLAG: 15, POLISH: 16, ASPH: 17, HEX: 18, TON: 19, BATT: 20, NGOI: 21, CUON: 22, BARK: 23, CONC: 24, EMIT: 31 };
export const NL = 25;
export const TILE = [3, 0.95, 1.9, 2.2, 1.3, 1, 2, 1.2, 1.6, 2.5, 1.5, 2, 0.8, 0.22, 1.2, 3.5, 1.5, 4, 1.6, 1, 2, 1, 1, 1.7]; // kích thước 1 ô lặp (m)
// Vật liệu quét thật (Poly Haven, ambientCG — CC0), đã trộn sẵn thành assets/tex
export async function makeTextures(size, step) {
  const S = size, N = S * S, alb = new Uint8Array(N * 4 * NL), nor = new Uint8Array(N * 4 * NL), MET = { [L.METAL]: 255, [L.TON]: 120, [L.CUON]: 110 }; let done = 0;
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); const read = (im) => { g.drawImage(im, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }; const load = async (u) => { const im = new Image(); im.src = u; await im.decode(); return im; };
  const imgs = await Promise.all(Array.from({ length: NL }, (_, l) => Promise.all([load(`assets/tex/${l}_c.webp`), load(`assets/tex/${l}_n.webp`)]).then(async (r) => { await step(++done / NL * 0.7); return r; })));
  for (let l = 0; l < NL; l++) { const A = l * N * 4, a = read(imgs[l][0]); alb.set(a, A); const n = read(imgs[l][1]), m = MET[l] || 0; for (let p = 0; p < N * 4; p += 4) { alb[A + p + 3] = n[p + 2]; nor[A + p] = n[p]; nor[A + p + 1] = n[p + 1]; nor[A + p + 2] = 255; nor[A + p + 3] = m; } if (l % 4 === 3) await step(0.7 + l / NL * 0.3); }
  const mk = (d, srgb) => { const t = new THREE.DataArrayTexture(d, S, S, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const n2 = new Uint8Array(256 * 256 * 4);
  for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i += 4) { const u = x / 256, v = y / 256; n2[i] = fbm(u, v, 6, 5, 201) * 255; n2[i + 1] = fbm(u, v, 24, 3, 211) * 255; n2[i + 2] = fbm(u, v, 12, 4, 221, 2) * 255; n2[i + 3] = tn(u * 64, v * 64, 64, 64, 9) * 255; }
  const noise = new THREE.DataTexture(n2, 256, 256); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.magFilter = THREE.LinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true;
  return { albedo: mk(alb, true), normal: mk(nor, false), noise };
}
function canvas(s, h = s) { const c = document.createElement('canvas'); c.width = s; c.height = h; return [c, c.getContext('2d')]; }
export function leafTexture(kind) {
  const [c, g] = canvas(256), R = rng(kind.length * 77 + 5);
  const pal = { ivy: ['#2f4d22', '#3f6429', '#527a33', '#26401c'], cypress: ['#22381f', '#2c4726', '#36552c'], lemon: ['#33561f', '#47702a', '#5d8a35', '#2b4a1b'], ger: ['#3c6428', '#4f7c33', '#2f5220'], da: ['#2c4a22', '#3a5f2b', '#4a7434', '#20381a'], bang: ['#4c7030', '#5f8a3a', '#7a9a40', '#a8662e', '#3b5a26'], lieu: ['#5d7f36', '#749545', '#4c6c2d'], sen: ['#3f6f3c', '#4f8448', '#356034'] }[kind];
  g.clearRect(0, 0, 256, 256);
  const leaf = (x, y, r, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r * 0.75, -r * 0.2, 0, r); g.quadraticCurveTo(-r * 0.75, -r * 0.2, 0, -r); g.fill(); g.strokeStyle = 'rgba(210,230,150,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.restore(); };
  const n = kind === 'cypress' ? 420 : kind === 'lieu' ? 0 : 210; if (kind === 'lieu') for (let s = 0; s < 13; s++) { const x0 = 12 + s * 19 + R() * 8; g.strokeStyle = '#6b6a3a'; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 4, 250); g.stroke(); for (let y = 4; y < 246 - R() * 40; y += 7) leaf(x0 + y * 0.016 + (R() - 0.5) * 8, y + 6, 11, 0.5 * (R() < 0.5 ? 1 : -1), pal[(R() * 3) | 0]); }
  for (let i = 0; i < n; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; leaf(x, y, kind === 'cypress' ? 9 : 10 + R() * 11, R() * 6.28, pal[(R() * pal.length) | 0]); }
  if (kind === 'ger') for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 100, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.fillStyle = ['#d8263a', '#ef4f5f', '#c21a30'][(R() * 3) | 0]; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.256) * 6, y + Math.sin(k * 1.256) * 6, 5, 0, 7); g.fill(); } }
  if (kind === 'lemon') for (let i = 0; i < 9; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 90; g.fillStyle = '#f2c926'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 9, 12, R() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Atlas hạt 4x2: khói, tia lửa, lửa, chớp nòng, bụi đá, giọt, vòng, chấm mềm
export function particleTexture() {
  const S = 128, [c, g] = canvas(S * 4, S * 2), R = rng(3);
  const soft = (x, y, r, a, col = '255,255,255') => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const cell = (i, f) => { g.save(); g.beginPath(); g.rect((i % 4) * S, (i >> 2) * S, S, S); g.clip(); g.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); f(); g.restore(); };
  cell(0, () => { for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * 30; const k = 170 + R() * 85 | 0; soft(Math.cos(a) * d, Math.sin(a) * d, 14 + R() * 18, 0.16, `${k},${k},${k}`); } });
  cell(1, () => { soft(0, 0, 60, 0.35); soft(0, 0, 18, 1); });
  cell(2, () => { for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = R() * 26; soft(Math.cos(a) * d, Math.sin(a) * d + 6, 8 + R() * 20, 0.22); } });
  cell(3, () => { for (let i = 0; i < 9; i++) { g.save(); g.rotate(i * 0.7 + R() * 0.4); const l = 28 + R() * 32; const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -7); g.lineTo(l, 0); g.lineTo(0, 7); g.fill(); g.restore(); } soft(0, 0, 34, 1); });
  cell(4, () => { for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = R() * 38, k = 150 + R() * 105 | 0; soft(Math.cos(a) * d, Math.sin(a) * d, 3 + R() * 14, 0.3, `${k},${k},${k}`); } });
  cell(5, () => { for (let i = 0; i < 18; i++) { const a = R() * 6.28, d = R() * 34; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + R() * 8, 0, 7); g.fill(); } });
  cell(6, () => { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.stroke(); });
  cell(7, () => soft(0, 0, 62, 1));
  return new THREE.CanvasTexture(c);
}
export function holeTexture() {
  const [c, g] = canvas(128), R = rng(9);
  const q = g.createRadialGradient(64, 64, 4, 64, 64, 60); q.addColorStop(0, 'rgba(10,8,6,1)'); q.addColorStop(0.22, 'rgba(24,20,16,.95)'); q.addColorStop(0.34, 'rgba(150,138,122,.75)'); q.addColorStop(0.6, 'rgba(120,110,98,.25)'); q.addColorStop(1, 'rgba(90,80,70,0)');
  g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(20,16,12,.7)';
  for (let i = 0; i < 7; i++) { let a = R() * 6.28, x = 64 + Math.cos(a) * 14, y = 64 + Math.sin(a) * 14; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (R() - 0.5) * 0.8; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
