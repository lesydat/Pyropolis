// Hàm toán và nhiễu dùng chung
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(x, y, z = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const md = (a, n) => ((a % n) + n) % n;
// Nhiễu giá trị lặp được theo chu kỳ px, py
export function tn(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = md(xi, px), x1 = md(xi + 1, px), y0 = md(yi, py), y1 = md(yi + 1, py);
  const a = hash(x0, y0, s), b = hash(x1, y0, s), c = hash(x0, y1, s), d = hash(x1, y1, s);
  return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
}
export function fbm(u, v, p, oct, s, py = p) {
  let a = 0.5, r = 0, n = 0;
  for (let i = 0; i < oct; i++) { r += a * tn(u * p, v * py, p, py, s + i); n += a; a *= 0.5; p *= 2; py *= 2; }
  return r / n;
}
// Worley lặp được; trả về [F1, F2, id]
const W = [0, 0, 0];
export function worley(u, v, p, s, jit = 1) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let f1 = 9, f2 = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = md(xi + i, p), cy = md(yi + j, p);
    const dx = xi + i + 0.5 + (hash(cx, cy, s) - 0.5) * jit - x, dy = yi + j + 0.5 + (hash(cx, cy, s + 7) - 0.5) * jit - y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; id = hash(cx, cy, s + 3); } else if (d < f2) f2 = d;
  }
  W[0] = f1; W[1] = f2; W[2] = id; return W;
}
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (a) => a[(Math.random() * a.length) | 0];
