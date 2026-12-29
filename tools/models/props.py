import bpy,sys,os,json,numpy as np,math
from PIL import Image
a=sys.argv[sys.argv.index('--')+1:]; R,OUT=a[:2]; ONLY=a[2:]; os.makedirs(OUT,exist_ok=True)
# tên: (mô hình, số tam giác, xoay Y độ, nửa kích thước mục tiêu [x,y,z] hoặc None, cách co: 'fit' giữ tỉ lệ / 'box' lấp đầy)
P=dict(crate=('wooden_crate_02',1500,0,(.45,.45,.45),'box'),crateS=('wooden_crate_01',1200,0,(.28,.28,.28),'box'),barrel=('wine_barrel_01',1100,0,(.34,.45,.34),'box'),gas=('small_lpg_tank',2200,0,(.17,.38,.17),'fit'),dieuhoa=('exterior_aircon_unit',900,0,(.42,.3,.17),'fit'),chair=('painted_wooden_chair_01',1100,0,(.25,.45,.25),'fit'),bench=('painted_wooden_bench',900,0,(.75,.23,.24),'box'),truongky=('chinese_sofa',2600,0,(.85,.42,.3),'fit'),sack=('cement_bag',900,0,(.26,.1,.36),'fit'),pot=('potted_plant_04',800,0,(.2,.2,.2),'fit'),bonsai=('potted_plant_02',2600,0,(.36,.62,.36),'fit'),tuche=('chinese_cabinet',2600,0,(.5,.85,.22),'box'),huongan=('chinese_console_table',2600,0,(1.1,.5,.34),'box'),amph=('antique_ceramic_vase_01',1500,0,(.17,.3,.17),'fit'),chum=('ceramic_vase_02',1500,0,(.32,.36,.32),'box'),binhgom=('ceramic_vase_01',1300,0,(.16,.28,.16),'fit'),tableL=('painted_wooden_table',900,0,(.85,.38,.42),'box'),shelf=('wooden_display_shelves_01',2200,0,(.7,.95,.18),'box'),bucket=('wooden_bucket_01',1500,0,(.16,.16,.16),'fit'),radio=('boombox',2400,0,(.26,.17,.12),'fit'),bed=('vintage_day_bed',2600,90,(.5,.36,1.),'box'),table=('chinese_tea_table',1500,0,(.4,.37,.4),'box'))
def one(k,c):
    n,tri,ry,h,mode=c; g=f'{R}/ph/{n}/{n}.gltf'; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=g); dg=bpy.context.evaluated_depsgraph_get(); obs=[o for o in bpy.data.objects if o.type=='MESH']; tot=sum(len(p.vertices)-2 for o in obs for p in o.data.polygons); mats=[]; Pn=[];No=[];UV=[];Mi=[]
    for o in obs:
        if tot>tri: q=o.modifiers.new('d','DECIMATE'); q.ratio=max(.02,tri/tot)
    dg.update()
    for o in obs:
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); m.calc_loop_triangles(); nl=len(m.loops); vi=np.empty(nl,int); m.loops.foreach_get('vertex_index',vi); co=np.array([tuple(v.co) for v in m.vertices]); cn=np.array([tuple(x.vector) for x in m.corner_normals]); uv=np.zeros(nl*2); m.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2); M=np.array(o.matrix_world); w=co@M[:3,:3].T+M[:3,3]; wn=cn@np.linalg.inv(M[:3,:3]); wn/=np.maximum(np.linalg.norm(wn,axis=1,keepdims=True),1e-9); T=np.array([t.loops[:] for t in m.loop_triangles]).reshape(-1); mi=np.array([t.material_index for t in m.loop_triangles]).repeat(3); nm=[s.material.name for s in o.material_slots]; 
        for x in nm:
            if x not in mats: mats.append(x)
        f=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1); Pn.append(f(w)[vi[T]]);No.append(f(wn)[T]);UV.append(uv[T]);Mi.append(np.array([mats.index(nm[i]) for i in mi]))
    V=np.concatenate(Pn);N=np.concatenate(No);U=np.concatenate(UV);Mi=np.concatenate(Mi)
    if ry: a=math.radians(ry); r=np.array([[math.cos(a),0,math.sin(a)],[0,1,0],[-math.sin(a),0,math.cos(a)]]); V=V@r.T;N=N@r.T
    mn,mx=V.min(0),V.max(0); V=V-(mn+mx)/2; H=(mx-mn)/2; t=np.array(h)/H; s=t if mode=='box' else np.full(3,t.min()); V=V*s; N=N/s; N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); H=H*s
    j=json.load(open(g)); gm={m['name']:m for m in j['materials']}; im=lambda t:f"{R}/ph/{n}/"+j['images'][j['textures'][t['index']]['source']]['uri']; nn=len(mats); gd=math.ceil(math.sqrt(nn)); S=512 if gd<2 else 512; A=[Image.new('RGBA',(S*gd,S*gd),(255,255,255,255)),Image.new('RGB',(S*gd,S*gd),(128,128,255)),Image.new('RGB',(S*gd,S*gd),(255,180,0))]; alpha=False
    for i,x in enumerate(mats):
        m=gm.get(x) or list(gm.values())[0]; pb=m['pbrMetallicRoughness']; pos=((i%gd)*S,(i//gd)*S)
        if pb.get('baseColorTexture'): c0=Image.open(im(pb['baseColorTexture'])).convert('RGBA').resize((S,S),Image.LANCZOS); A[0].paste(c0,pos); alpha|=m.get('alphaMode','OPAQUE')!='OPAQUE'
        if m.get('normalTexture'): A[1].paste(Image.open(im(m['normalTexture'])).convert('RGB').resize((S,S),Image.LANCZOS),pos)
        if pb.get('metallicRoughnessTexture'): A[2].paste(Image.open(im(pb['metallicRoughnessTexture'])).convert('RGB').resize((S,S),Image.LANCZOS),pos)
    if gd>1: U=U%1.0; U=np.stack([(U[:,0]+Mi%gd)/gd,1-((1-U[:,1])+Mi//gd)/gd],1)
    (A[0] if alpha else A[0].convert('RGB')).save(f'{OUT}/{k}_c.webp',quality=84); A[1].save(f'{OUT}/{k}_n.webp',quality=84); A[2].save(f'{OUT}/{k}_m.webp',quality=80)
    key=np.c_[np.round(V,4),np.round(N,2),np.round(U,4)]+0.0; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); nv=len(ix); open(f'{OUT}/{k}.bin','wb').write(V[ix].astype('<f4').tobytes()+N[ix].astype('<f4').tobytes()+U[ix].astype('<f4').tobytes()+inv.astype('<u4').tobytes()); print('XONG',k,tot,'->',len(inv)//3,'h',H.round(2).tolist(),nn,alpha); return dict(nv=nv,ni=len(inv),h=H.round(3).tolist(),a=bool(alpha))
idx=json.load(open(OUT+'/index.json')) if os.path.exists(OUT+'/index.json') else {}
for k,c in P.items():
    if ONLY and k not in ONLY: continue
    try: idx[k]=one(k,c)
    except Exception as e: print('LỖI',k,repr(e)[:200])
json.dump(idx,open(OUT+'/index.json','w'))
