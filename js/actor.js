// Thực thể sống (người chơi, bot, con tin): di chuyển, va chạm, túi đồ
import * as THREE from 'three';
import { VS } from './voxel.js';
import { WP } from './weapons.js';
import { clamp, damp, lerp, rand } from './util.js';
const R = 0.3;
export class Actor {
  constructor(game, team, name) {
    this.g = game; this.team = team; this.name = name; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.crouch = 0; this.ground = true; this.hp = 100; this.armor = 0; this.helmet = false; this.kit = false; this.money = 800; this.alive = false; this.k = 0; this.d = 0; this.as = 0; this.score = 0;
    this.in = { f: 0, s: 0, jump: false, crouch: false, walk: false, fire: false, alt: false }; this.inv = { 1: null, 2: null, 3: 'mazza', 4: [], 5: [] }; this.ammo = {}; this.cur = 'mazza'; this.prev = null; this.cd = 0; this.sw = 0; this.relT = 0; this.reloading = false; this.shots = 0; this.lastShot = 0; this.punch = { p: 0, y: 0 }; this.zoom = 0; this.blind = 0; this.stepD = 0; this.stepUp = 0; this.fallV = 0; this.slow = 0; this.dmgBy = new Map(); this.fresh = true; this.C = { top: 0, bot: 99 }; this.land = 0;
  }
  get def() { return WP[this.cur]; } get h() { return lerp(1.78, 1.24, this.crouch); } get eyeH() { return lerp(1.62, 1.08, this.crouch); } eye(o = new THREE.Vector3()) { return o.set(this.pos.x, this.pos.y + this.eyeH, this.pos.z); }
  fwd(o = new THREE.Vector3()) { const c = Math.cos(this.pitch); return o.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  collide(x, y, z, h = this.h) {
    const w = this.g.world, C = this.C; C.top = -1; C.bot = 99; C.it = null; let hit = false; const x0 = Math.floor((x - R) / VS), x1 = Math.floor((x + R) / VS), z0 = Math.floor((z - R) / VS), z1 = Math.floor((z + R) / VS), y0 = Math.floor((y + 0.001) / VS), y1 = Math.floor((y + h) / VS);
    for (let Y = y0; Y <= y1; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0; X <= x1; X++) if (w.get(X, Y, Z) > 1) { hit = true; const t = (Y + 1) * VS, b = Y * VS; if (t > C.top) C.top = t; if (b < C.bot) C.bot = b; }
    if (Math.abs(x - this.nx) > 0.9 || Math.abs(z - this.nz) > 0.9 || this.nt !== this.g.t) { this.nx = x; this.nz = z; this.nt = this.g.t; this.near = this.g.items.block.filter((i) => { const b = i.bb; return x + 1.5 > b[0] && x - 1.5 < b[3] && z + 1.5 > b[2] && z - 1.5 < b[5]; }); }
    for (const i of this.near) { if (i.st === 3 || i.held || (i.d.door && (i.open > 0.25 || i.want))) continue; const b = i.bb; if (x + R > b[0] && x - R < b[3] && z + R > b[2] && z - R < b[5] && y + 0.001 < b[4] && y + h > b[1]) { if (i.st === 2 && (i.soft || i.d.m < 30)) continue; hit = true; C.it = i; if (b[4] > C.top) C.top = b[4]; if (b[1] < C.bot) C.bot = b[1]; } } return hit;
  }
  move(dt) {
    const g = this.g, I = this.in, d = this.def, p = this.pos, v = this.vel; const wantC = I.crouch ? 1 : 0; if (wantC || !this.collide(p.x, p.y, p.z, lerp(1.78, 1.24, Math.max(0, this.crouch - 0.2)))) this.crouch = clamp(this.crouch + (wantC ? dt : -dt) * 6.5, 0, 1);
    const wet = g.info.waters.some((q) => p.y < q.y - 0.04 && p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1); let max = 5.5 * d.spd * (this.zoom && d.scope ? 0.55 : 1) * (I.walk ? 0.52 : 1) * lerp(1, 0.38, this.crouch) * (wet ? 0.62 : 1); this.slow = Math.max(0, this.slow - dt * 2.2); max *= 1 - this.slow * 0.55; if (this.carry) max *= 0.86; if (g.frozen && this.team !== 'C') max = 0;
    let wx = -Math.sin(this.yaw) * I.f + Math.cos(this.yaw) * I.s, wz = -Math.cos(this.yaw) * I.f - Math.sin(this.yaw) * I.s; const wl = Math.hypot(wx, wz); if (wl > 1) { wx /= wl; wz /= wl; }
    if (this.ground) { const sp = Math.hypot(v.x, v.z); if (sp > 0.01) { const k = Math.max(0, sp - Math.max(sp, 1.6) * 6.8 * dt) / sp; v.x *= k; v.z *= k; } this.accel(wx, wz, max, 11 * dt); if (I.jump && !this.jl && max > 0) { v.y = 6.15; this.ground = false; this.g.stepSound(this, 0.7); this.jl = true; } } else this.accel(wx, wz, Math.min(max, 1.1), 14 * dt); if (!I.jump) this.jl = false;
    v.y -= 17 * dt; if (v.y < -30) v.y = -30; this.kick(dt);
    if (this.collide(p.x, p.y, p.z)) { const it = this.C.it; if (it && it.st !== 3 && !it.d.door && it.d.m < 60) { const dx = it.p.x - p.x, dz = it.p.z - p.z, l = Math.hypot(dx, dz) || 1; g.items.wake(it); it.v.x += dx / l; it.v.z += dz / l; } if (!it || !it.soft) for (const u of [0.26, 0.52, 0.8, 1.1]) if (!this.collide(p.x, p.y + u, p.z)) { p.y += u; this.stepUp -= u; break; } }
    let dx = v.x * dt, dz = v.z * dt; const sv = this.ground; for (const ax of ['x', 'z']) {
      const mv = ax === 'x' ? dx : dz; if (!mv) continue; const nx = ax === 'x' ? p.x + mv : p.x, nz = ax === 'z' ? p.z + mv : p.z; if (!this.collide(nx, p.y, nz)) { p.x = nx; p.z = nz; continue; } let ok = false; const it = this.C.it;
      if (sv || v.y > -1) for (const u of [0.26, 0.51]) if (!this.collide(nx, p.y + u, nz) && !this.collide(p.x, p.y + u, p.z)) { p.x = nx; p.z = nz; p.y += u; this.stepUp -= u; ok = true; break; }
      if (!ok) { if (it && !it.d.door && it.st < 2 && it.d.m <= 45 && Math.abs(v[ax]) > 1.4 && it.home.st) { g.items.wake(it); it.v[ax] += Math.sign(mv) * Math.min(2.2, 60 / it.d.m); } v[ax] = 0; }
    }
    let dy = v.y * dt; const n = Math.max(1, Math.ceil(Math.abs(dy) / 0.2)); dy /= n; const was = this.ground, vy = v.y; this.ground = false; for (let i = 0; i < n; i++) { if (!this.collide(p.x, p.y + dy, p.z)) { p.y += dy; continue; } if (dy < 0) { const t = this.C.top; if (t <= p.y + 0.02 || t - p.y < 0.3) p.y = Math.max(p.y + dy, Math.min(t, p.y + 0.02)); this.ground = true; } v.y = 0; break; }
    if (was && !this.ground && vy <= 0) for (let u = 0.05; u < 0.56; u += 0.05) if (this.collide(p.x, p.y - u, p.z)) { const t = this.C.top; if (t <= p.y + 0.01) { this.stepUp += p.y - t; p.y = t; this.ground = true; v.y = 0; } break; }
    if (this.ground && !was) { if (vy < -5) { this.land = Math.min(1, -vy / 14); g.stepSound(this, 1); if (vy < -11.5) g.damage(this, (-vy - 11.5) * 11, null, 'Rơi', null, 'fall'); if (wet) g.fx.splash(p, 1.4); } }
    this.stepUp = damp(this.stepUp, 0, 14, dt); this.land = damp(this.land, 0, 9, dt); const sp = Math.hypot(v.x, v.z); if (this.ground && sp > 0.8) { this.stepD += sp * dt; if (this.stepD > (sp > 3.4 ? 2.1 : 1.6)) { this.stepD = 0; g.stepSound(this, sp > 3.2 ? 0.55 : 0.07, wet); } }
    p.x = clamp(p.x, 1, 95); p.z = clamp(p.z, 1, 95); if (p.y < -3) g.damage(this, 999, null, 'Rơi', null, 'fall');
  }
  // đồ nhỏ trước chân: hích văng theo hướng đi, vật đang lăn cũng không lọt qua người
  kick(dt) {
    const p = this.pos, v = this.vel, sp = Math.hypot(v.x, v.z), I = this.g.items; if (!this.near) return;
    for (const i of this.near) { if (!i.soft && !(i.st === 2 && i.d.m < 30 && !i.d.door) || i.held || i.st === 3 || i.st === 0 || i.st === 4) continue; const b = i.bb, m = R + 0.02 + sp * dt; if (p.x + m < b[0] || p.x - m > b[3] || p.z + m < b[2] || p.z - m > b[5] || p.y + 0.04 > b[4] || p.y + this.h < b[1]) continue;
      if (i.st === 2 && i.v.lengthSq() > 30) continue; const dx = i.p.x - p.x, dz = i.p.z - p.z, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, to = v.x * nx + v.z * nz; if (i.st === 1 && to < 0.25) continue;
      I.wake(i); const w = Math.max(0.6, to * 1.15) * Math.min(1, 14 / i.d.m), has = i.v.x * nx + i.v.z * nz; if (has < w) { i.v.x += nx * (w - has); i.v.z += nz * (w - has); if (i.v.y < 0.5) i.v.y += 0.35; i.w.x += nz * w * 0.8; i.w.z -= nx * w * 0.8; i.still = 0; } const k = Math.min(0.35, i.d.m * 0.018); if (to > 0) { v.x -= nx * to * k; v.z -= nz * to * k; } }
  }
  accel(wx, wz, max, k) { const v = this.vel, cur = v.x * wx + v.z * wz, add = max * Math.min(1, Math.hypot(wx, wz)) - cur; if (add <= 0) return; const a = Math.min(add, k * Math.max(max, 1)); v.x += wx * a; v.z += wz * a; }
  give(id) { const d = WP[id]; if (d.slot === 4) { this.inv[4].push(id); return; } if (d.slot === 5) { this.inv[5].push(id); return; } this.inv[d.slot] = id; if (d.mag) this.ammo[id] = { m: d.mag, r: d.res }; }
  has(id) { const s = WP[id].slot; return s > 3 ? this.inv[s].includes(id) : this.inv[s] === id; }
  best() { return this.inv[1] || this.inv[2] || 'mazza'; }
  select(id) { if (!id || id === this.cur || !this.has(id)) return; this.prev = this.cur; this.cur = id; this.sw = 0.45; this.reloading = false; this.zoom = 0; this.shots = 0; this.pull = 0; this.act = null; if (this === this.g.me) this.g.audio.play('boltS', null, 0.18); }
  bare() { this.inv = { 1: null, 2: null, 3: 'mazza', 4: [], 5: [] }; this.ammo = {}; this.armor = 0; this.helmet = false; this.kit = false; this.give(this.team === 'G' ? 'usp' : 'glock'); this.cur = this.inv[2]; this.prev = 'mazza'; this.fresh = true; }
  // hộp trúng đạn: trả về {t, z}
  hitTest(o, d, max) {
    const c = this.crouch, px = this.pos.x - o.x, pz = this.pos.z - o.z, py = this.pos.y, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw); const b = px * d.x + pz * d.z; if (b < -1 && px * px + pz * pz > 1) return null; let best = max, z = null;
    { const hx = px + fx * 0.04, hy = py + lerp(1.65, 1.2, c) - o.y, hz = pz + fz * 0.04, t = hx * d.x + hy * d.y + hz * d.z, q = hx * hx + hy * hy + hz * hz - t * t, r = 0.135; if (q < r * r) { const u = t - Math.sqrt(r * r - q); if (u > 0 && u < best) { best = u; z = 'head'; } } }
    const A = d.x * d.x + d.z * d.z; if (A > 1e-6) for (const [y0, y1, r, n] of [[lerp(1.18, 0.82, c), lerp(1.52, 1.1, c), 0.235, 'chest'], [lerp(0.86, 0.5, c), lerp(1.18, 0.82, c), 0.2, 'belly'], [0, lerp(0.86, 0.5, c), 0.19, 'leg']]) { const B = px * d.x + pz * d.z, C = px * px + pz * pz - r * r, D = B * B - A * C; if (D < 0) continue; const u = (B - Math.sqrt(D)) / A; if (u < 0 || u >= best) continue; const y = o.y + d.y * u - py; if (y >= y0 && y <= y1) { best = u; z = n; } } return z ? { t: best, z } : null;
  }
}
