// Vật liệu, bầu trời, nước, hậu kỳ
import * as THREE from 'three';
import { NL, TILE, L } from './textures.js';
import { rng } from './util.js';
export const U = {
  uAlb: { value: null }, uNor: { value: null }, uNoise: { value: null }, uVol: { value: null }, uVolS: { value: new THREE.Vector3(96, 20, 96) }, uTile: { value: [] },
  uSky: { value: new THREE.Color(1.15, 1.5, 2.15) }, uBounce: { value: new THREE.Color(2.5, 1.8, 1.15) }, uLamp: { value: new THREE.Color(8, 4.9, 2.3) }, uTime: { value: 0 }, uMoss: { value: 0 }, uCamP: { value: new THREE.Vector3() }, uFogC: { value: new THREE.Color(0.62, 0.7, 0.8) }, uSunD: { value: new THREE.Vector3() },
};
export function initU(tex, volTex, sun) { U.uAlb.value = tex.albedo; U.uNor.value = tex.normal; U.uNoise.value = tex.noise; U.uVol.value = volTex; U.uSunD.value.set(...sun); const a = TILE.map((t) => 1 / t); while (a.length < 32) a.push(1); U.uTile.value = a; }
const VOL = `
uniform sampler3D uVol; uniform vec3 uVolS,uSky,uBounce,uLamp,uCamP; varying vec3 vWPos;
#ifdef VIEWMODEL
 #define VOLP (uCamP)
#else
 #define VOLP vWPos
#endif
vec3 gVol(vec3 n){vec3 p=VOLP+n*.55;vec4 t=texture(uVol,p/uVolS);if(p.y>19.5)t=vec4(1.,.5,0.,1.);return t.rgb;}`;
const LIGHT = `
 #ifdef VIEWMODEL
  vec3 iblRad0=radiance;
 #endif
 vec3 nGW=inverseTransformDirection(geometryNormal,viewMatrix); vec3 vg=gVol(inverseTransformDirection(normalize(vNormal),viewMatrix));
 irradiance=uSky*(vg.r*vg.r*.55+vg.r*.45)*(.72+.38*nGW.y)+uBounce*vg.g*(.85-.25*nGW.y)+uLamp*vg.b+vec3(.13,.125,.125);
 #ifdef VIEWMODEL
  irradiance*=.62+.62*max(0.,dot(normalize(geometryNormal),vec3(-.44,.78,.44))); // mặt hướng sáng và mặt khuất tách nhau cả khi không có nắng
 #endif
 iblIrradiance=vec3(0.); radiance*=min(1.,vg.r*1.1+vg.g*.25)+.03;
 #ifdef VIEWMODEL
  radiance+=iblRad0*.16*(1.-min(1.,vg.r*1.1)); // thép vẫn bắt chút ánh phản chiếu trong chỗ tối
 #endif`;
const FOG = `
 { vec3 rd=normalize(vWPos-cameraPosition); float fd=length(vWPos-cameraPosition); float f=1.-exp(-max(0.,fd-6.)*.0042); float s=pow(max(0.,dot(rd,uSunD)),6.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogC,vec3(1.5,1.12,.74),s*.6),f); }`;
