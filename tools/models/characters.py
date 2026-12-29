import sys,os; sys.path.insert(0,sys.argv[1]); from human import *
OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True); rngs=np.random.default_rng(5)
A=2048 # atlas
def noise(n,octs,seed):
    r=np.random.default_rng(seed); o=np.zeros((n,n))
    for k in octs: g=r.random((k,k)); im=Image.fromarray((g*255).astype(np.uint8)).resize((n,n),Image.BICUBIC); o+=np.asarray(im)/255./len(octs)
    return o
def height2n(h,k):
    dx=np.roll(h,1,1)-np.roll(h,-1,1); dy=np.roll(h,-1,0)-np.roll(h,1,0); z=1/np.sqrt((dx*k)**2+(dy*k)**2+1); return np.stack([dx*k*z*.5+.5,dy*k*z*.5+.5,z*.5+.5],2)
def cordura(n,col,seed): # vải dệt dày, bụi và sờn
    y,x=np.mgrid[0:n,0:n]; w=.5+.25*np.sin(x*np.pi/2)*np.sign(np.sin(y*np.pi/4))+.25*np.sin(y*np.pi/2); g=noise(n,[4,8,16,64],seed); c=np.array(col)[None,None]*(.72+.2*w[...,None]+.55*(g[...,None]-.35)); return c,w*.35+g*.8
def tile_vest(col,seed): # mặt giáp: đai MOLLE, đường chỉ, miếng dán
    n=512; c,h=cordura(n,col,seed); img=c.copy(); H=h.copy()
    for k in range(9):
        y=70+k*46; band=slice(y,y+24); img[band]*=1.16; H[band]+=1.1; H[y:y+2]-=.8; H[y+22:y+24]-=.8
        for x in range(10,n,38): img[band,x:x+3]*=.6; H[band,x:x+3]-=.9
    img[18:58,150:362]*=.62; H[18:58,150:362]+=.5; return img,H
def tile_pouch(col,seed):
    n=256; c,h=cordura(n,col,seed); H=h.copy(); c[:92]*=1.1; H[:92]+=1.6; c[90:96]*=.45
    for y in(8,84): c[y:y+2,8:-8]*=1.5
    c[40:150,108:148]*=.78; H[40:150,108:148]+=1.2; c[140:150,104:152]*=.5
    for x in(8,n-10): c[96:-8,x:x+2]*=1.45
    return c,H
def tile_shell(col,seed):
    n=512; g=noise(n,[3,7,18,50,128],seed); c=np.array(col)[None,None]*(.75+.55*g[...,None]); H=g*1.0; r=np.random.default_rng(seed)
    for _ in range(90): x,y=r.integers(0,n-40,2); L=r.integers(8,40); a=r.integers(-6,6); 
    im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)); d=ImageDraw.Draw(im)
    for _ in range(70): x,y=r.integers(0,n,2); a=r.random()*6.28; L=r.integers(5,34); d.line([x,y,x+L*np.cos(a),y+L*np.sin(a)],fill=tuple(int(v*255*r.choice([1.5,.6])) for v in col),width=1)
    for q in((60,60,150,130),(330,70,440,150),(200,300,310,360)): d.rectangle(q,fill=tuple(int(v*255*.62) for v in col),outline=tuple(int(v*255*1.2) for v in col))
    return np.asarray(im)/255.,H
def tile_knit(col,seed):
    n=512; y,x=np.mgrid[0:n,0:n]; w=np.abs(np.sin(x*np.pi/6))*(.7+.3*np.sin(y*np.pi/4+np.floor(x/6)*1.5)); g=noise(n,[5,12,40],seed); return np.array(col)[None,None]*(.5+.5*w[...,None]+.3*(g[...,None]-.5)),w*1.5
