# Dựng nhân vật từ dữ liệu CC0 của MakeHuman, gom về 16 xương của game
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from mhp import *
from PIL import Image,ImageFilter,ImageDraw
BN=['hips','spine','chest','head','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR']; BI={n:i for i,n in enumerate(BN)}
BM,BA=load('base.pack'); TM,TB=load('targets.pack'); BONES=BM['bones']
def target(n):
    o,c,s=TM['targets'][n]; g=lambda a:(TB[a+'lo'][o:o+c].astype(np.uint16)|(TB[a+'hi'][o:o+c].astype(np.uint16)<<8)).view(np.int16)
    return np.cumsum(TB['idx'][o:o+c].astype(np.int64)),np.stack([np.cumsum(g(a).astype(np.int64)).astype(np.int16)*s for a in 'xyz'],1)
def morph(sp):
    p=BA['positions'].reshape(-1,3).astype(np.float64).copy()
    for n,w in sp.items(): i,d=target(n); p[i]+=d*w
    return p
def mapbone(n):
    s=n[-1] if n[-2:] in('.L','.R') else ''; b=n[:-2] if s else n
    if b in('root','pelvis','spine05'): return [('hips',1)]
    if b in('spine04','spine03'): return [('spine',1)]
    if b in('spine02','spine01','breast','clavicle','neck01'): return [('chest',1)]
    if b=='shoulder01': return [('chest',.55),('ua'+s,.45)]
    if b=='neck02': return [('chest',.5),('head',.5)]
    if b.startswith('upperarm'): return [('ua'+s,1)]
    if b.startswith('lowerarm'): return [('fa'+s,1)]
    if b.startswith(('wrist','metacarpal','finger')): return [('ha'+s,1)]
    if b.startswith('upperleg'): return [('th'+s,1)]
    if b.startswith('lowerleg'): return [('sh'+s,1)]
    if b.startswith(('foot','toe')): return [('ft'+s,1)]
    return [('head',1)]
NV=BM['vertexCount']; FW=np.zeros((NV,len(BONES)),np.float32)
for v in range(NV):
    for k in range(BA['wOff'][v],BA['wOff'][v+1]): FW[v,BA['wBone'][k]]+=BA['wVal'][k]
W16=np.zeros((NV,16),np.float32)
for i,b in enumerate(BONES):
    for n,w in mapbone(b['name']): W16[:,BI[n]]+=FW[:,i]*w
def J(p,n,e='head'): return p[BM['joints'][n+'____'+e]].mean(0)
def rot(ax,a):
    ax=ax/np.linalg.norm(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
FIST=[[30,38,48],[52,62,40],[56,64,42],[58,66,42],[60,66,42]]
TRIG=[[24,30,34],[26,44,26],[60,72,44],[62,74,44],[64,74,44]] # tay phải: ngón trỏ đặt lên cò, ba ngón còn lại ôm chặt báng
CUP=[[58,30,34],[14,58,34],[16,58,34],[18,58,34],[22,56,34]] # tay trái: ngửa lòng đỡ thân súng, ngón ôm lên hai bên
def curl(p,amt=1.0,cup=False):  # uốn ngón tay nắm lại
    q=p.copy()
    for s,sg in(('L',1),('R',-1)):
        wr=J(p,'wrist.'+s); a=J(p,'finger2-1.'+s)-wr; b=J(p,'finger5-1.'+s)-wr; pn=np.cross(a,b)*sg; pn/=np.linalg.norm(pn)
        for f in range(1,6):
            M=np.eye(4); names=[f'finger{f}-{k}.{s}' for k in(1,2,3)]
            for k,n in enumerate(names):
                h=J(p,n); d=J(p,n,'tail')-h; d/=np.linalg.norm(d); ax=np.cross(pn,d)
                ang=np.radians((CUP if s=='L' and cup else TRIG if s=='R' and cup else FIST)[f-1][k])*amt
                R=np.eye(4); R[:3,:3]=rot(ax,ang); T=np.eye(4); T[:3,3]=h; Ti=np.eye(4); Ti[:3,3]=-h; M=M@(T@R@Ti)
                i=[x['name'] for x in BONES].index(n); w=FW[:,i:i+1]; q+= w*((np.c_[p,np.ones(len(p))]@M.T)[:,:3]-p)
    return q
def tris(fs,fv,fu):
    t=[];u=[];o=0
    for n in fs:
        for k in range(1,int(n)-1): t.append((fv[o],fv[o+k],fv[o+k+1])); u.append((fu[o],fu[o+k],fu[o+k+1]))
        o+=int(n)
    return np.array(t,np.int64),np.array(u,np.int64)
def proxy(f,p):
    m,a=load(f); sc=[abs(p[int(x[0])][i]-p[int(x[1])][i])/x[2] for i,x in enumerate(m['scale'])] if m.get('scale') else [1,1,1]
    r=a['refs'].reshape(-1,3); w=a['weights'].reshape(-1,3); o=a['offsets'].reshape(-1,3)*np.array(sc)
    v=(p[r]*w[:,:,None]).sum(1)+o; W=(W16[r]*w[:,:,None]).sum(1); W=np.clip(W,0,None); W/=np.maximum(W.sum(1,keepdims=True),1e-6)
    t,u=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']); return dict(v=v,W=W,t=t,tu=u,uv=a['uvs'].reshape(-1,2),dele=a.get('deleteVerts'),meta=m,refs=r)
def basemesh(p,keep):
    n=13380 # chỉ phần thân (bỏ khớp phụ)
    t,u=tris(BA['faceSizes'] if 'faceSizes' in BA else np.full(len(BA['faceVerts'])//4,4),BA['faceVerts'],BA['faceUVs']); ok=keep[t].all(1); return dict(v=p,W=W16/np.maximum(W16.sum(1,keepdims=True),1e-6),t=t[ok],tu=u[ok],uv=BA['uvs'].reshape(-1,2))
def normals(v,t):
    n=np.zeros_like(v); f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); [np.add.at(n,t[:,k],f) for k in range(3)]; return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
