// Ghép hình khối cơ bản thành một geometry có màu + lớp texture + uv tính theo mét
import * as THREE from 'three';
import { L } from './textures.js';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), WH = new THREE.Color(1, 1, 1);
export class Geo {
  constructor() { this.p = []; this.n = []; this.d = []; this.u = []; this.sk = []; this.b = [0, 0, 0]; }
  // o: {p:[x,y,z], r:[rx,ry,rz], s:số|[..], c:màu, l:lớp, uv:hệ số}
  add(g, o = {}) {
    const g0 = g.index ? g.toNonIndexed() : g; const P = g0.attributes.position, N = g0.attributes.normal; _e.set(...(o.r || [0, 0, 0])); const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    _m.compose(new THREE.Vector3(...(o.p || [0, 0, 0])), _q.setFromEuler(_e), new THREE.Vector3(...s)); const nm = new THREE.Matrix3().getNormalMatrix(_m), v = new THREE.Vector3(), n = new THREE.Vector3(); const k = o.uv || 1, l = o.l ?? L.PLAIN; _c.set(o.c ?? 0xffffff); if ((l === L.PLANK || l === L.GRAIN || l === L.ROOF) && _c.r > _c.g * 5) _c.multiplyScalar(1.15); else if (l === L.PLANK || l === L.GRAIN || l === L.ROOF) { _c.convertLinearToSRGB(); _c.lerp(WH, l === L.ROOF ? 0.62 : 0.25); }
    const c = [_c.r, _c.g, _c.b].map((x) => Math.min(255, x * 200)), a = this.p.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const lx = v.x * s[0], ly = v.y * s[1], lz = v.z * s[2]; n.fromBufferAttribute(N, i); const f = i - (i % 3); // uv theo hướng trội của tam giác
      const ax = Math.abs(N.getX(f) + N.getX(f + 1) + N.getX(f + 2)), ay = Math.abs(N.getY(f) + N.getY(f + 1) + N.getY(f + 2)), az = Math.abs(N.getZ(f) + N.getZ(f + 1) + N.getZ(f + 2));
      if (ay > ax && ay > az) this.u.push(lx * k, lz * k); else if (ax > az) this.u.push(lz * k, ly * k); else this.u.push(lx * k, ly * k);
      v.applyMatrix4(_m); n.applyMatrix3(nm).normalize(); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.d.push(c[0], c[1], c[2], l); this.sk.push(...(o.sk ? o.sk(v) : [0, 0, 1]));
    } return a;
  }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  rbox(w, h, d, r, o) { return this.add(rbox(w, h, d, r), o); }
  cyl(r1, r2, h, o, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n), o); }
  tube(r1, r2, h, o, n = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, n, 1, true), o); }
  sph(r, o, a = 12, b = 8) { return this.add(new THREE.SphereGeometry(r, a, b), o); }
  cap(r, h, o, a = 4, b = 10) { return this.add(new THREE.CapsuleGeometry(r, h, a, b), o); }
  tor(r, t, arc, o, a = 6, b = 16) { return this.add(new THREE.TorusGeometry(r, t, a, b, arc), o); }
  lathe(pts, o, n = 14) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n), o); }
  // đùn đa giác (x,y) theo trục z, căn giữa
  ext(pts, d, o, bev = 0) { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: d - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -d / 2 + bev); return this.add(g, o); }
  build(skin) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aData', new THREE.BufferAttribute(new Uint8Array(this.d), 4)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(this.u, 2));
    if (skin) { const n = this.sk.length / 3, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = this.sk[i * 3]; si[i * 4 + 1] = this.sk[i * 3 + 1]; sw[i * 4] = this.sk[i * 3 + 2]; sw[i * 4 + 1] = 1 - this.sk[i * 3 + 2]; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
// hộp bo cạnh
export function rbox(w, h, d, r) {
  const n = 2, g = new THREE.BoxGeometry(1, 1, 1, 2 * n + 1, 2 * n + 1, 2 * n + 1).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), c = new THREE.Vector3(), hw = [w / 2, h / 2, d / 2]; r = Math.min(r, ...hw);
  const map = (t, H) => { const i = Math.round((t + 0.5) * (2 * n + 1)); return i <= n ? [-(H - r), -(1 - i / n)] : [H - r, (i - n - 1) / n]; };
  for (let i = 0; i < P.count; i++) { const a = map(P.getX(i), hw[0]), b = map(P.getY(i), hw[1]), e = map(P.getZ(i), hw[2]); c.set(a[0], b[0], e[0]); v.set(a[1], b[1], e[1]); const mx = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)); if (mx < 1e-4) v.set(N.getX(i), N.getY(i), N.getZ(i)); else { v.set(Math.tan(v.x * 0.785), Math.tan(v.y * 0.785), Math.tan(v.z * 0.785)); v.normalize(); } N.setXYZ(i, v.x, v.y, v.z); c.addScaledVector(v, r); P.setXYZ(i, c.x, c.y, c.z); }
  return g;
}