class Atlas:
    def __init__(s): s.c=np.zeros((A,A,3)); s.n=np.zeros((A,A,3)); s.n[:]=(.5,.5,1); s.a=np.ones((A,A)); s.r={}
    def img(s,k,x,y,n,file=None,nfile=None,fn=None,arr=None,H=None,nk=2.0,alpha=None):
        s.r[k]=(x,y,n)
        if file: im=Image.open(D+'textures/'+file); 
        if file and alpha: im=im.convert('RGBA').resize((n,n),Image.LANCZOS); v=np.asarray(im)/255.; s.a[y:y+n,x:x+n]=v[...,3]; v=v[...,:3]
        elif file: v=np.asarray(im.convert('RGB').resize((n,n),Image.LANCZOS))/255.
        else: v=arr
        if fn: v=fn(v)
        if v.shape[0]!=n: v=np.asarray(Image.fromarray((np.clip(v,0,1)*255).astype(np.uint8)).resize((n,n),Image.LANCZOS))/255.
        s.c[y:y+n,x:x+n]=np.clip(v,0,1)
        if nfile: s.n[y:y+n,x:x+n]=np.asarray(Image.open(D+'textures/'+nfile).convert('RGB').resize((n,n),Image.LANCZOS))/255.
        if H is not None: q=height2n(H,nk); s.n[y:y+n,x:x+n]=q if q.shape[0]==n else np.asarray(Image.fromarray((q*255).astype(np.uint8)).resize((n,n),Image.LANCZOS))/255.
    def uv(s,k,u): x,y,n=s.r[k]; return np.stack([(x+np.clip(u[:,0],.002,.998)*n)/A,1-(y+(1-np.clip(u[:,1],.002,.998))*n)/A],1)
class Mesh:
    def __init__(s): s.P=[];s.N=[];s.U=[];s.W=[];s.T=[];s.n=0
    def add(s,v,W,t,uv,tu=None,nrm=None):
        nrm=normals(v,t) if nrm is None else nrm
        if tu is None: s.P.append(v);s.N.append(nrm);s.U.append(uv);s.W.append(W);s.T.append(t+s.n);s.n+=len(v);return
        key=t.reshape(-1)*200003+tu.reshape(-1); q,ix,inv=np.unique(key,return_index=True,return_inverse=True); a=t.reshape(-1)[ix]; b=tu.reshape(-1)[ix]
        s.P.append(v[a]);s.N.append(nrm[a]);s.U.append(uv[b]);s.W.append(W[a]);s.T.append(inv.reshape(-1,3)+s.n);s.n+=len(a)
def one(b,n): W=np.zeros((n,16)); W[:,BI[b]]=1; return W
def shell(m,sel,d,sm=0,rim=.12,inner=True): # vỏ ôm theo bề mặt, có viền dày
    t=m['t'][sel]; ids=np.unique(t); mp=-np.ones(len(m['v']),int); mp[ids]=range(len(ids)); t=mp[t]; v=m['v'][ids].copy(); W=m['W'][ids]; n=normals(m['v'],m['t'])[ids]; v=v+n*d
    E=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]); 
    for _ in range(sm):
        a=np.zeros_like(v); c=np.zeros(len(v)); np.add.at(a,E[:,0],v[E[:,1]]); np.add.at(c,E[:,0],1); np.add.at(a,E[:,1],v[E[:,0]]); np.add.at(c,E[:,1],1); v=v*.45+a/c[:,None]*.55
    if not inner: return v,W,t,ids
    e={tuple(x) for x in E.tolist()}; bd=[x for x in e if (x[1],x[0]) not in e]; bv=sorted({i for x in bd for i in x}); bm={i:len(v)+k for k,i in enumerate(bv)}; vi=np.concatenate([v,v[bv]-n[bv]*(d+rim)]); W=np.concatenate([W,W[bv]]); t2=[(a,bm[a],b) for a,b in bd]+[(b,bm[a],bm[b]) for a,b in bd]; return vi,W,np.concatenate([t,np.array(t2)]),np.concatenate([ids,ids[bv]])