// kind: 'voxel' dùng uv theo vị trí thế giới; 'prop' dùng uv riêng; 'plain' chỉ nhận ánh sáng khối
export function patch(mat, kind, o = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); if (o.uniforms) Object.assign(s.uniforms, o.uniforms);
    const tex = kind !== 'plain', vm = o.view ? '#define VIEWMODEL\n' : '';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos; ${tex ? 'attribute vec4 aData; varying vec3 vTint; flat varying float vLay; varying vec2 vUvM; varying vec3 vON;' : ''} ${kind === 'prop' ? 'attribute vec2 aUv;' : ''} uniform float uTime; ${o.vpars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert || ''}`)
      .replace('#include <uv_vertex>', o.key === 'sign' ? '#include <uv_vertex>\n#ifdef USE_INSTANCING_COLOR\n vMapUv=uv+instanceColor.xy;\n#endif' : '#include <uv_vertex>')
      .replace('#include <project_vertex>', `#include <project_vertex>
       vec4 wpp=vec4(transformed,1.);
       #ifdef USE_INSTANCING
        wpp=instanceMatrix*wpp;
       #endif
       vWPos=(modelMatrix*wpp).xyz;
       ${tex ? 'vTint=aData.rgb/200.; vLay=floor(aData.a+.5); vON=normal;' : ''} ${kind === 'prop' ? 'vUvM=aUv;' : kind === 'voxel' ? 'vUvM=vec2(0.);' : ''}`);
    let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${vm}${VOL}\nuniform vec3 uFogC,uSunD; uniform float uTime,uMoss; ${o.pars || ''} ${tex ? 'precision highp sampler2DArray; uniform sampler2DArray uAlb,uNor; uniform sampler2D uNoise; uniform float uTile[32]; varying vec3 vTint; flat varying float vLay; varying vec2 vUvM; varying vec3 vON; vec3 gN; float gR,gM,gAO;' : ''}`);
    if (tex) f = f.replace('#include <map_fragment>', `
      { int li=int(vLay); vec2 uv;
      ${kind === 'voxel' ? 'vec3 an=abs(vON); if(an.y>an.x&&an.y>an.z) uv=vWPos.xz; else if(an.x>an.z) uv=vec2(vWPos.z,vWPos.y); else uv=vec2(vWPos.x,vWPos.y);' : 'uv=vUvM;'}
      gN=vec3(0.,0.,1.); gR=.6; gM=0.; gAO=1.;
      if(li>30){ diffuseColor.rgb=vTint; totalEmissiveRadiance+=vTint*vTint*7.; }
      else { float lf=float(li); vec2 u2=uv*uTile[li]; vec4 a=texture(uAlb,vec3(u2,lf)); vec4 n=texture(uNor,vec3(u2,lf)); vec3 t=vTint;
      ${kind === 'voxel' ? `
       vec4 m1=texture(uNoise,uv*.043),m2=texture(uNoise,uv*.17+.37); float big=m1.r*.65+m2.r*.35;
       t*=.8+big*.42;
       if(li==0){ float wet=smoothstep(.9,0.,vWPos.y-4.-m2.g*.9); 
         float rv=big+m2.g*.09+wet*.07-(vTint.b>.8?.085:0.)-uMoss*.035; float br=smoothstep(.605,.622,rv); float rim=smoothstep(.58,.605,rv)*(1.-br);
         vec4 ba=texture(uAlb,vec3(uv*uTile[1],1.)),bn=texture(uNor,vec3(uv*uTile[1],1.));
         vec3 pc=a.rgb*t; float str=texture(uNoise,vec2(uv.x*.55,uv.y*.035)).b; pc*=1.-smoothstep(.5,.8,str)*.11; pc=mix(pc,pc*vec3(.62,.6,.54),wet*.55); pc=mix(pc,pc*1.2+.03,rim);
         if(uMoss>0.){ float dk=smoothstep(.45,.8,str)*.2+smoothstep(.53,.66,m1.g*.4+m2.b*.6)*.42; float base=smoothstep(1.5,0.,vWPos.y-4.-m2.b*1.3); pc=mix(pc,pc*vec3(.36,.38,.33)+vec3(.008,.012,.006),clamp(dk+base*.6,0.,.85)); pc=mix(pc,vec3(.09,.13,.05)*(.6+m2.g),base*smoothstep(.45,.62,m2.r)*.6); }
         a=mix(vec4(pc,a.a),vec4(ba.rgb*(.75+m2.r*.4),ba.a),br); n=mix(n,bn,br); n.b*=1.-rim*.2; t=vec3(1.); }
       else if(li==1||li==2) t*=mix(vec3(.72,.7,.64),vec3(1.),smoothstep(0.,1.1,vWPos.y-4.+m2.g*.5));
       else if(li==19||li==22){ float ru=smoothstep(.56,.72,m1.r*.45+m2.b*.4+m2.g*.15); float st=smoothstep(.55,.85,texture(uNoise,vec2(uv.x*.9,uv.y*.05)).b)*.5; ru=clamp(ru+st*.6,0.,.92); a.rgb=mix(a.rgb,vec3(.33,.17,.09)*(.7+m2.g*.7),ru*.8); a.a=mix(a.a,.95,ru); }
       else if(li==3||li==15||li==17||li==18){ a.rgb*=.92+m2.b*.2; a.a=mix(a.a,.42,smoothstep(.56,.68,m1.r)*.5); }` : ''}
       diffuseColor.rgb=a.rgb*t; gN=n.xyz*2.-1.; gN.z=1.; gAO=n.b; gR=a.a; gM=n.a; }
       diffuseColor.rgb*=mix(1.,gAO,.55); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gM;')
      .replace('#include <normal_fragment_maps>', `
       { vec2 uvn=${kind === 'voxel' ? '(abs(vON.y)>abs(vON.x)&&abs(vON.y)>abs(vON.z))?vWPos.xz:(abs(vON.x)>abs(vON.z)?vWPos.zy:vWPos.xy)' : 'vUvM'}; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(uvn),s1=dFdy(uvn);
        vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y; float dt=max(dot(T,T),dot(B,B)); float sc=dt==0.?0.:inversesqrt(dt);
        normal=normalize(T*(gN.x*sc)*faceDirection+B*(gN.y*sc)*faceDirection+normal); }`);
    if (o.view) f = f.replace('#include <lights_physical_fragment>', 'diffuseColor.rgb=diffuseColor.rgb*(1.+.9*exp(-6.*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))))+' + (o.lift || '.014') + ';\n#include <lights_physical_fragment>');
    f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + LIGHT).replace('#include <fog_fragment>', o.view ? '' : FOG); if (o.frag) f = o.frag(f);
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => kind + (o.key || '') + (o.view ? 'v' : ''); return mat;
}
export const voxelMat = () => patch(new THREE.MeshStandardMaterial(), 'voxel');
export const propMat = (o) => patch(new THREE.MeshStandardMaterial(), 'prop', o);
export const clothMat = () => patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 'prop', { key: 'cloth', vert: `{ float k=max(0.,-position.y); vec4 w0=vec4(0.);
 #ifdef USE_INSTANCING
  w0=instanceMatrix[3];
 #endif
 transformed.z+=(sin(uTime*1.9+w0.x*1.7+position.x*3.)+sin(uTime*3.1+w0.z+position.x*5.)*.4)*.055*k; }` });
export const leafMat = (map) => patch(new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75 }), 'plain', { key: 'leaf', vert: `{ vec3 w0=vec3(0.);
 #ifdef USE_INSTANCING
  w0=instanceMatrix[3].xyz;
 #endif
 transformed.xz+=sin(uTime*1.6+w0.xz*2.+position.yy*3.)*.018; }`, frag: (f) => f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.9,1.,.4)*.22*vg.g;') });
export const glassMat = () => patch(new THREE.MeshStandardMaterial({ color: 0x9fb4b8, transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), 'plain', { key: 'glass', frag: (f) => f.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{float fr=pow(1.-abs(dot(normal,geometryViewDir)),3.);diffuseColor.a=.16+fr*.6;}') });
export const signMat = (map) => patch(new THREE.MeshStandardMaterial({ map, alphaTest: 0.35, roughness: 0.5 }), 'plain', { key: 'sign', vpars: '', frag: (f) => f.replace('#include <color_fragment>', '') }); // ô chữ của từng biển nằm trong instanceColor.xy
export function waterMat() {
  return patch(new THREE.MeshStandardMaterial({ color: 0x1d4a44, roughness: 0.06, transparent: true, opacity: 0.86 }), 'plain', { key: 'water', pars: 'uniform sampler2D uNoise;', frag: (f) => f.replace('#include <normal_fragment_maps>', `
   { vec2 w=vWPos.xz; vec2 a=texture2D(uNoise,w*.11+vec2(uTime*.012,uTime*.02)).rg,b=texture2D(uNoise,w*.27-vec2(uTime*.03,uTime*.01)).gb; vec3 nn=normalize(vec3((a.x+b.x-1.)*.34,1.,(a.y+b.y-1.)*.34)); normal=normalize((viewMatrix*vec4(nn,0.)).xyz); }`) });
}
// ---- Bầu trời ----
export function makeSky() {
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSunD: U.uSunD, uTime: U.uTime }, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform vec3 uSunD;uniform float uTime;
    float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=a*n(p);p=p*2.03+7.1;a*=.5;}return r;}
    void main(){vec3 r=normalize(d);float y=max(r.y,0.);float s=max(0.,dot(r,uSunD));
     vec3 c=mix(vec3(.86,.83,.78),vec3(.36,.58,.9),pow(min(1.,y*2.6),.55));c=mix(c,vec3(.1,.27,.62),pow(y,.7));c+=vec3(1.,.66,.32)*pow(s,8.)*.35*(1.-y*.5);
     vec2 q=r.xz/(y+.12)*1.1+uTime*.004;float k=smoothstep(.5,.8,fb(q+fb(q*1.7)*.5))*smoothstep(.02,.22,y);vec3 cc=mix(vec3(.72,.72,.78),vec3(1.5,1.32,1.12),clamp(.5+(fb(q+uSunD.xz*.25)-fb(q))*2.5+pow(s,4.)*.4,0.,1.));c=mix(c,cc,k*.85);
     c+=vec3(1.,.86,.62)*(smoothstep(.9994,.9998,s)*40.+pow(s,420.)*3.);
     if(r.y<0.)c=mix(c,vec3(.52,.5,.44),min(1.,-r.y*7.));gl_FragColor=vec4(c*1.25,1.);}` });
  const me = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); me.frustumCulled = false; me.renderOrder = -10; return me;
}
export function hills(seed = 1) { // đồi, bách và nhà xa xa
  const g = new THREE.BufferGeometry(), P = [], C = [], I = []; const col = [[0.3, 0.36, 0.22], [0.4, 0.45, 0.4], [0.5, 0.58, 0.64]];
  const cone = (x, y, z, r, h, c) => { const b = P.length / 3; for (let i = 0; i < 6; i++) { P.push(x + Math.cos(i * 1.047) * r, y, z + Math.sin(i * 1.047) * r); C.push(c[0] * 0.7, c[1] * 0.7, c[2] * 0.7); } P.push(x, y + h, z); C.push(...c); for (let i = 0; i < 6; i++) I.push(b + i, b + 6, b + (i + 1) % 6); };
  for (let r = 0; r < 3; r++) { const R = 150 + r * 130, H = 16 + r * 26, b = P.length / 3, N = 96; const top = (a) => H * (0.35 + 0.3 * Math.sin(a * 3 + r * 2 + seed) + 0.22 * Math.sin(a * 7 + r) + 0.13 * Math.sin(a * 13 + r * 5)) + 7;
    for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; P.push(48 + Math.cos(a) * R, -10, 48 + Math.sin(a) * R, 48 + Math.cos(a) * (R + 40), top(a), 48 + Math.sin(a) * (R + 40)); C.push(...col[r].map((k) => k * 0.8), ...col[r]); if (i < N) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
    if (r < 2) for (let i = 0; i < 170 - r * 60; i++) { const a = i * 2.39 + r, h = 4 + (i % 5) * 1.2, k = 0.5 + ((i * 7) % 10) / 20; cone(48 + Math.cos(a) * (R + 40 * k), -10 + (top(a) + 10) * k - 0.6, 48 + Math.sin(a) * (R + 40 * k), 0.8, h, [0.12 + r * 0.12, 0.2 + r * 0.12, 0.12 + r * 0.13]); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); me.frustumCulled = false; return me;
}
// đường chân trời phố xá: dãy nhà thấp, mái đỏ, bồn nước, cây
export function skyline() {
  const P = [], C = [], I = [], R = rng(36); const box = (x, y, z, w, h, d, c, top) => { const b = P.length / 3; for (let i = 0; i < 8; i++) { P.push(x + (i & 1 ? w : -w) / 2, i & 2 ? y + h : y, z + (i & 4 ? d : -d) / 2); const k = i & 2 ? 1 : 0.7; C.push(c[0] * k, c[1] * k, c[2] * k); } for (const q of [[0, 1, 3, 2], [5, 4, 6, 7], [4, 0, 2, 6], [1, 5, 7, 3]]) I.push(b + q[0], b + q[2], b + q[1], b + q[0], b + q[3], b + q[2]); const t = P.length / 3; for (const [a, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * w / 2, y + h, z + e * d / 2); C.push(...top); } I.push(t, t + 2, t + 1, t, t + 3, t + 2); };
  const wall = [[0.72, 0.6, 0.36], [0.68, 0.66, 0.58], [0.55, 0.62, 0.56], [0.7, 0.5, 0.42], [0.6, 0.62, 0.64]], top = [[0.42, 0.2, 0.14], [0.4, 0.39, 0.37], [0.3, 0.34, 0.38]];
  for (let r = 0; r < 5; r++) { const n = 120 + r * 40, Rr = 74 + r * 34; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + r, q = Rr + R() * 26, f = 0.2 + r * 0.14, mx = (c) => c.map((k, j) => k * (1 - f) + [0.66, 0.68, 0.68][j] * f); const x = 48 + Math.cos(a) * q, z = 48 + Math.sin(a) * q; if (Math.max(Math.abs(x - 48), Math.abs(z - 48)) < 53) continue; if (R() < 0.16) { const h = 7 + R() * 5; for (let k = 0; k < 3; k++) box(x + R() * 2, 4 + h * 0.4 + k * 1.6, z + R() * 2, 6 - k * 1.4, 2.2, 6 - k * 1.4, mx([0.16, 0.26, 0.12]), mx([0.2, 0.32, 0.14])); continue; } box(x, 0, z, 4 + R() * 5, 8 + R() * (5 + r * 5) + (r > 1 && R() < 0.012 ? 14 + r * 5 : 0), 6 + R() * 8, mx(wall[(R() * 5) | 0]), mx(top[(R() * 3) | 0])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const me = new THREE.Group(), m1 = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m1.frustumCulled = false; const gr = new THREE.Mesh(new THREE.RingGeometry(66, 330, 48), new THREE.MeshBasicMaterial({ color: 0x6d6a5c, fog: false })); gr.rotation.x = -Math.PI / 2; gr.position.set(48, 3.5, 48); me.add(m1, gr); return me;
}
// ---- Hậu kỳ: SSAO, bloom, tia nắng, tông màu ----
const VS_Q = 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS_Q, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }); const T = () => ({ value: null }), V = () => ({ value: new THREE.Vector2() });
    this.mAO = M(`varying vec2 v;uniform sampler2D tD;uniform mat4 pi,pm;uniform vec2 px;uniform float t;
     vec3 vp(vec2 u){float d=texture2D(tD,u).r;vec4 c=pi*vec4(u*2.-1.,d*2.-1.,1.);return c.xyz/c.w;}
     void main(){vec3 p=vp(v);if(-p.z>70.){gl_FragColor=vec4(1.);return;}vec3 r=vp(v+vec2(px.x,0.))-p,l=p-vp(v-vec2(px.x,0.)),u=vp(v+vec2(0.,px.y))-p,d=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
     float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;float R=.75/-p.z*pm[1][1]*.5;R=min(R,.22);
     for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float g=a+float(i)*2.399;vec2 q=v+vec2(cos(g)*px.x/px.y,sin(g))*R*f;vec3 s=vp(q)-p;float k=length(s);o+=max(0.,dot(s/k,n)-.09)*smoothstep(1.1,.25,k);}
     o=clamp(1.-o/12.*2.3,0.,1.);gl_FragColor=vec4(o,-p.z/100.,0.,1.);}`, { tD: T(), pi: { value: new THREE.Matrix4() }, pm: { value: new THREE.Matrix4() }, px: V() });
    this.mBl = M('varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,v);float w=1.,s=c.r;for(int i=-3;i<4;i++){if(i==0)continue;vec4 q=texture2D(t,v+d*float(i));float k=exp(-float(i*i)*.12)*step(abs(q.g-c.g),.012+c.g*.04);s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}', { t: T(), d: V() });
    this.mDn = M('varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,v).rgb*4.+texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb;c/=8.;c=min(c,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-th)/max(l,.001);}gl_FragColor=vec4(c,1.);}', { t: T(), px: V(), th: { value: 0 } });
    this.mUp = M('varying vec2 v;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*2.;c+=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;gl_FragColor=vec4(c/6.*.85,1.);}', { t: T(), px: V() }); this.mUp.blending = THREE.AdditiveBlending; this.mUp.transparent = true;
    this.mRay = M('varying vec2 v;uniform sampler2D tD;uniform vec2 s;uniform float k,asp;void main(){vec2 d=(s-v)/26.;vec2 p=v;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));p+=d*a;float o=0.;for(int i=0;i<26;i++){o+=step(.99999,texture2D(tD,p).r)*(1.-float(i)/40.);p+=d;}vec2 q=(v-s)*vec2(asp,1.);gl_FragColor=vec4(vec3(o/26.*k*exp(-dot(q,q)*1.4)),1.);}', { tD: T(), s: V(), k: { value: 0 }, asp: { value: 1 } });
    this.mF = M(`varying vec2 v;uniform sampler2D tC,tB,tA,tR,tZ;uniform vec2 px;uniform float gunv,expo,ao,bl,ray,hurt,flash,gray,scope,time,smk;uniform vec3 smkC;
     vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
     void main(){vec2 c=v-.5;vec3 col=texture2D(tC,v).rgb;
     vec3 bb=(texture2D(tC,v+vec2(px.x,0.)).rgb+texture2D(tC,v-vec2(px.x,0.)).rgb+texture2D(tC,v+vec2(0.,px.y)).rgb+texture2D(tC,v-vec2(0.,px.y)).rgb)*.25;col=max(vec3(0.),col+clamp(col-bb,-.25,.25)*.35);
     if(ao>0.)col*=mix(1.,texture2D(tA,v).r,ao);
     col+=texture2D(tB,v).rgb*bl;if(ray>0.)col+=texture2D(tR,v).r*vec3(1.,.8,.52)*.55;
     if(smk>0.){float dz=texture2D(tZ,v).r,z=gunv>.5?(dz<.99999?0.:texture2D(tA,v).g*100.):45./(900.-dz*899.95);col=mix(col,smkC,smk*smoothstep(1.6,4.6,z));}
     col=aces(col*expo);col=pow(col,vec3(1./2.2));
     float l=dot(col,vec3(.3,.59,.11));col=mix(vec3(l),col,1.1);col=mix(col*vec3(.965,.99,1.05),col*vec3(1.03,1.,.955),smoothstep(.15,.75,l));col=mix(col,vec3(l*.9),gray);
     float vg=dot(c,c);col*=1.-vg*.32;col=mix(col,vec3(.55,.03,.02),hurt*smoothstep(.12,.6,vg*1.6));
     if(scope>0.){vec2 q=c*vec2(px.y/px.x,1.);float r=length(q);col*=smoothstep(.465,.452,r);col=mix(col,vec3(0.),step(r,.46)*max(step(abs(q.x),px.y*.55),step(abs(q.y),px.y*.55))*.9);}
     col+=(fract(sin(dot(v*(1.+time),vec2(12.9898,78.233)))*43758.5)-.5)*.022;col=mix(col,vec3(1.),flash);gl_FragColor=vec4(col,1.);}`,
      { gunv: { value: 0 }, tZ: T(), tC: T(), tB: T(), tA: T(), tR: T(), px: V(), expo: { value: 1 }, ao: { value: 0 }, bl: { value: 0.1 }, ray: { value: 0 }, hurt: { value: 0 }, flash: { value: 0 }, gray: { value: 0 }, scope: { value: 0 }, time: { value: 0 }, smk: { value: 0 }, smkC: { value: new THREE.Color(0.6, 0.6, 0.6) } });
    this.o = { ao: true, bloom: true, rays: true, msaa: 4 };
  }
  size(w, h) {
    this.w = w; this.h = h; for (const k of ['rt', 'a1', 'a2', 'ry']) this[k]?.dispose(); this.b?.forEach((x) => x.dispose());
    const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.o.msaa, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); this.a1 = new THREE.WebGLRenderTarget(hw, hh, HF); this.a2 = new THREE.WebGLRenderTarget(hw, hh, HF); this.ry = new THREE.WebGLRenderTarget(Math.ceil(w / 4), Math.ceil(h / 4), HF);
    this.b = []; for (let i = 0, a = hw, b = hh; i < 6; i++) { this.b.push(new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), HF)); a >>= 1; b >>= 1; }
  }
  pass(m, t, clear = true) { this.q.material = m; this.r.setRenderTarget(t); this.r.autoClear = clear; this.r.render(this.sc, this.cam); }
  // draw(): vẽ thế giới; view(): vẽ súng góc nhìn thứ nhất đè lên
  render(cam, draw, view, sun, fx) {
    const r = this.r, u = this.mF.uniforms, { w, h } = this; r.setRenderTarget(this.rt); r.autoClear = true; r.clear(); draw();
    if (this.o.ao || fx.smoke > 0) { const a = this.mAO.uniforms; a.tD.value = this.rt.depthTexture; a.pi.value.copy(cam.projectionMatrixInverse); a.pm.value.copy(cam.projectionMatrix); a.px.value.set(1 / w, 1 / h); this.pass(this.mAO, this.a1); this.mBl.uniforms.t.value = this.a1.texture; this.mBl.uniforms.d.value.set(2.2 / w, 0); this.pass(this.mBl, this.a2); this.mBl.uniforms.t.value = this.a2.texture; this.mBl.uniforms.d.value.set(0, 2.2 / h); this.pass(this.mBl, this.a1); }
    u.ao.value = this.o.ao ? 0.85 : 0; let ray = 0;
    if (this.o.rays && sun.k > 0) { const a = this.mRay.uniforms; a.tD.value = this.rt.depthTexture; a.s.value.set(sun.x, sun.y); a.k.value = sun.k; a.asp.value = w / h; this.pass(this.mRay, this.ry); ray = 1; } u.ray.value = ray;
    if (view) { r.setRenderTarget(this.rt); r.autoClear = false; r.clearDepth(); view(); u.ao.value *= 0.0 + (fx.noAO ? 0 : 1); }
    if (this.o.bloom) { const d = this.mDn.uniforms; let s = this.rt; for (let i = 0; i < 6; i++) { d.t.value = s.texture; d.px.value.set(1 / s.width, 1 / s.height); d.th.value = i ? 0 : 1.1; this.pass(this.mDn, this.b[i]); s = this.b[i]; } for (let i = 5; i > 0; i--) { this.mUp.uniforms.t.value = this.b[i].texture; this.mUp.uniforms.px.value.set(1 / this.b[i].width, 1 / this.b[i].height); this.pass(this.mUp, this.b[i - 1], false); } }
    u.tC.value = this.rt.texture; u.tB.value = this.b[0].texture; u.tA.value = this.a1.texture; u.tR.value = this.ry.texture; u.px.value.set(1 / w, 1 / h); u.bl.value = this.o.bloom ? 0.11 : 0;
    u.expo.value = fx.expo ?? 1; u.hurt.value = fx.hurt; u.flash.value = fx.flash; u.gray.value = fx.gray; u.scope.value = fx.scope; u.smk.value = fx.smoke; u.tZ.value = this.rt.depthTexture; u.gunv.value = view ? 1 : 0; u.time.value = Math.random(); this.pass(this.mF, null);
  }
}
