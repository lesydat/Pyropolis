# Bộ dựng súng bằng Blender. Đơn vị mm trong hệ trục của game: x ngang, y lên, z dọc (nòng về -z), gốc ở tay cầm.
# Mỗi khối được bo cạnh; cuối cùng nướng bóng khe (AO) và vết mòn cạnh vào màu từng đỉnh.
import bpy,bmesh,json,math,os,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
METAL,GRAIN,POLISH,FABRIC,PLAIN=12,5,16,13,14
# vật liệu: (lớp bề mặt, màu tuyến tính, độ mòn cạnh)
MT=dict(walnut=(GRAIN,(.075,.034,.019),.35),nickel=(METAL,(.3,.297,.288),.45),inox=(METAL,(.25,.254,.262),.4),od=(PLAIN,(.030,.034,.021),.35),sand=(PLAIN,(.135,.108,.071),.3),steel=(METAL,(.095,.098,.105),1.0),dark=(METAL,(.034,.0355,.039),1.5),park=(METAL,(.052,.053,.056),1.3),bright=(METAL,(.42,.42,.43),.3),alloy=(METAL,(.05,.052,.056),1.2),
 poly=(PLAIN,(.0095,.0101,.0112),.5),poly2=(PLAIN,(.0175,.0185,.0205),.45),grip=(PLAIN,(.0062,.0065,.0072),.5),green=(PLAIN,(.036,.044,.024),.35),olive=(PLAIN,(.046,.052,.031),.35),grey=(PLAIN,(.062,.065,.064),.3),tan=(PLAIN,(.13,.1,.065),.3),smoke=(POLISH,(.030,.025,.018),.25),brass=(METAL,(.5,.32,.09),.3),copper=(METAL,(.42,.17,.08),.2),red=(PLAIN,(.30,.018,.012),.3),bake=(POLISH,(.17,.045,.016),.5),rubber=(PLAIN,(.0065,.0065,.007),.3),hole=(FABRIC,(.0015,.0015,.0015),0),glass=(POLISH,(.02,.045,.085),0),white=(PLAIN,(.55,.55,.5),0),dot=(PLAIN,(.5,.02,.01),0),wood=(GRAIN,(.2,.085,.042),.5))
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
        me=s._ext(ch(pts),[ch(h) for h in holes],w,b,seg); me.transform(Matrix(((0,0,1,x/1000),(0,1,0,0),(-1,0,0,0),(0,0,0,1)))); ob=s._mesh(s._norm(me)); return ob if cut else s._reg(ob,role,mat)
    def _norm(s,me): bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return me
    def _ext(s,pts,holes,w,b,seg): # đa giác (u,v) đùn dọc trục thứ ba, bo cạnh; u ngược dấu z khi dùng cho mặt bên
        cu=bpy.data.curves.new('p','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'
        for poly in [pts,*holes]:
            sp=cu.splines.new('POLY'); sp.points.add(len(poly)-1); sp.use_cyclic_u=True
            for q,(z,y) in zip(sp.points,poly): q.co=(-z/1000,y/1000,0,1)
        b=min(b,w*.49); cu.extrude=(w/2-b)/1000; cu.bevel_depth=b/1000; cu.offset=-b/1000; cu.bevel_resolution=max(0,seg-1); ob=bpy.data.objects.new('c',cu); bpy.context.collection.objects.link(ob); me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); return me
    # tiết diện (x,y) đùn dọc nòng từ z0 tới z1. half: chỉ cho nửa phải, tự đối xứng
    def E(s,pts,z0,z1,mat,b=.8,role='body',seg=2,cut=False,half=True,x=0,sub=0):
        if half: pts=list(pts)+[(-a,c) for a,c in reversed(pts) if abs(a)>1e-6]
        for _ in range(sub): pts=[q for i in range(len(pts)) for a,c in ((pts[i],pts[(i+1)%len(pts)]),) for q in ((a[0]*.75+c[0]*.25,a[1]*.75+c[1]*.25),(a[0]*.25+c[0]*.75,a[1]*.25+c[1]*.75))]
        me=s._ext([(-a,c) for a,c in pts],[],abs(z1-z0),b,seg); me.transform(Matrix.Translation((x/1000,0,(z0+z1)/2000))); ob=s._mesh(s._norm(me)); return ob if cut else s._reg(ob,role,mat)
    # khối thuôn qua nhiều tiết diện siêu elip. axis Y: (y, tâm z, nửa dài trước, nửa dài sau, nửa rộng, độ vuông); axis Z: (z, tâm y, nửa dưới, nửa trên, nửa rộng, độ vuông)
    def L(s,st,mat,axis='Y',n=40,role='body',cut=False,r=3,sub=4,x=0):
        S=[tuple(map(float,q)) for q in st]; Q=[]
        for i in range(len(S)-1): # nội suy mượt giữa các tiết diện
            a,b,c,d=S[max(0,i-1)],S[i],S[i+1],S[min(len(S)-1,i+2)]
            for k in range(sub): t=k/sub; Q.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in range(6)))
        Q.append(S[-1]); sg=1 if S[-1][0]>S[0][0] else -1; rr=min(r,*(min(q[2],q[3],q[4])*.8 for q in(S[0],S[-1]))); cap=lambda q,e:[(q[0]+e*sg*rr*math.sin(k*math.pi/6),q[1],q[2]-rr*(1-math.cos(k*math.pi/6)),q[3]-rr*(1-math.cos(k*math.pi/6)),q[4]-rr*(1-math.cos(k*math.pi/6)),q[5]) for k in(1,2,3)]
        # đầu bo tròn nằm trong chiều dài đã cho
        A=(S[0][0]+sg*rr,*S[0][1:]); B=(S[-1][0]-sg*rr,*S[-1][1:]); Q=[q for q in Q if sg*(q[0]-A[0])>.3 and sg*(B[0]-q[0])>.3]; Q=cap(A,-1)[::-1]+[A]+Q+[B]+cap(B,1); V=[];F=[]
        for t,c,a0,a1,b,p in Q:
            for k in range(n): q=2*math.pi*k/n; u,v=math.cos(q),math.sin(q); h=b*math.copysign(abs(u)**(2/p),u)+x; w=(a1 if v>0 else a0)*math.copysign(abs(v)**(2/p),v)+c; V.append((h,t,w) if axis=='Y' else (h,w,t))
        for i in range(len(Q)-1): F+=[(i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k) for k in range(n)]
        F+=[tuple(range(n)),tuple(range((len(Q)-1)*n,len(Q)*n))]; me=bpy.data.meshes.new('l'); me.from_pydata([tuple(q/1000 for q in v) for v in V],[],F); ob=s._mesh(s._norm(me)); return ob if cut else s._reg(ob,role,mat)
    # khía vảy: chóp nhỏ mọc trên bề mặt của các khối obs, trong vùng poly. ax 'x': poly (z,y) nhìn từ bên sg; ax 'z': poly (x,y) nhìn từ trước (-1) hoặc sau (+1); ax 'y': poly (z,x) nhìn từ trên/dưới
    def K(s,obs,poly,sg,pitch,h,mat,ax='x',rot=45,role='body',ratio=1.,flat=0.):
        V=[];F=[]
        for ob in(obs if isinstance(obs,(list,tuple)) else [obs]): o=len(V); V+=[tuple(v.co) for v in ob.data.vertices]; F+=[tuple(o+i for i in p.vertices) for p in ob.data.polygons]
        tree=BVHTree.FromPolygons(V,F); inside=lambda u,v:sum((a[1]>v)!=(b[1]>v) and u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0] for a,b in zip(poly,poly[1:]+poly[:1]))%2; ca,sa=math.cos(math.radians(rot)),math.sin(math.radians(rot)); uu=[p[0] for p in poly]; vv=[p[1] for p in poly]; cu,cv=(min(uu)+max(uu))/2,(min(vv)+max(vv))/2; R_=math.hypot(max(uu)-min(uu),max(vv)-min(vv))/2+pitch; n=int(R_/pitch)+1; m=int(R_/pitch/ratio)+1; D={'x':Vector((-sg,0,0)),'z':Vector((0,0,-sg)),'y':Vector((0,-sg,0))}[ax]
        def hit(u,v):
            o={'x':Vector((sg*.2,v/1000,u/1000)),'z':Vector((u/1000,v/1000,sg*1.2)),'y':Vector((v/1000,sg*.4,u/1000))}[ax]; q=tree.ray_cast(o,D); return (q[0],q[1]) if q[0] is not None and q[1].dot(D)*q[1].dot(D)>.08 else None
        W=[];G=[]
        for i in range(-n,n+1):
            for j in range(-m,m+1):
                P=[(cu+(a*ca-b*sa),cv+(a*sa+b*ca)) for a,b in(((i+e)*pitch,(j+f)*pitch*ratio) for e,f in((0,0),(1,0),(1,1),(0,1),(.5,.5)))]
                if not all(inside(*p) for p in P[:4]): continue
                H=[hit(*p) for p in P]
                if None in H: continue
                nn=H[4][1] if H[4][1].dot(D)<0 else -H[4][1]; o=len(W); C=[q[0]-nn*.0002 for q in H[:4]]; ap=H[4][0]+nn*(h/1000)
                if flat: W+=C+[c+(ap-c)*0+(nn*(h/1000+.0002))+(H[4][0]-c)*(1-flat) for c in C]; G+=[(o,o+1,o+5,o+4),(o+1,o+2,o+6,o+5),(o+2,o+3,o+7,o+6),(o+3,o,o+4,o+7),(o+4,o+5,o+6,o+7)]
                else: W+=C+[ap]; G+=[(o,o+1,o+4),(o+1,o+2,o+4),(o+2,o+3,o+4),(o+3,o,o+4)]
        if not W: print('  khía rỗng',ax,sg,poly[:2]); return
        me=bpy.data.meshes.new('k'); me.from_pydata([tuple(v) for v in W],[],G); me.update(); ob=s._mesh(me)
        if me.polygons and me.polygons[0].normal.dot(D)>0: me.flip_normals()
        ob['raw']=1; return s._reg(ob,role,mat)
    # chữ nổi khắc trên thân (chỉ cỡ đạn, số sê-ri tự đặt; không ghi tên hãng)
    def T(s,txt,size,x,y,z,mat='white',role='body',d=.12):
        cu=bpy.data.curves.new('t','FONT'); cu.body=txt; cu.size=size/1000; cu.extrude=d/1000; cu.resolution_u=1; cu.align_x='CENTER'; cu.align_y='CENTER'; ob=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(ob); me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(ob); k=1 if x<0 else -1; me.transform(Matrix(((0,0,-k,x/1000),(0,1,0,y/1000),(k,0,0,z/1000),(0,0,0,1)))); ob=s._mesh(me); return s._reg(ob,role,mat)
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
                q=2*math.pi*j/m; R_=r+t*math.cos(q); u,v,w=R_*math.cos(a),R_*math.sin(a),t*flat*math.sin(q); V.append((w,v,-u) if axis=='X' else (u,w,v) if axis=='Y' else (u,v,w))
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
    def out(s,name,dst,mz,lh=None,ch=None,edge=46,seed=3,ao=True,pv=None):
        rg=np.random.default_rng(seed); R={}; allT=[]; allV=[]; off=0
        for ob in s.o:
            bm=bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.triangulate(bm,faces=bm.faces)
            for _ in range(0 if ob.get('raw') else 5):
                E=[e for e in bm.edges if e.calc_length()>edge/1000]
                if not E: break
                bmesh.ops.subdivide_edges(bm,edges=E,cuts=1); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
            bmesh.ops.dissolve_degenerate(bm,dist=1e-6,edges=bm.edges); bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3]); me=ob.data; bm.to_mesh(me); bm.free()
            if not len(me.polygons): continue
            me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(12 if ob.get('raw') else 38)); me.calc_loop_triangles(); nv=len(me.vertices); co=np.empty(nv*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.array([l.vertex_index for l in me.loops]); cn=np.array([tuple(q.vector) for q in me.corner_normals]); tr=np.array([t.loops[:] for t in me.loop_triangles]); vn=np.array([tuple(v.normal) for v in me.vertices])
            cv=np.zeros(nv); ct=np.zeros(nv); ed=np.array([e.vertices[:] for e in me.edges]); d=co[ed[:,1]]-co[ed[:,0]]; L=np.maximum(np.linalg.norm(d,axis=1),1e-7); k=-(vn[ed[:,0]]*d).sum(1)/L; k2=(vn[ed[:,1]]*d).sum(1)/L; np.add.at(cv,ed[:,0],k); np.add.at(cv,ed[:,1],k2); np.add.at(ct,ed[:,0],1); np.add.at(ct,ed[:,1],1); cv/=np.maximum(ct,1)
            allV.append(co); allT.append(vi[tr]+off); off+=nv; R.setdefault(ob['role'],[]).append((ob['mat'],co,vn,vi,cn,tr,np.clip((cv-.1)/.42,0,1)))
        V=np.concatenate(allV); T=np.concatenate(allT); tree=BVHTree.FromPolygons([tuple(v) for v in V],[tuple(int(q) for q in t) for t in T]); D=[]; g=(1+5**.5)/2
        for i in range(18): z=1-(i+.5)/18*.94; r=math.sqrt(1-z*z); D.append((r*math.cos(2*math.pi*i/g),r*math.sin(2*math.pi*i/g),z))
        out=dict(q=1,g=1,nr=getattr(s,'nr',0),parts={},mz=[round(v/1000,4) for v in mz]); blob=b''; lo=V.min(0); hi=V.max(0); out['bb']=[lo.round(3).tolist(),hi.round(3).tolist()]; sc=float(np.abs(V).max())*1.001/32767; out['sc']=sc; tot=0
        if lh: out['lh']=[v/1000 for v in lh]
        if ch: out['ch']=[v/1000 for v in ch]
        if pv: out['pv']={k:[q/1000 for q in v] for k,v in pv.items()}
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
                sn=np.sin(co[:,2]*61+co[:,1]*47+1.3)*np.sin(co[:,1]*83-co[:,2]*39+co[:,0]*70); noise=1+.045*sn; w=1+we*cvx**1.5*(.8+.35*sn); f=(.3+.7*A)*noise*w; c=np.sqrt(np.clip(np.array(col)[None]*f[:,None],0,1))*255; lv=vi[tr].reshape(-1); ln=tr.reshape(-1); key=np.c_[lv,np.round(cn[ln]*24).astype(int)]; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); P.append(co[lv[ix]]);N.append(cn[ln[ix]]);C.append(np.c_[c[lv[ix]],np.full(len(ix),ly)]);I.append(inv+n0); n0+=len(ix)
            P=np.concatenate(P);N=np.concatenate(N);C=np.concatenate(C);I=np.concatenate(I); nv=len(P); b=np.round(P/sc).astype('<i2').tobytes(); b+=b'\0'*(-len(b)%4); b+=np.c_[np.round(N*127),np.zeros(nv)].astype(np.int8).tobytes()+np.round(C).astype(np.uint8).tobytes()+(I.astype('<u2').tobytes()+b'\0'*(len(I)%2*2) if nv<65536 else I.astype('<u4').tobytes()); out['parts'][role]=dict(o=len(blob),nv=nv,ni=len(I),s=int(nv<65536)); blob+=b; tot+=len(I)//3
        os.makedirs(dst,exist_ok=True); open(f'{dst}/{name}.bin','wb').write(blob); json.dump(out,open(f'{dst}/{name}.json','w')); print('XONG',name,'tam giác',tot,'KB',len(blob)//1024,out['bb'],flush=True)