def clipm(m,f): # cắt lưới theo mặt f=0, giữ phần f>0 (mép gọn)
    v=list(m['v']); W=list(m['W']); F=list(f); T=[]; C={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in C: t=F[a]/(F[a]-F[b]); C[k]=len(v); v.append(v[a]+(v[b]-v[a])*t); W.append(W[a]+(W[b]-W[a])*t); F.append(0.)
        return C[k]
    for a,b,c in m['t']:
        p=[F[a]>0,F[b]>0,F[c]>0]; n=sum(p)
        if n==3: T.append((a,b,c))
        elif n:
            q=[a,b,c]
            while not ((F[q[0]]>0)==(n==1) and (F[q[1]]>0)==(n==2) and (F[q[2]]>0)==(n==2)): q=q[1:]+q[:1]
            x,y,z=q; e,g=mid(x,y),mid(x,z)
            if n==1: T.append((x,e,g))
            else: T+=[(e,y,z),(e,z,g)]
    return dict(v=np.array(v),W=np.array(W),t=np.array(T,np.int64))
def rbox(w,h,d,r,k=3): # hộp bo góc
    V=[];T=[];U=[]
    g=np.unique(np.concatenate([np.linspace(-1,-1+1e-9,1),np.linspace(-1,-.5,k+1),np.linspace(.5,1,k+1)]))
    for ax in range(3):
        for sg in(-1,1):
            o=len(V)
            for a in g:
                for b in g:
                    c=np.zeros(3); c[ax]=sg; c[(ax+1)%3]=a; c[(ax+2)%3]=b
                    H=np.array([w,h,d])/2; core=np.sign(c)*(H-r); q=np.where(np.abs(c)<=.5,0,np.sign(c)*(np.abs(c)-.5)*2); q=np.tan(q*np.pi/4); nn=q/max(np.linalg.norm(q),1e-9); V.append(np.where(np.abs(c)<=.5,c*2*(H-r),core)+nn*r); 
                    p=V[-1]; U.append((p[0]/w+.5,p[1]/h+.5) if ax!=0 else (np.clip(p[2]/w+.5,0,1),p[1]/h+.5))
            m=len(g)
            for i in range(m-1):
                for j in range(m-1): a=o+i*m+j; q=[(a,a+m,a+m+1),(a,a+m+1,a+1)]; T+=q if sg>0 else [(x,z,y) for x,y,z in q]
    return np.array(V),np.array(T),np.array(U)
def frame(n,up=np.array([0,1.,0])): z=n/np.linalg.norm(n); x=np.cross(up,z); x/=np.linalg.norm(x); y=np.cross(z,x); return np.stack([x,y,z],1)
def build(name,sp,skin,outfit,shoes,colf,gear):
    global W16
    p=morph(sp); q=curl(p,cup=bool(gear.get('gloves'))); at=Atlas(); M=Mesh(); O=proxy(f'proxies/outfit_{outfit}.pack',q); S=proxy(f'proxies/shoes_{shoes}.pack',q); keep=np.zeros(NV,bool); keep[:13380]=True; 
    for m in(O,S): keep[m['dele']]=False
    B=basemesh(q,keep); at.img('skin',0,0,1024,skin,fn=(lambda v:v*np.array([.78,.735,.71])) if gear.get('gloves') else None); at.img('out',1024,0,1024,f'outfit_{outfit}.jpg',f'outfit_{outfit}_normal.jpg',colf); at.img('shoe',0,1024,512,f'outfit_{shoes}.jpg',fn=gear.get('shoef')); 
    G=gear; col=G.get('col',(.16,.18,.21)); c,h=tile_vest(col,3); at.img('vest',512,1024,512,arr=c,H=h,nk=1.3); c,h=tile_pouch(tuple(x*1.08 for x in col),4); at.img('pouch',1024,1024,256,arr=c,H=h,nk=1.5); c,h=tile_shell(G.get('hcol',col),6); at.img('hel',1280,1024,512,arr=c,H=h,nk=1.2); c,h=tile_knit(G.get('knit',(.12,.12,.13)),8); at.img('knit',0,1536,512,arr=c,H=h,nk=2); c,h=cordura(256,G.get('glove',(.17,.17,.17)),9); at.img('glove',1024,1280,256,arr=c,H=h,nk=1.2); c,h=cordura(128,(.05,.05,.055),2); at.img('blk',1792,1024,128,arr=c,H=h,nk=.6); at.img('eye',1792,1152,128,'eyes_brown.png')
    if G.get('cuff'): c,h=cordura(256,G['cuff'],11); at.img('cuff',1024,1536,256,arr=c,H=h,nk=1.2)
    n0=normals(B['v'],np.concatenate([B['t']])); head=B['W'][:,BI['head']]; ha=B['W'][:,BI['haL']]+B['W'][:,BI['haR']]; eyeL=J(p,'eye.L'); eyeR=J(p,'eye.R'); ey=(eyeL+eyeR)/2; hd=p[:13380][W16[:13380,BI['head']]>.95]; cy=np.array([0,ey[1]+.12,(hd[:,2].min()+hd[:,2].max())/2-.1]); R=np.array([(hd[:,0].max()-hd[:,0].min())/2,hd[:,1].max()-cy[1],(hd[:,2].max()-hd[:,2].min())/2]); bt=B['v'][B['t']].mean(1); hw=head[B['t']].mean(1); hh=ha[B['t']].mean(1)
    # da mặt; bàn tay đeo găng
    glv=(hh>.5) if G.get('gloves') else np.zeros(len(hh),bool); M.add(B['v'],B['W'],B['t'][~glv],at.uv('skin',B['uv']),B['tu'][~glv],n0)
    if glv.any(): v=B['v']+n0*.035; M.add(v,B['W'],B['t'][glv],at.uv('glove',(B['uv']*3)%1*.9+.05 if 0 else np.stack([(v[:,1]*.35+v[:,2]*.2)%1,(v[:,0]*.3)%1],1)*.9+.05),B['t'][glv],n0)
    M.add(O['v'],O['W'],O['t'],at.uv('out',O['uv']),O['tu']); M.add(S['v'],S['W'],S['t'],at.uv('shoe',S['uv']),S['tu']); E=proxy('proxies/eyes_low-poly.pack',q); M.add(E['v'],E['W'],E['t'],at.uv('eye',E['uv']),E['tu'])
    if G.get('mask'):
        X=B['v']; e=(X-ey-np.array([0,-.12,0]))/np.array([.86,.2,1]); d=np.sqrt(e[:,0]**2+e[:,1]**2); f=np.where(X[:,2]>ey[2]-1.0,(np.power(np.abs(e[:,0])**3+np.abs(e[:,1])**3,1/3)-1)*.27,1.)
        f=np.minimum(f,X[:,1]-(p[BM['joints']['neck01____head']].mean(0)[1]-.05)); f=np.minimum(f,(B['W'][:,BI['head']]+B['W'][:,BI['chest']]-.98)*10)
        if G['mask']=='low': f=np.minimum(f,ey[1]-.34+.16*np.abs(X[:,0])-X[:,1])
        f=np.where(X[:,1]>99,-1,f); usedv=np.zeros(NV,bool); usedv[np.unique(B['t'])]=1; mm=clipm(B,f); v,W,t,ids=shell(mm,np.ones(len(mm['t']),bool),.06,2,.03); M.add(v,W,t,at.uv('knit',np.stack([np.arctan2(v[:,0],v[:,2])/6.283+.5,(v[:,1]-hd[:,1].min()+1)/4.2],1)))
    if G.get('hair'): Hh=proxy(f'proxies/hair_{G["hair"]}.pack',q); at.img('hair',512,1536,512,f'hair_{G["hair"]}.png',alpha=1); M.add(Hh['v'],Hh['W'],Hh['t'],at.uv('hair',Hh['uv']),Hh['tu']); X=proxy('proxies/eyebrows_eyebrow003.pack',q); at.img('brow',1024,1536,256,'eyebrows_eyebrow003.png',alpha=1); M.add(X['v'],X['W'],X['t'],at.uv('brow',X['uv']),X['tu'])
    def dome(rad,lowf,tile,thick,nu=56,nv=22): # vỏ mũ
        V=[];U=[];T=[]
        for layer,rr in((0,0),(1,-thick)):
            for j in range(nv+1):
                for i in range(nu): a=i/nu*2*np.pi; lo=lowf(a); f=j/nv*lo; d=np.array([np.sin(f)*np.sin(a),np.cos(f),np.sin(f)*np.cos(a)]); V.append(cy+d*(R*rad+.12+rr)+np.array([0,.02,0])); U.append((.5+np.sin(a)*f/np.pi*.8,.5+np.cos(a)*f/np.pi*.8))
        N=(nv+1)*nu
        for L in(0,1):
            for j in range(nv):
                for i in range(nu): a=L*N+j*nu+i; b=L*N+j*nu+(i+1)%nu; c=a+nu; d=b+nu; q2=[(a,c,d),(a,d,b)]; T+=q2 if L==0 else [(x,z,y) for x,y,z in q2]
        for i in range(nu): a=nv*nu+i; b=nv*nu+(i+1)%nu; T+=[(a,a+N,b+N),(a,b+N,b)]
        v=np.array(V); M.add(v,one('head',len(v)),np.array(T),at.uv(tile,np.array(U)))
    def boxat(c,n,w,h,d,r,tile,bone=None,W=None,tilt=0):
        v,t,u=rbox(w,h,d,r); F=frame(np.array(n,float)); 
        if tilt: F=F@rot(np.array([0,0,1.]),tilt)
        v=v@F.T+np.array(c); M.add(v,one(bone,len(v)) if bone else np.repeat(W[None],len(v),0),t,at.uv(tile,u))
    if G.get('helmet'):
        def lf(a): f=(np.cos(a)+1)/2; sd=np.exp(-((abs((a+np.pi)%(2*np.pi)-np.pi)-1.6)/.42)**2); return 1.3+.62*(1-f)**.9+.22*sd
        dome(1.1,lf,'hel',.09); fr=cy+np.array([0,R[1]*.72,R[2]*.93]); boxat(fr,(0,.75,1),.42,.34,.12,.04,'blk','head')
        for s in(-1,1): boxat(cy+np.array([s*(R[0]*1.1+.1),.12,-.02]),(s,.15,0),1.1,.18,.08,.035,'blk','head')
    if G.get('cap'): dome(1.045,lambda a:1.32+.36*(1-(np.cos(a)+1)/2),'knit',.05)
    if G.get('vest'):
        X=O['v']; wch=O['W'][:,BI['chest']]+O['W'][:,BI['spine']]+O['W'][:,BI['hips']]; sh=J(p,'upperarm01.L'); y0=J(p,'spine04')[1]+.35; y1=J(p,'clavicle.L')[1]+.12; arm=sh[1]-1.3; q2=np.clip((X[:,1]-arm)/1.2,0,1); lim=np.where(X[:,1]>arm,sh[0]*(1.12-.4*q2**.7),3); f=np.minimum(X[:,1]-y0,lim-np.abs(X[:,0])); nk=np.where(X[:,1]>y1-1.0,np.hypot(X[:,0]/.62,(X[:,1]-y1-.35)/1.0)-1,1.); f=np.minimum(f,nk*.6); f=np.minimum(f,np.where(X[:,1]<arm,wch-.35,1)); mm=clipm(O,f)
        v,W,t,ids=shell(mm,np.ones(len(mm['t']),bool),.17,10,.17); xr=np.abs(v[:,0]).max(); M.add(v,W,t,at.uv('vest',np.stack([v[:,0]/xr*.48+.5,(v[:,1]-y0)/(y1-y0+1.2)],1)))
        ch=one('chest',1)[0]*.5+one('spine',1)[0]*.5; zf=lambda x,y,s:(lambda c:c[np.argmin(np.hypot(c[:,0]-x,c[:,1]-y))][2]*1.0)(v[(v[:,2]*s)>v[:,2].mean()*s])
        ym=(y0+y1)/2+.1
        for s in(1,-1): boxat((0,ym+.35,zf(0,ym+.35,s)+s*.1),(0,.06,s),2.05,2.5,.3,.13,'vest',W=ch)
        for k in range(3): x=(k-1)*.66; boxat((x,y0+.62,zf(x,y0+.62,1)+.34),(x*.22,0,1),.6,1.15,.36,.09,'pouch',W=ch)
        boxat((1.18,y0+.8,zf(1.1,y0+.8,1)+.05),(.9,0,.6),.55,.95,.36,.1,'pouch',W=ch); boxat((-1.18,y0+.8,zf(-1.1,y0+.8,1)+.05),(-.9,0,.6),.55,.95,.36,.1,'pouch',W=ch); boxat((.72,ym+1.15,zf(.72,ym+1.15,1)+.26),(.1,.1,1),.36,.75,.24,.07,'blk',W=ch); boxat((0,ym-.1,zf(0,ym-.1,-1)-.42),(0,0,-1),1.5,1.7,.5,.16,'pouch' if G.get('pack') else 'vest',W=ch)
        # đai hông và bao đùi
        by=J(p,'spine05')[1]+.05
        for a in np.linspace(0,2*np.pi,9)[:-1]:
            if G.get('belt') and abs(np.cos(a))<.8: pass
        th=J(p,'upperleg01.R'); boxat((th[0]-.98,th[1]-1.35,th[2]+.12),(-1,.05,.1),.62,1.35,.3,.1,'pouch','thR')
    if G.get('knee'):
        for s in 'LR': k=J(p,'lowerleg01.'+s); k=k+np.array([0,.05,.62]); boxat(k,(0,.06,1),.98,1.2,.26,.13,'blk','sh'+s)
    if glv.any(): # tay góc nhìn thứ nhất: bàn tay duỗi, trọng số từng đốt ngón, để game tự uốn theo từng khẩu súng
        # cẳng tay để trần: da từ dưới găng lên tới bắp tay, cổ găng có đai màu của phe
        full=np.zeros(NV,bool); full[:13380]=True; Bp=basemesh(p,full); np0=normals(Bp['v'],Bp['t']); fn=[f'finger{f}-{k}.{s}' for s in 'LR' for f in range(1,6) for k in(1,2,3)]; bi={x['name']:i for i,x in enumerate(BONES)}
        X=np.c_[Bp['W'],FW[:len(Bp['v'])][:,[bi[n] for n in fn]]]; Bp['W']=X; M2=Mesh(); V0=Bp['v']; tt=np.full(len(V0),99.)
        for s in 'LR': wr=J(p,'wrist.'+s); d=J(p,'lowerarm01.'+s)-wr; d/=np.linalg.norm(d); m=X[:,BI['fa'+s]]+X[:,BI['ha'+s]]+X[:,BI['ua'+s]]>.5; tt[m]=((V0-wr)@d)[m]
        guv=lambda v:at.uv('glove',np.stack([(v[:,1]*.35+v[:,2]*.2)%1,(v[:,0]*.3)%1],1)*.9+.05)
        cut=lambda f:clipm(Bp,f); g1=cut(.42-tt); M2.add(g1['v']+normals(g1['v'],g1['t'])*.035,g1['W'],g1['t'],guv(g1['v']),g1['t'],normals(g1['v'],g1['t']))
        aw=X[:,[BI[b+s] for b in('ua','fa','ha') for s in 'LR']].sum(1); ok=((tt[Bp['t']]>.16)&(tt[Bp['t']]<4.5)&(aw[Bp['t']]>.97)).all(1); M2.add(V0,X,Bp['t'][ok],at.uv('skin',Bp['uv']),Bp['tu'][ok],np0)
        cf=cut(np.minimum(tt-.12,.56-tt)); v,W,t,ids=shell(cf,np.ones(len(cf['t']),bool),.085,2,.04); M2.add(v,W,t,at.uv('cuff',np.stack([(v[:,1]*.4+v[:,2]*.3)%1*.3+.05,(v[:,0]*.2)%1*.2+.7],1)))
        fy0=S['v'][:,1].min(); k0=G.get('H',1.8)/(hd[:,1].max()-fy0); cv=lambda x:np.stack([-x[...,0]*k0,(x[...,1]-fy0)*k0,-x[...,2]*k0],-1); fl=np.array([-1,1,-1]); P2=cv(np.concatenate(M2.P)); N2=np.concatenate(M2.N)*fl; U2=np.concatenate(M2.U); X2=np.concatenate(M2.W); T2=np.concatenate(M2.T); import base64; H={}
        for si,s in enumerate('LR'):
            fa=X2[:,BI['fa'+s]]+X2[:,BI['ua'+s]]; w=fa+X2[:,BI['ha'+s]]; T=T2[(w[T2]>.35).all(1)]; ix,inv=np.unique(T,return_inverse=True); e=lambda x:base64.b64encode(x.tobytes()).decode(); wr=J(p,'wrist.'+s); aa=J(p,'finger2-1.'+s)-wr; bb=J(p,'finger5-1.'+s)-wr; pn=np.cross(aa,bb)*(1 if s=='L' else -1); pn/=np.linalg.norm(pn); jh=[];ax=[];tl=[]
            for f in range(1,6):
                for kk in(1,2,3): n=f'finger{f}-{kk}.{s}'; h=J(p,n); t=J(p,n,'tail'); d=(t-h)/np.linalg.norm(t-h); c=np.cross(pn,d); c/=np.linalg.norm(c); jh.append(cv(h).round(5).tolist()); tl.append(cv(t).round(5).tolist()); ax.append((c*fl).round(5).tolist())
            H[s]=dict(nv=len(ix),ni=int(T.size),P=e(P2[ix].astype('<f4')),N=e(np.round(N2[ix]*127).astype(np.int8)),U=e(U2[ix].astype('<f4')),A=e(np.round(np.clip(fa[ix],0,1)*255).astype(np.uint8)),F=e(np.round(np.clip(X2[ix][:,16+si*15:31+si*15],0,1)*255).astype(np.uint8)),I=e(inv.reshape(-1).astype('<u2')),J=jh,T=tl,X=ax,pn=(pn*fl).round(5).tolist()); print('tay',name,s,len(ix),T.size//3)
        json.dump(H,open(f'{OUT}/../hand_{name}.json','w'),separators=(',',':'))
    P=np.concatenate(M.P);N=np.concatenate(M.N);U=np.concatenate(M.U);W=np.concatenate(M.W);T=np.concatenate(M.T); fy=S['v'][:,1].min(); H=G.get('H',1.8); k=H/(hd[:,1].max()-fy); cvt=lambda x:np.stack([-x[...,0]*k,(x[...,1]-fy)*k,-x[...,2]*k],-1)
    P=cvt(P); N=N*np.array([-1,1,-1]); i4=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,i4,1); w4/=w4.sum(1,keepdims=True); w8=np.round(w4*255).astype(int); w8[:,0]+=255-w8.sum(1)
    jt={}; 
    for a,b,e in [('root','spine05','head'),('spine','spine03','head'),('chest','spine01','head'),('head','head','head'),('headTop','head','tail')]: jt[a]=cvt(J(p,b,e)).round(4).tolist()
    for s in 'LR':
        for a,b,e in [('ua','upperarm01','head'),('fa','lowerarm01','head'),('ha','wrist','head'),('ix','finger2-1','head'),('pk','finger5-1','head'),('md','finger3-1','head'),('th','upperleg01','head'),('sh','lowerleg01','head'),('ft','foot','head'),('toe','toe2-1','head')]: jt[a+s]=cvt(J(p,b+'.'+s,e)).round(4).tolist()
    nv=len(P); buf=P.astype('<f4').tobytes()+U.astype('<f4').tobytes()+np.c_[np.round(N*127),np.zeros(nv)].astype(np.int8).tobytes()+i4.astype(np.uint8).tobytes()+w8.astype(np.uint8).tobytes()+T.astype('<u4').tobytes(); open(f'{OUT}/{name}.bin','wb').write(buf); json.dump(dict(nv=nv,ni=int(T.size),joints=jt),open(f'{OUT}/{name}.json','w'))
    rgb=(np.clip(at.c,0,1)*255).astype(np.uint8)
    if (at.a<1).any(): Image.fromarray(np.dstack([rgb,(at.a*255).astype(np.uint8)])).save(f'{OUT}/{name}.webp',quality=86,method=4)
    else: Image.fromarray(rgb).save(f'{OUT}/{name}.webp',quality=86,method=4)
    Image.fromarray((np.clip(at.n,0,1)*255).astype(np.uint8)).save(f'{OUT}/{name}_n.webp',quality=88,method=4); print(name,nv,T.size//3)
def tint(c,g=.55,dark=1): 
    c=np.array(c)
    def f(v): l=v.mean(2,keepdims=True); return (v*(1-g)+l*g*1.0)*c*dark
    return f
MU='macrodetails/universal-male-young-'; CA='macrodetails/caucasian-male-young'; AS='macrodetails/asian-male-young'
build('guardia',{CA:1,MU+'maxmuscle-averageweight':.45},'skin_young_caucasian_male.jpg','male_casualsuit01','shoes01',tint((.72,.8,.9),.75,1.0),dict(shoef=tint((.42,.38,.34),.9,1),col=(.2,.22,.25),hcol=(.24,.27,.3),knit=(.13,.14,.16),glove=(.2,.21,.22),cuff=(.055,.12,.19),mask='low',helmet=1,vest=1,knee=1,gloves=1,pack=0))
build('lupi',{CA:.4,AS:.6,MU+'averagemuscle-averageweight':1},'skin_young_asian_male.jpg' if os.path.exists(D+'textures/skin_young_asian_male.jpg') else 'skin_young_caucasian_male2.jpg','male_casualsuit05','shoes04',None,dict(col=(.3,.25,.17),knit=(.16,.13,.12),glove=(.26,.2,.14),cuff=(.33,.13,.05),mask='full',cap=0,vest=1,gloves=1,pack=1))
if os.environ.get('HANDS_ONLY'): sys.exit()
build('civil_m',{AS:1,MU+'averagemuscle-averageweight':1},'skin_middleage_asian_male.jpg','male_casualsuit03','shoes06',None,dict(hair='short02',H=1.72))
FU='macrodetails/universal-female-young-'
build('civil_f',{'macrodetails/asian-female-young':1,FU+'averagemuscle-averageweight':1},'skin_young_asian_female.jpg','female_casualsuit02','shoes02',None,dict(hair='ponytail01',H=1.62))
