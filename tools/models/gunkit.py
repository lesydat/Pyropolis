# Bộ dựng súng bằng Blender. Đơn vị mm trong hệ trục của game: x ngang, y lên, z dọc (nòng về -z), gốc ở tay cầm.
# Mỗi khối được bo cạnh; cuối cùng nướng bóng khe (AO) và vết mòn cạnh vào màu từng đỉnh.
import bpy,bmesh,json,math,os,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
METAL,GRAIN,POLISH,FABRIC=12,5,16,13
# vật liệu: (lớp bề mặt, màu tuyến tính, độ mòn cạnh)
MT=dict(walnut=(GRAIN,(.1,.043,.024),.4),nickel=(METAL,(.33,.325,.31),.5),inox=(METAL,(.27,.275,.285),.45),od=(POLISH,(.058,.066,.04),.5),sand=(POLISH,(.23,.17,.105),.4),steel=(METAL,(.045,.047,.051),1.5),dark=(METAL,(.012,.0125,.014),2.4),park=(METAL,(.019,.0195,.021),2.0),bright=(METAL,(.42,.42,.43),.3),alloy=(METAL,(.026,.027,.029),1.5),poly=(METAL,(.031,.032,.035),.9),poly2=(METAL,(.046,.048,.052),.8),grip=(METAL,(.022,.0225,.024),.8),green=(POLISH,(.052,.066,.034),.45),olive=(POLISH,(.075,.08,.048),.45),grey=(POLISH,(.10,.105,.105),.4),tan=(POLISH,(.2,.15,.09),.4),smoke=(POLISH,(.02,.0165,.011),.3),brass=(METAL,(.5,.32,.09),.3),copper=(METAL,(.42,.17,.08),.2),red=(POLISH,(.35,.02,.015),.3),rubber=(METAL,(.014,.014,.015),.5),hole=(FABRIC,(.0015,.0015,.0015),0),glass=(POLISH,(.02,.045,.085),0),white=(POLISH,(.55,.55,.5),0),wood=(GRAIN,(.2,.085,.042),.5))
class Gun:
    def __init__(s): bpy.ops.wm.read_factory_settings(use_empty=True); s.o=[]; s.extra=[]
    def _reg(s,ob,role,mat): ob['role']=role; ob['mat']=mat; s.o.append(ob); return ob
    def _mesh(s,me,name='m'): ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob
    # mặt bên [(z,y),...] đùn theo bề ngang w, tâm x; b: bán kính bo; holes: lỗ khoét
    def P(s,pts,w,mat,b=1.2,x=0,holes=(),role='body',seg=2,cut=False,sm=0):
        def ch(Q): # làm mềm góc (Chaikin), giữ nguyên cạnh dài
            for _ in range(sm):
                N=[]; n=len(Q)
                for i in range(n):
                    a,c=Q[i],Q[(i+1)%n]; L=math.hypot(c[0]-a[0],c[1]-a[1]) or 1; t=min(.25,7/L) if _==0 else .25; N+=[(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t),(c[0]+(a[0]-c[0])*t,c[1]+(a[1]-c[1])*t)]
                Q=N
            return Q
        pts=ch(pts); holes=[ch(h) for h in holes]
        cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
        for poly in [pts,*holes]:
            sp=cu.splines.new('POLY'); sp.points.add(len(poly)-1); sp.use_cyclic_u=True
            for q,(z,y) in zip(sp.points,poly): q.co=(-z/1000,y/1000,0,1)
        b=min(b,w*.49); cu.extrude=(w/2-b)/1000; cu.bevel_depth=b/1000; cu.offset=-b/1000; cu.bevel_resolution=max(0,seg-1); ob=bpy.data.objects.new('c',cu); bpy.context.collection.objects.link(ob); me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob)
        me.transform(Matrix(((0,0,1,x/1000),(0,1,0,0),(-1,0,0,0),(0,0,0,1)))); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); ob=s._mesh(me)
        return ob if cut else s._reg(ob,role,mat)
    # khối trụ từ a tới c (x,y,z)
    def C(s,a,c,r,mat,r2=None,n=24,b=.6,role='body',cut=False):
        a,c=Vector(a)/1000,Vector(c)/1000; d=c-a; bm=bmesh.new(); r2=r if r2 is None else r2; bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r/1000,radius2=r2/1000,depth=d.length)
        if b and min(r,r2)>1.2: bmesh.ops.bevel(bm,geom=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1.2],offset=min(b,min(r,r2)*.3)/1000,segments=2,affect='EDGES',profile=.5)
        me=bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation((a+c)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4()); ob=s._mesh(me); return ob if cut else s._reg(ob,role,mat)
    def Z(s,y,z0,z1,r,mat,x=0,**k): return s.C((x,y,z0),(x,y,z1),r,mat,**k)      # trụ dọc nòng
    def X(s,y,z,w,r,mat,x=0,**k): return s.C((x-w/2,y,z),(x+w/2,y,z),r,mat,**k)   # trụ ngang (chốt, ốc)
    # hộp tâm (x,y,z), cạnh (w,h,l)
    def B(s,c,d,mat,b=.8,rot=(0,0,0),role='body',cut=False,seg=2):
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=Vector(d)/1000,verts=bm.verts)
        if b: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(b,min(d)*.45)/1000,segments=seg,affect='EDGES',profile=.5)
        me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.transform(Matrix.Translation(Vector(c)/1000)@Matrix.Rotation(math.radians(rot[1]),4,'Y')@Matrix.Rotation(math.radians(rot[0]),4,'X')@Matrix.Rotation(math.radians(rot[2]),4,'Z')); ob=s._mesh(me); return ob if cut else s._reg(ob,role,mat)
    # vòng (vành cò, đầu ruồi): tâm, bán kính, tiết diện, góc bắt đầu–kết thúc
    def R(s,c,r,t,mat,axis='X',a0=0,a1=360,n=28,m=8,role='body',flat=1.):
        V=[];F=[]; full=a1-a0>=360; N=n if full else n+1
        for i in range(N):
            a=math.radians(a0+(a1-a0)*i/n)
            for j in range(m):
                q=2*math.pi*j/m; R_=r+t*math.cos(q); u,v,w=R_*math.cos(a),R_*math.sin(a),t*flat*math.sin(q); V.append((w,v,-u) if axis=='X' else (u,v,w))
        for i in range(n if full else n): 
            for j in range(m): a=i*m+j; b=((i+1)%N)*m+j; F.append((a,i*m+(j+1)%m,((i+1)%N)*m+(j+1)%m,b))
        if not full: F+= [tuple(range(m)),tuple(range((N-1)*m,N*m))[::-1]]
        me=bpy.data.meshes.new('r'); me.from_pydata([tuple((p[k]+c[k])/1000 for k in range(3)) for p in V],[],F); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return s._reg(s._mesh(me),role,mat)
    def cut(s,ob,*cs,mode='DIFFERENCE'):
        for c in cs:
            m=ob.modifiers.new('b','BOOLEAN'); m.operation=mode; m.object=c; m.solver='EXACT'; dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); old=ob.data; ob.data=me; bpy.data.meshes.remove(old); bpy.data.objects.remove(c)
        return ob
    def slits(s,ob,n,z0,dz,y,h,w,x,depth=1.2,tilt=0): # rãnh khía hai bên
        for i in range(n):
            for sx in(-1,1): s.cut(ob,s.B((sx*x,y,z0+i*dz),(depth*2,h,w),None,b=0,rot=(tilt,0,0),cut=True))
        return ob
    def rail(s,z0,z1,y,mat='dark',w=21,role='body'): # thanh ray 10 mm một nấc
        s.P([(z0,y-3),(z0,y+1.4),(z1,y+1.4),(z1,y-3)],w*.72,mat,.4,role=role); n=max(1,int(abs(z1-z0)/10))
        for i in range(n): z=min(z0,z1)+5+i*10; s.B((0,y+2.6,z),(w,4.4,5.3),mat,.6,role=role)
    def screw(s,y,z,x,r=3.2,mat='steel'):
        d=1 if x>0 else -1; o=s.C((x-d*1,y,z),(x+d*.9,y,z),r,mat,n=16,b=.4); s.cut(o,s.B((x+d*1,y,z),(1.4,r*1.5,r*.32),None,b=0,rot=(35,0,0),cut=True))
    def guard(s,z0,z1,y0,y1,w=11,t=3.2,mat='poly',r=8): # vành cò bo góc giữa z0 (trước) và z1 (sau)
        def rr(a,b,c,d,r): 
            Q=[]; 
            for (cz,cy,a0) in((b-r,c+r,-90),(a+r,c+r,180)): Q+=[(cz+r*math.cos(math.radians(a0+(k*22.5 if a0<0 else k*22.5))),cy+r*math.sin(math.radians(a0+k*22.5))) for k in range(5)]
            return Q
        o=rr(z0,z1,y0,y1,r); i=rr(z0+t,z1-t,y0+t,y1,max(2,r-t)); s.P([(z1,y1)]+[p for p in o][0:0]+[(z1,y0+r)]+[(z1-r+r*math.cos(math.radians(-k*22.5)),y0+r+r*math.sin(math.radians(-k*22.5))) for k in range(1,5)]+[(z0+r+r*math.cos(math.radians(-90-k*22.5)),y0+r+r*math.sin(math.radians(-90-k*22.5))) for k in range(0,5)]+[(z0,y1),(z0+t,y1)]+[(z0+t+(r-t)+(r-t)*math.cos(math.radians(180+k*22.5)),y0+r+(r-t)*math.sin(math.radians(180+k*22.5))) for k in range(0,5)]+[(z1-r+(r-t)*math.cos(math.radians(-90+k*22.5)),y0+r+(r-t)*math.sin(math.radians(-90+k*22.5))) for k in range(0,5)]+[(z1-t,y1)],w,mat,1.1)
    def trigger(s,z,y,mat='dark',h=20,w=6): s.P([(z+4,y+h*.55),(z-4,y+h*.55),(z-5.5,y+h*.2),(z-4.5,y-h*.15),(z-7.5,y-h*.45),(z-4.5,y-h*.5),(z-1,y-h*.2),(z-.5,y+h*.2)],w,mat,1.2)
    # nạp lưới đã chuyển đổi bằng guns.py (súng CC0 chưa có vật liệu), giữ màu từng phần
    def load(s,base):
        j=json.load(open(base+'.json')); b=open(base+'.bin','rb').read()
        for role,p in j['parts'].items():
            o,n=p['o'],p['nv']; V=np.frombuffer(b,'<f4',n*3,o).reshape(-1,3); D=np.frombuffer(b,np.uint8,n*4,o+n*32).reshape(-1,4); I=np.frombuffer(b,'<u4',p['ni'],o+n*36).reshape(-1,3); K=[tuple(int(v) for v in d) for d in D[I[:,0]]]
            for k in sorted(set(K)):
                T=I[[i for i,q in enumerate(K) if q==k]]; u,inv=np.unique(np.round(V[T.reshape(-1)],6),axis=0,return_inverse=True); F=[tuple(int(v) for v in f) for f in inv.reshape(-1,3) if len(set(f))==3]; me=bpy.data.meshes.new('l'); me.from_pydata([tuple(float(q) for q in v) for v in u],[],F); me.validate(); m='x%d_%d_%d_%d'%k; MT[m]=(k[3],tuple(v/200 for v in k[:3]),1.5 if k[3]==METAL else .6); s._reg(s._mesh(me),role,m)
        return j
    def bore(s,y,z,r,x=0): s.C((x,y,z-.3),(x,y,z+14),r,'hole',n=18,b=0)
    # xuất: lưới gộp theo vai trò, màu = vật liệu × bóng khe × mòn cạnh
    def out(s,name,dst,mz,lh=None,ch=None,edge=46,seed=3,ao=True):
        rg=np.random.default_rng(seed); R={}; allT=[]; allV=[]; off=0
        for ob in s.o:
            bm=bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.triangulate(bm,faces=bm.faces)
            for _ in range(5):
                E=[e for e in bm.edges if e.calc_length()>edge/1000]
                if not E: break
                bmesh.ops.subdivide_edges(bm,edges=E,cuts=1); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
            bmesh.ops.dissolve_degenerate(bm,dist=1e-6,edges=bm.edges); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); me=ob.data; bm.to_mesh(me); bm.free()
            if not len(me.polygons): continue
            me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)); me.calc_loop_triangles(); nv=len(me.vertices); co=np.empty(nv*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.array([l.vertex_index for l in me.loops]); cn=np.array([tuple(q.vector) for q in me.corner_normals]); tr=np.array([t.loops[:] for t in me.loop_triangles]); vn=np.array([tuple(v.normal) for v in me.vertices])
            cv=np.zeros(nv); ct=np.zeros(nv); ed=np.array([e.vertices[:] for e in me.edges]); d=co[ed[:,1]]-co[ed[:,0]]; L=np.maximum(np.linalg.norm(d,axis=1),1e-7); k=-(vn[ed[:,0]]*d).sum(1)/L; k2=(vn[ed[:,1]]*d).sum(1)/L; np.add.at(cv,ed[:,0],k); np.add.at(cv,ed[:,1],k2); np.add.at(ct,ed[:,0],1); np.add.at(ct,ed[:,1],1); cv/=np.maximum(ct,1)
            allV.append(co); allT.append(vi[tr]+off); off+=nv; R.setdefault(ob['role'],[]).append((ob['mat'],co,vn,vi,cn,tr,np.clip((cv-.1)/.42,0,1)))
        V=np.concatenate(allV); T=np.concatenate(allT); tree=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(q) for q in t) for t in T]); D=[]; g=(1+5**.5)/2
        for i in range(18): z=1-(i+.5)/18*.94; r=math.sqrt(1-z*z); D.append((r*math.cos(2*math.pi*i/g),r*math.sin(2*math.pi*i/g),z))
        out=dict(q=1,parts={},mz=[round(v/1000,4) for v in mz]); blob=b''; lo=V.min(0); hi=V.max(0); out['bb']=[lo.round(3).tolist(),hi.round(3).tolist()]; sc=float(np.abs(V).max())*1.001/32767; out['sc']=sc; tot=0
        if lh: out['lh']=[v/1000 for v in lh]
        if ch: out['ch']=[v/1000 for v in ch]
        for role,L in R.items():
            P=[];N=[];C=[];I=[];n0=0
            for mat,co,vn,vi,cn,tr,cvx in L:
                ly,col,we=MT[mat]; A=np.ones(len(co))
                if ao and mat!='hole':
                    for i,(p,nn) in enumerate(zip(co,vn)):
                        nn=Vector(nn); 
                        if nn.length<.5: continue
                        q=nn.to_track_quat('Z','Y'); o=Vector(p)+nn*.0004; h=0
                        for dd in D:
                            hit=tree.ray_cast(o,q@Vector(dd),.03)
                            if hit[3] is not None: h+=1-hit[3]/.03*.8
                        A[i]=1-min(1,h/len(D)*1.15)
                noise=.86+.28*rg.random(len(co)); w=1+we*cvx**1.5*(.55+.9*rg.random(len(co))); f=(.3+.7*A)*noise*w; c=np.clip(np.array(col)[None]*f[:,None]*200,0,255); lv=vi[tr].reshape(-1); ln=tr.reshape(-1); key=np.c_[lv,np.round(cn[ln]*24).astype(int)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); P.append(co[lv[ix]]);N.append(cn[ln[ix]]);C.append(np.c_[c[lv[ix]],np.full(len(ix),ly)]);I.append(inv+n0); n0+=len(ix)
            P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);I=np.concatenate(I); nv=len(P); b=np.round(P/sc).astype('<i2').tobytes(); b+=b'\0'*(-len(b)%4); b+=np.c_[np.round(N*127),np.zeros(nv)].astype(np.int8).tobytes()+np.round(C).astype(np.uint8).tobytes()+(I.astype('<u2').tobytes()+b'\0'*(len(I)%2*2) if nv<65536 else I.astype('<u4').tobytes()); out['parts'][role]=dict(o=len(blob),nv=nv,ni=len(I),s=int(nv<65536)); blob+=b; tot+=len(I)//3
        os.makedirs(dst,exist_ok=True); open(f'{dst}/{name}.bin','wb').write(blob); json.dump(out,open(f'{dst}/{name}.json','w')); print('XONG',name,'tam giác',tot,'KB',len(blob)//1024,out['bb'],flush=True)
