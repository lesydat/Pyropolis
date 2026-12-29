// Người thật: lưới, texture và khớp xương dựng từ dữ liệu CC0 của MakeHuman
import * as THREE from 'three';
import { patch } from './gfx.js';
import { pack } from './pack.js';
export const HUMAN = {}; const V = THREE.Vector3;
// hệ trục có -Y chỉ theo d, Z ngả về phía z
export function basis(d, z, q = new THREE.Quaternion()) { const y = d.clone().normalize().negate(), Z = z.clone().addScaledVector(y, -z.dot(y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize(); return q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V().crossVectors(y, Z), y, Z)); }
export async function loadHumans(step) {
  const P = await pack('assets/char/meshes.json'), tl = new THREE.TextureLoader(), names = ['guardia', 'lupi', 'civil_m', 'civil_f']; let k = 0;
  await Promise.all(names.map(async (n) => {
    const { j, b } = P[n], [m, nm] = await Promise.all([tl.loadAsync(`assets/char/${n}.webp`), tl.loadAsync(`assets/char/${n}_n.webp`)]); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = nm.anisotropy = 8; const v = j.nv, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, 0, v * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b, v * 12, v * 2), 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, v * 20, v * 4), 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(b, v * 24, v * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(b, v * 28, v * 4), 4, true)); let o = v * 32; const lod = j.lod.map((c) => { const q = g.clone(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, c), 1)); o += c * 4; return q; });
    const opt = { map: m, normalMap: nm, roughness: 0.8, alphaTest: n[0] === 'c' ? 0.45 : 0, side: n[0] === 'c' ? THREE.DoubleSide : THREE.FrontSide }; const J = {}; for (const a in j.joints) J[a] = new V(...j.joints[a]); J.hips = J.thL.clone().add(J.thR).multiplyScalar(0.5); J.hips.x = 0; J.hips.y += 0.04;
    HUMAN[n] = { lod, J, mat: patch(new THREE.MeshStandardMaterial(opt), 'plain', { key: 'hum' }), vmat: patch(new THREE.MeshStandardMaterial(opt), 'plain', { key: 'humv', view: true }), arms: {} }; step && (await step(++k / names.length));
  }));
}
const handD = (J, s) => J['md' + s].clone().sub(J['ha' + s]), handU = (J, s) => J['ix' + s].clone().sub(J['pk' + s]);
export const handBind = (J, s) => basis(handD(J, s), handU(J, s));
export const palm = (s, d, u) => (s === 'L' ? new V().crossVectors(d, u) : new V().crossVectors(u, d)).normalize();
// Tay góc nhìn thứ nhất: cắt cẳng tay + bàn tay, đặt sẵn theo tư thế cầm; gốc tọa độ ở lòng bàn tay
// điểm bám trong lòng bàn tay: nắm quanh báng, hoặc ngửa tay đỡ mặt dưới ốp tay (cup)
export const GRIP = (cup) => (cup ? [0.8, 0.021] : [0.86, 0.034]);
export function armGeo(h, s, d, u, elbow, cup = false) {
  const key = s + cup + d.toArray() + u.toArray(); if (h.arms[key]) return h.arms[key]; const J = h.J, src = h.lod[0], ix = src.index.array, si = src.attributes.skinIndex, sw = src.attributes.skinWeight, F = s === 'L' ? 5 : 8, H = F + 1, U = F - 1; const w = (i, b) => { let r = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === b) r += sw.getComponent(i, k); return r; };
  const Q = basis(d, u).multiply(handBind(J, s).invert()), wr = J['ha' + s], rest = J['fa' + s].clone().sub(wr).normalize().applyQuaternion(Q), bend = new THREE.Quaternion().setFromUnitVectors(rest, elbow.clone().normalize()), hl = handD(J, s).length(), G = GRIP(cup), g0 = d.clone().normalize().multiplyScalar(hl * G[0]).addScaledVector(palm(s, d, u), G[1]), id = new THREE.Quaternion();
  const mp = new Map(), P = [], N = [], T = [], I = [], sp = src.attributes.position, sn = src.attributes.normal, st = src.attributes.uv, v = new V(), n = new V(), q = new THREE.Quaternion(); const use = (i) => { let k = mp.get(i); if (k !== undefined) return k; k = P.length / 3; mp.set(i, k); const f = Math.min(1, w(i, F) + w(i, U)); q.copy(id).slerp(bend, f); v.fromBufferAttribute(sp, i).sub(wr).applyQuaternion(Q).applyQuaternion(q).sub(g0); n.fromBufferAttribute(sn, i).applyQuaternion(Q).applyQuaternion(q); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); T.push(st.getX(i), st.getY(i)); return k; };
  for (let i = 0; i < ix.length; i += 3) { const a = [ix[i], ix[i + 1], ix[i + 2]]; if (a.every((x) => w(x, F) + w(x, H) > 0.35)) I.push(...a.map(use)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return (h.arms[key] = g);
}
