// Bồ câu trên quảng trường: mổ thóc, bay tán loạn khi có tiếng súng
import * as THREE from 'three';
import { Geo } from './geo.js';
import { L } from './textures.js';
import { rand } from './util.js';
const V3 = THREE.Vector3;
export class Birds {
  constructor(scene, mats, world, spots) {
    this.w = world; const g = new Geo(), c = 0x8a929c; g.sph(0.07, { s: [0.8, 0.8, 1.6], c, l: L.PLAIN }, 10, 8); g.sph(0.036, { p: [0, 0.075, -0.1], c: 0x4c6470, l: L.POLISH }, 8, 6); g.box(0.012, 0.012, 0.03, { p: [0, 0.07, -0.145], c: 0xd8a060, l: L.PLAIN }); g.box(0.07, 0.012, 0.12, { p: [0, -0.005, 0.15], c: 0x5a626c, l: L.PLAIN }); for (const s of [-1, 1]) g.box(0.006, 0.06, 0.006, { p: [s * 0.025, -0.08, 0], c: 0xc85a4a, l: L.PLAIN }); const wg = new Geo(); wg.box(0.2, 0.01, 0.13, { p: [0.1, 0, 0], c: 0x6f7883, l: L.PLAIN });
    this.b = []; for (const [x, z] of spots) for (let i = 0; i < 4; i++) { const m = new THREE.Group(), b = new THREE.Mesh(g.build(), mats.prop), w = [1, -1].map((s) => { const q = new THREE.Mesh(wg.build(), mats.prop); q.scale.x = s; return q; }); m.add(b, ...w); m.scale.setScalar(1.25); m.traverse((o) => (o.castShadow = true)); scene.add(m); const h = new V3(x + rand(-1.6, 1.6), 0, z + rand(-1.6, 1.6)); h.y = this.floor(h); this.b.push({ m, w, h, p: h.clone(), v: new V3(), st: 0, t: rand(3), y: rand(6), ph: rand(6) }); }
  }
  floor(p) { const h = this.w.ray(p.x, 7.4, p.z, 0, -1, 0, 7); return (h ? 7.4 - h.t : 4) + 0.13; }
  scare(p, r) { for (const b of this.b) if (b.st !== 1 && b.p.distanceTo(p) < Math.min(28, r)) { b.st = 1; b.t = rand(9, 18); b.v.set(b.p.x - p.x + rand(-6, 6), 0, b.p.z - p.z + rand(-6, 6)).normalize().multiplyScalar(rand(4, 7)); b.v.y = rand(3.5, 6); this.snd = b.p; } }
  update(dt, fx, au) {
    if (this.snd) { au.play('cloth', this.snd, 0.9, { rate: 1.5 }); au.play('cloth', this.snd, 0.8, { rate: 1.8, delay: 0.12, id: 2 }); this.snd = null; }
    for (const b of this.b) { b.t -= dt; b.ph += dt * (b.st ? 26 : 3); const f = b.st ? Math.sin(b.ph) * 1.1 : 0; if (b.st === 0) { if (b.t < 0) { b.t = rand(0.6, 3); b.y += rand(-1.4, 1.4); b.go = Math.random() < 0.55; } if (b.go) { const x = b.p.x - Math.sin(b.y) * dt * 0.45, z = b.p.z - Math.cos(b.y) * dt * 0.45; if (Math.hypot(x - b.h.x, z - b.h.z) < 2.6 && !this.w.solidAt(x, b.p.y, z)) { b.p.x = x; b.p.z = z; } else b.y += 2; } b.m.rotation.set(b.go ? 0 : Math.max(0, Math.sin(b.ph * 1.7)) * -0.6, b.y, 0); if (!this.w.solidAt(b.p.x, b.p.y - 0.25, b.p.z)) b.p.y -= dt * 2; }
      else if (b.st === 1) { b.p.addScaledVector(b.v, dt); b.v.y = Math.max(b.p.y > 17 ? 0 : 1.5, b.v.y - dt * 1.4); const w = 0.35 * dt, x = b.v.x; b.v.x = x * Math.cos(w) - b.v.z * Math.sin(w); b.v.z = x * Math.sin(w) + b.v.z * Math.cos(w); b.m.rotation.set(0.25, Math.atan2(-b.v.x, -b.v.z), 0); if (b.t < 0) { b.st = 2; b.t = 30; } }
      else { const d = b.h.clone().sub(b.p), l = d.length(); if (l < 0.3 || b.t < 0) { b.p.copy(b.h); b.p.y = this.floor(b.h); b.st = 0; } else { b.p.addScaledVector(d, Math.min(1, dt * 7 / l)); b.m.rotation.set(-0.15, Math.atan2(-d.x, -d.z), 0); } }
      b.m.position.copy(b.p); b.w[0].rotation.z = b.st ? f : -1.35; b.w[1].rotation.z = b.st ? -f : 1.35; b.w[0].position.set(0.05, 0.03, 0); b.w[1].position.set(-0.05, 0.03, 0); }
  }
}
