import bpy,sys,os,json,numpy as np,math
from PIL import Image
R=sys.argv[sys.argv.index('--')+1]; OUT=sys.argv[sys.argv.index('--')+2]; ONLY=sys.argv[sys.argv.index('--')+3:]; os.makedirs(OUT,exist_ok=True)
def load(f):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if f.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=f,use_scripts=False,load_ui=False)
    elif f.endswith('.obj'): bpy.ops.wm.obj_import(filepath=f)
    elif f.endswith('.fbx'): bpy.ops.import_scene.fbx(filepath=f)
    else: bpy.ops.import_scene.gltf(filepath=f)
AX={'-gy':lambda v:np.stack([-v[:,0],v[:,2],v[:,1]],1),'-gx':lambda v:np.stack([-v[:,2],v[:,1],v[:,0]],1),'y':lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1),'-y':lambda v:np.stack([-v[:,0],v[:,2],v[:,1]],1),'x':lambda v:np.stack([-v[:,1],v[:,2],-v[:,0]],1),'-x':lambda v:np.stack([v[:,1],v[:,2],v[:,0]],1),'up':lambda v:np.stack([v[:,1],v[:,2],v[:,0]],1)}
ph=lambda n,m=None:(lambda b:dict(c=f'{b}_diff_1k.jpg',n=f'{b}_nor_gl_1k.jpg',orm=f'{b}_arm_1k.jpg'))(f'{R}/ph/{n}/textures/{m or n}')
DE=lambda k:{a:f'{R}/oga/desert_eagle_0/Export/Textures/Desert Eagle 6_{k}_{b}.png' for a,b in dict(c='BaseColor',n='Normal',r='Roughness',m='Metallic').items()}
P5=f'{R}/oga/pistolfbxgltftexturesblend_1/Textures/Pistol_2/Pistol_2_'; M4=f'{R}/oga/m4a1_0/M4A1/M4A1_'
ME,GR,PO,FA=12,5,16,13
W=dict(
 falco=dict(f='oga/m4a1_0/M4A1/M4A1.fbx',ax='y',s=1,g=(-.1,-.085),mag=['Magazine'],sl=['Charging_Handle'],tex=[dict(c=M4+'Base_Color.png',n=M4+'Normal.png',r=M4+'Roughness.png',m=M4+'Metallic.png')],lh=(.19,.01)),
 lupo=dict(f='oga/akm54/akm54.blend',ax='y',s=.95,g=(-.205,-.1),tex='pack',lh=(.12,-.02),magbox=(-.11,.12,-.3,-.075)),
 gufo=dict(f='ph/service_pistol/service_pistol.gltf',ax='x',s=1,g=(-.012,-.005),skip=['_b','bullet','magazine'],keep=['_a'],sl=['slide_a'],tex=[ph('service_pistol')]),
 volpe=dict(f='oga/pistolfbxgltftexturesblend_1/GLTF/Pistol.gltf',ax='x',s=1.05,g=(-.05,.062),skip=['Pistol_Magazine#'],mag=['Pistol_Magazine.001'],sl=['Slide'],tex=[dict(c=P5+'Albedo.png',n=P5+'Normal.png',r=P5+'Roughness.png',m=P5+'Metalness.png')]),
 toro=dict(f='oga/desert_eagle_0/Export/Desert Eagle.fbx',ax='-y',s=.0587,g=(1.52,-1.2),skip=['Bullets'],mag=['Magazine'],sl=['Slide#','Ironsights','Safety','Hammer'],mats=['Barrel','Accessories','Frame','Grip','Slide','Magazine'],tex=[DE(k) for k in('Barrel','Accessories','Frame','Grip','Slide','Magazine')]),
 nibbio=dict(f='ph/bolt_action_rifle_7_62/bolt_action_rifle_7_62.gltf',ax='x',s=.95,g=(-.352,-.006),skip=['bul'],sl=['7_62_bol'],mats=['bolt_action_rifle_7_62','accesories'],tex=[ph('bolt_action_rifle_7_62'),ph('bolt_action_rifle_7_62','bolt_action_rifle_7_62_accesories')],lh=(-.06,-.02)),
 zanzara=dict(f='oga/uzi/uzi.blend',ax='-x',s=.062,g=(.1,.05),mag=['Mag'],lay={'Material':(PO,(.034,.035,.038)),'Material.001':(PO,(.05,.052,.055)),'Material.002':(PO,(.018,.018,.02))},lh=(-2.2,1.1)),
 calabrone=dict(f='oga/MachineGun/MachineGun/MachineGun.fbx',ax='y',s=.139,g=(-1.06,-.3),lay={'lambert1':(PO,(.035,.036,.039)),'lambert2':(PO,(.095,.085,.06)),'lambert3':(PO,(.022,.022,.024))},lh=(1.0,.1),magbox=(-.4,.35,-.95,-.12)),
 cinghiale=dict(f='oga/Shotgun_2/Shotgun.blend',ax='y',s=.86,g=(-.2,-.02),lay={'Synthetic':(PO,(.03,.031,.034)),'Wood':(GR,(.42,.24,.13))},lh=(.17,.03),slbox=(.05,.33,-.02,.075,'Wood')),
 aquila=dict(f='oga/ksr-29/ksr-29.blend',ax='x',s=.142,g=(-1.86,-.42),skip=['Plane','Cube.001'],mag=['Cube.004'],lay={'Material.003':(PO,(.085,.09,.065))},olay={'Cube.003':(PO,(.022,.023,.025))},lh=(.9,-.12)),
 martello=dict(f='oga/smallarms/g3a3.blend',ax='y',s=.108,g=(-1.84,-.62),lay={'Material':(PO,(.034,.035,.038)),'Material.001':(PO,(.07,.08,.05)),'Material.002':(PO,(.022,.022,.024))},lh=(1.6,-.05),box=1),
 mazza=dict(f='ph/sledgehammer_01/sledgehammer_01.gltf',ax='up',s=.72,g=(0,-.5),tex=[ph('sledgehammer_01')]),
 glock=dict(f='gun2/glock/g.obj',ax='-gx',s=.0218,lx=1.42,g=(3.2,-1.35),lat=(2,-.225),lay={'Material.014':(PO,(.02,.02,.022)),'Material.012':(PO,(.06,.06,.058)),'Material.005':(ME,(.12,.12,.125)),'Material.009':(PO,(.03,.031,.033)),'Material.006':(PO,(.022,.022,.024)),'Material.010':(ME,(.1,.1,.105))},fn=lambda c,n:np.where((c[:,1]>1.68)&(c[:,0]>-9),'slide','body').astype(object),reg=[(-9,9,1.68,3,(ME,(.055,.056,.06)))]),
 m16=dict(f='oga/m16_0/m16_0.blend',ax='x',s=.1015,g=(-2.08,-.36),lat=(1,.1),magbox=(-1.2,-.2,-1.35,-.27),lay={'Material':(PO,(.014,.0145,.016))},reg=[(-5,-2.35,-1.3,.8,(PO,(.008,.008,.009))),(.02,2.98,-.32,.5,(PO,(.008,.008,.009))),(-2.6,-1.7,-1,-.05,(PO,(.008,.008,.009))),(-1.2,-.2,-1.35,-.27,(ME,(.03,.031,.034))),(2.98,5,-.5,.9,(ME,(.022,.023,.025)))],lh=(1.1,-.2)),
 svd=dict(f='oga/smallarms/dragunov.blend',ax='y',s=.1228,g=(-2.85,-.5),lat=(0,-4.825),magbox=(-1.7,-.8,-.96,-.13),lay={'Material':(GR,(.2,.085,.042)),'Material.001':(ME,(.1,.102,.108)),'Material.002':(PO,(.03,.031,.033)),'Material.003':(PO,(.02,.02,.021)),'Material.004':(PO,(.05,.03,.02))},lh=(.75,-.1)),
 benelli=dict(f='gun2/b1/Benelli_M1.blend',ax='-x',s=.222,g=(1.02,.0),lay={},olay={'Cylinder':(ME,(.075,.077,.082)),'Cylinder.001':(ME,(.12,.12,.125)),'Cylinder.002':(PO,(.7,.3,.1)),'Plane':(PO,(.021,.021,.023)),'Plane.001':(ME,(.06,.061,.065)),'Plane.002':(PO,(.021,.021,.023)),'Plane.003':(ME,(.08,.08,.085)),'Plane.004':(ME,(.3,.3,.31)),'Plane.005':(ME,(.12,.12,.13))},sl=['Plane.004'],lh=(-.65,0)),
 mac10=dict(f='gun2/mac/SMG-10.obj',ax='-gy',s=.0793,g=(.26,.45),lay={'SMG-10_Mat':(PO,(.022,.0225,.025)),'reg0':(ME,(.05,.05,.055))},fn=lambda c,n:np.where(c[:,2]<-.02,'mag','body').astype(object)),
 g3=dict(f='oga/smallarms/g3a3.blend',ax='y',s=.115,g=(-1.84,-.62),magbox=(-1.2,.0,-1.9,-.62),lay={'Material':(PO,(.02,.021,.024)),'Material.001':(PO,(.016,.017,.018)),'Material.002':(PO,(.014,.014,.016))},lh=(1.6,-.05)),
 m3=dict(f='gun2/b1/Benelli_M1.blend',ax='-x',s=.222,g=(1.02,.0),lay={},olay={'Cylinder':(ME,(.075,.077,.082)),'Cylinder.001':(ME,(.12,.12,.125)),'Cylinder.002':(PO,(.7,.3,.1)),'Plane':(PO,(.021,.021,.023)),'Plane.001':(ME,(.06,.061,.065)),'Plane.002':(PO,(.021,.021,.023)),'Plane.003':(ME,(.08,.08,.085)),'Plane.004':(ME,(.3,.3,.31)),'Plane.005':(ME,(.12,.12,.13))},sl=['Plane#'],lh=(-.65,0)),
 he=dict(f='oga/mk2_grenade/mk2_grenade.glb',ax='x',s=.9,g=(0,0),tex='pack'),
)
def match(n,L): return any((n==k[:-1]) if k.endswith('#') else (k in n) for k in L)
for k,c in W.items():
    if ONLY and k not in ONLY: continue
    load(f'{R}/'+c['f']); dg=bpy.context.evaluated_depsgraph_get(); parts={'body':[],'mag':[],'slide':[]}; ax=AX[c['ax']]; g=c['g']; sg=-1 if c['ax'][0]=='-' else 1
    if c['ax']=='up': g3=np.array([0,g[1]*c['s'],0]); off=np.array([0,-.08,0])-g3
    else: g3=np.array([0,g[1]*c['s'],-sg*g[0]*c['s']]); off=np.array([0,-.045,.018])-g3
    if k=='he': off=np.zeros(3)
    for o in list(bpy.data.objects):
        if o.type!='MESH' or match(o.name,c.get('skip',[])) or (c.get('keep') and not match(o.name,c['keep'])): continue
        e=o.evaluated_get(dg); m=e.to_mesh(); 
        if not len(m.polygons): continue
        if c.get('lay'):
            m2=bpy.data.meshes.new_from_object(e); bpy.data.objects.new('t',m2); m=m2; m.shade_smooth(); m.set_sharp_from_angle(angle=math.radians(32))
        m.calc_loop_triangles(); M=np.array(o.matrix_world); nl=len(m.loops); nv=len(m.vertices); co=np.empty(nv*3); m.vertices.foreach_get('co',co); co=co.reshape(-1,3); vi=np.empty(nl,int); m.loops.foreach_get('vertex_index',vi); cn=np.array([tuple(x.vector) for x in m.corner_normals]); uv=np.zeros(nl*2)
        if m.uv_layers: m.uv_layers.active.data.foreach_get('uv',uv)
        uv=uv.reshape(-1,2); w=(co@M[:3,:3].T+M[:3,3]); wn=cn@np.linalg.inv(M[:3,:3]); wn/=np.maximum(np.linalg.norm(wn,axis=1,keepdims=True),1e-9); tr=np.array([t.loops[:] for t in m.loop_triangles]); mi=np.array([t.material_index for t in m.loop_triangles]); flip=np.linalg.det(M[:3,:3])<0
        if flip: tr=tr[:,::-1]
        if c.get('lat'): w=w.copy(); w[:,c['lat'][0]]-=c['lat'][1]
        P=ax(w)*c['s']*np.array([c.get('lx',1),1,1])+off; N=ax(wn); names=[s.material.name if s.material else '' for s in o.material_slots] or ['']
        role='mag' if match(o.name,c.get('mag',[])) else 'slide' if match(o.name,c.get('sl',[])) else 'body'; rl=np.full(len(tr),role,object); cen=w[vi[tr]].mean(1); q=0 if c['ax'][-1]=='x' else 1
        if c.get('magbox'): a,b,z0,z1=c['magbox']; # nhóm liền khối nằm trong hộp băng đạn
        if c.get('magbox'): rl[(cen[:,q]>a)&(cen[:,q]<b)&(cen[:,2]>z0)&(cen[:,2]<z1)]='mag'
        if c.get('slbox'): a,b,z0,z1,mn=c['slbox']; rl[(cen[:,q]>a)&(cen[:,q]<b)&(cen[:,2]>z0)&(cen[:,2]<z1)&np.array([names[min(x,len(names)-1)]==mn for x in mi])]='slide'
        nmA=np.array([names[min(x,len(names)-1)] for x in mi],object)
        if c.get('fn'): rl=c['fn'](cen,nmA)
        hq=1 if c['ax']=='-gx' else 2
        for ri,(a,b,z0,z1,l) in enumerate(c.get('reg',[])): nmA[(cen[:,q]>a)&(cen[:,q]<b)&(cen[:,hq]>z0)&(cen[:,hq]<z1)&(np.char.find(nmA.astype(str),'.012')<0)]=f'reg{ri}'; c['lay'][f'reg{ri}']=l
        for r in set(rl):
            s=rl==r; T=tr[s]; parts[r].append((P[vi[T]].reshape(-1,3),N[T].reshape(-1,3),uv[T].reshape(-1,2),list(nmA[s]),o.name))
    out={'parts':{}}; blob=b''; texd=c.get('tex')
    if texd=='pack':
        F={}
        for i in bpy.data.images:
            if not i.size[0]: continue
            p=f'{R}/oga/{k}_{i.name}.png'.replace(' ','_'); s0=bpy.context.scene; i.filepath_raw=p; i.file_format='PNG'; i.save(); F[i.name]=p
        fd=lambda *K:next((p for n,p in F.items() if any(x in n for x in K)),None); texd=[dict(c=fd('BaseColor'),n=fd('Normal'),r=fd('Roughness'),m=fd('Metallic'),orm=fd('OcclusionLow'))]; print(k,list(F))
    if texd:
        n=len(texd); gd=math.ceil(math.sqrt(n)); S=1024//gd if gd<3 else 512; A=[Image.new('RGB',(S*gd,S*gd)) for _ in range(3)]
        for i,t in enumerate(texd):
            pos=((i%gd)*S,(i//gd)*S); op=lambda p,m:Image.open(p).convert(m).resize((S,S),Image.LANCZOS); A[0].paste(op(t['c'],'RGB'),pos); A[1].paste(op(t['n'],'RGB') if t.get('n') and os.path.exists(t['n']) else Image.new('RGB',(S,S),(128,128,255)),pos)
            if t.get('orm'): A[2].paste(op(t['orm'],'RGB'),pos)
            else: r=op(t['r'],'L') if os.path.exists(t['r']) else Image.new('L',(S,S),110); m=op(t['m'],'L') if os.path.exists(t['m']) else Image.new('L',(S,S),0); A[2].paste(Image.merge('RGB',(Image.new('L',(S,S),255),r,m)),pos)
        for a,s in zip(A,('c','n','m')): a.save(f'{OUT}/{k}_{s}.webp',quality=88,method=4)
        out['tex']=1
    if c.get('box'): pass
    for r,L in parts.items():
        if not L: continue
        P=np.concatenate([x[0] for x in L]);N=np.concatenate([x[1] for x in L]);U=np.concatenate([x[2] for x in L]); mt=sum([x[3] for x in L],[]); on=sum([[x[4]]*len(x[3]) for x in L],[]); 
        if texd: 
            n=len(texd); gd=math.ceil(math.sqrt(n)); ids=np.array([ (max([i for i,z in enumerate(c['mats']) if z in q] or [0]) if c.get('mats') else 0) for q in mt]).repeat(3); u=U%1 if gd>1 else U; U=np.stack([(u[:,0]+ids%gd)/gd,1-((1-u[:,1])+ids//gd)/gd],1); D=None
        else:
            La=[(c.get('olay',{}).get(o) or c['lay'].get(q) or (ME,(.3,.31,.33))) for o,q in zip(on,mt)]; D=np.array([[min(255,x*200) for x in l[1]]+[l[0]] for l in La]).repeat(3,0).astype(np.uint8); fn=np.abs(N.reshape(-1,3,3).sum(1)).repeat(3,0); m_=fn.argmax(1); U=np.where((m_==1)[:,None],P[:,[0,2]],np.where((m_==0)[:,None],P[:,[2,1]],P[:,[0,1]]))
        key=np.c_[np.round(P,5),np.round(N,2),np.round(U,4)]+0.0; key=np.c_[key,D] if D is not None else key; _,ix,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); nv=len(ix); part=dict(o=len(blob),nv=nv,ni=len(inv)); blob+=P[ix].astype('<f4').tobytes()+N[ix].astype('<f4').tobytes()+U[ix].astype('<f4').tobytes()+(D[ix].tobytes() if D is not None else b'')+inv.astype('<u4').tobytes(); out['parts'][r]=part
    al=np.concatenate([x[0] for L in parts.values() for x in L]); out['mz']=[0,round(float(np.median(al[al[:,2]<al[:,2].min()+.01][:,1])),4),round(float(al[:,2].min()),4)]; out['bb']=[al.min(0).round(3).tolist(),al.max(0).round(3).tolist()]
    if c.get('lh'): l=c['lh']; out['lh']=[0,round(l[1]*c['s']+off[1],4),round(-sg*l[0]*c['s']+off[2],4)]
    open(f'{OUT}/{k}.bin','wb').write(blob); json.dump(out,open(f'{OUT}/{k}.json','w')); print('XONG',k,{r:p['ni']//3 for r,p in out['parts'].items()},out['mz'],out['bb'],out.get('lh'))
