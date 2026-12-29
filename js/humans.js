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
    HUMAN[n] = { lod, J, mat: patch(new THREE.MeshStandardMaterial(opt), 'plain', { key: 'hum' }), vmat: patch(new THREE.MeshStandardMaterial(opt), 'plain', { key: 'humv', view: true }) }; step && (await step(++k / names.length));
  }));
}
const handD = (J, s) => J['md' + s].clone().sub(J['ha' + s]), handU = (J, s) => J['ix' + s].clone().sub(J['pk' + s]);
export const handBind = (J, s) => basis(handD(J, s), handU(J, s));
export const palm = (s, d, u) => (s === 'L' ? new V().crossVectors(d, u) : new V().crossVectors(u, d)).normalize();
// điểm bám trong lòng bàn tay: nắm quanh báng, hoặc ngửa tay đỡ mặt dưới ốp tay (cup)
export const GRIP = (cup) => (cup ? [0.8, 0.021] : [0.86, 0.034]);
