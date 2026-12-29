# Bộ tiếng thứ tư: đủ trầm và đủ đuôi. Bốn lớp: (1) cú nổ thu thật, (2) thân tiếng từ các bản CC0 trên Freesound (fs/<số>.mp3),
# (3) cú thúc trầm tụt cao độ kèm họa âm để loa nhỏ vẫn nghe ra, (4) đuôi vang ngoài trời thu từ xa. Game tự hạ đuôi phát trước khi bắn liên thanh.
import numpy as np,json,os,sys,own
from own import SR,band,seg,click,GR,W
from own2 import enc,phone
from concurrent.futures import ThreadPoolExecutor
rg=np.random.default_rng(3); F=own.F
def src(f,N,rate=1.,t=0,th=.2):
    x=own.st(f if '/' in f else f'fs/{f}.mp3'); x=x[int(t*SR):]; a=np.abs(x).max(1); o=max(0,int(np.argmax(a>th*a[:SR*2].max()))-20); x=x[o:]; g=np.arange(0,len(x)-1,rate)[:N]; k=np.arange(len(x)); y=np.stack([np.interp(g,k,x[:,c]) for c in(0,1)],1); y=np.pad(y,((0,N-len(y)),(0,0))); return y/np.abs(y).max()
def fade(y,q=.08): n=int(q*SR); y=y.copy(); y[-n:]*=(np.cos(np.linspace(0,np.pi/2,n))**2)[:,None]; return y
nrm=lambda y:y/(np.abs(y).max()+1e-9)
def sub(N,f0,f1,dur,k=30): # cú thúc: sin tụt từ f0 xuống f1, bão hòa để sinh họa âm 150–500 Hz
    T=np.arange(N)/SR; ph=np.cumsum(f1+(f0-f1)*np.exp(-T*k))/SR*2*np.pi; e=np.minimum(1,T/.0015)*np.where(T<dur*.35,1,np.exp(-(T-dur*.35)/(dur*.4))); s=np.sin(ph)*e; h=np.tanh(np.sin(ph)*e*5); h=band(h[:,None],lo=620,hi=130)[:,0]; return nrm(s+h*.55)
def two(o,lo,hi,rel=.09): # hai dải ép riêng để trầm không nuốt tiếng chát, rồi ghép: lo = phần năng lượng dưới 180 Hz, hi = phần trên 2 kHz (trong 0,25 s đầu)
    n=int(.25*SR); A=band(o,lo=180,o=8); B=o-A; H=band(B,hi=2000,o=6); M=B-H; e=lambda y:(y[:n]**2).sum(); A=own.limit(np.tanh(nrm(A)*2.2),1.6,rel); M=own.limit(np.tanh(nrm(M)*3),1.8,rel*.7); H=own.limit(np.tanh(nrm(H)*2.6),1.7,rel*.5)
    y=A*np.sqrt(lo/e(A))+M*np.sqrt((1-lo-hi)/e(M))+H*np.sqrt(hi/e(H)); y=nrm(y); y=np.tanh(y*2.1); return nrm(y)
# d: dài (s); body: [(nguồn, tốc độ, mức)]; sub: f0,f1,dài,mức; far: đuôi xa, mức; đuôi tắt tdec
P={
'pistol':dict(lo=0.36,hi=0.17,d=.75,body=[('390970',1.12,.8),('632821',1.25,.5)],sub=(190,78,.10,.8),far=('Walther PPQ','X_31P.wav',1.08,.4),tdec=6.5,mech=.18),
'heavy':dict(lo=0.46,hi=0.14,d=1.0,body=[('390970',.9,.8),('388054',1.05,.6)],sub=(165,60,.16,1.05),far=('Model 1894','L_17P.wav',.59,.45),tdec=5,mech=.14),
'smg':dict(lo=0.32,hi=0.19,d=.6,body=[('396327',1.22,.7),('390970',1.25,.6)],sub=(185,80,.08,.75),far=('PPSh','P_32P.wav',.8,.35),tdec=8,mech=.2),
'rifle':dict(lo=0.44,hi=0.16,d=.95,body=[('421710',1.08,.9),('396327',1.05,.6)],sub=(175,64,.12,.95),far=('AR-15','D_24P.wav',.55,.45),tdec=5.5,mech=.14),
'rifle2':dict(lo=0.5,hi=0.14,d=1.05,body=[('421710',.92,.85),('388054',.92,.7)],sub=(160,54,.15,1.1),far=('AK-47','C_31P.wav',.34,.5),tdec=5,mech=.16),
'mg':dict(lo=0.5,hi=0.14,d=.95,body=[('421710',.88,.8),('396327',.88,.8)],sub=(155,55,.12,1.1),far=('SKS','U_19P.wav',2.61,.42),tdec=6,mech=.2),
'shot':dict(lo=0.54,hi=0.12,d=1.5,body=[('473846',.92,.9),('564480',1,.9)],sub=(140,44,.24,1.25),far=('Mossberg','N_26P.wav',.79,.55),tdec=3.2,mech=0),
'bolt':dict(lo=0.5,hi=0.14,d=1.5,body=[('514228',1.12,.9),('388054',.85,.6)],sub=(155,50,.2,1.1),far=('Savage 10 .300 Blackout','T_17P.wav',.86,.55),tdec=3.2,mech=0),
'sniper':dict(lo=0.56,hi=0.12,d=2.2,body=[('514228',.88,1),('837447',1.1,.55)],sub=(135,38,.34,1.35),far=('Mosin Nagant','M_26P.wav',1.14,.65),tdec=2.1,mech=0)}
def make(n,big=1.):
    c=P[n]; N=int(c['d']*SR); T=np.arange(N)/SR; out=[]
    for i,sh in enumerate(W[n]['shots'][:4]):
        r=1+(i-1)*.025; s=seg(*sh,c['d']); s=np.pad(s,((0,max(0,N-len(s))),(0,0)))[:N]
        o=nrm(s*np.exp(-T*26)[:,None]+nrm(band(s,hi=2200))*np.exp(-T*60)[:,None]*.5)*.8
        for f,rt,g in c['body']: o+=src(f,N,rt*r)*g*(np.exp(-T*c['tdec']*.55))[:,None]
        f0,f1,dur,g=c['sub']; o+=(sub(N,f0*r,f1*r,dur)*g*1.15*big)[:,None]
        k,f,t,g=c['far']; fr=seg(k,f,t,c['d']); fr=np.pad(fr,((0,max(0,N-len(fr))),(0,0)))[:N]; fr=nrm(np.tanh(nrm(band(fr,lo=2600)+1.6*band(fr,lo=260))*5))                      # đuôi: ép dày rồi thả dần
        o+=fr*(np.clip((T-.012)/.04,0,1)*np.exp(-T*c['tdec']))[:,None]*g
        y=two(o,min(.72,c['lo']*(1 if big==1 else 1.25)),c['hi'])
        if c['mech']: m=click(GR+'gunreload1.wav',1.285,.12); m=nrm(band(m[:,None],hi=1200)[:,0]); a=int(W[n]['mt']*1.3*SR); L=min(len(m),N-a); y[a:a+L]+=(m[:L]*np.linspace(1,0,L)*c['mech'])[:,None]
        out.append(nrm(fade(y,c['d']*.3))*.98)
    return out
def boom(k): # nổ: tiếng xé, thân, khối trầm rất thấp, rền dài
    N=int(3.6*SR); T=np.arange(N)/SR; r=(1,.92,1.07)[k]; ex=[('dl/chunky-explosion/Chunky_Explosion.mp3',1),('dl/explosion-0/explosion.wav',.9),('dl/chunky-explosion/Chunky_Explosion.mp3',.85)][k]
    o=src('609587',N,r)*1.0+src(ex[0],N,ex[1])*.7+src('837447',N,.9*r)*.75*np.exp(-T*1.1)[:,None]+src('539968',N,1.15*r)*.8*np.clip(T/.03,0,1)[:,None]*np.exp(-T*.9)[:,None]
    o+=(sub(N,120,34,.7,14)*1.3)[:,None]; o+=nrm(band(rg.standard_normal((N,2)),lo=12000,hi=900))*np.exp(-T*55)[:,None]*.5; o+=nrm(band(rg.standard_normal((N,2)),lo=95,o=6))*(np.clip(T/.15,0,1)*np.exp(-T*1.5))[:,None]*.4
    return nrm(fade(two(o,.6,.07,.2),1.2))*.98
def fall(old,k): # đổ sập: thêm khối trầm dội đất
    x=own.st(old); N=len(x); T=np.arange(N)/SR; o=nrm(x)+src('539968',N,1.3+.1*k)*.8*np.exp(-T*1.2)[:,None]+(sub(N,95,36,.5,12)*.7)[:,None]; return nrm(fade(np.tanh(nrm(o)*2.4),.5))*.97
def rep(x):
    m=x.mean(1) if x.ndim>1 else x; m=m[int(np.argmax(np.abs(m)>.05)):]; X=np.abs(np.fft.rfft(m,1<<17))**2; f=np.fft.rfftfreq(1<<17,1/SR); q=lambda a,b:100*X[(f>=a)&(f<b)].sum()/X[f>20].sum(); R=lambda a,b:np.sqrt((m[int(a*SR):int(b*SR)]**2).mean()) if len(m)>a*SR+99 else 0
    return f'<120 {q(20,120):3.0f}% 120-300 {q(120,300):3.0f}% >2k {q(2000,2e4):3.0f}% | 50ms đầu {R(0,.05):.2f}  50-150ms {R(.05,.15):.3f}  150-400ms {R(.15,.4):.3f} | loa nhỏ {phone(x if x.ndim>1 else x[:,None]):.2f}'
if __name__=='__main__':
    PK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'); j=json.load(open(PK)); os.makedirs('own4',exist_ok=True); lead=lambda x:np.r_[np.zeros((int(.006*SR),x.shape[1])),x]
    def one(n):
        L=[]; old=(np.fromfile(f'own3/{n}_md.0.s16','<i2')/32768.).reshape(-1,2); L.append(f'{n:7} trước {rep(old)}'); r={}
        for tag,b in(('_md',1.),('_me',1.35)):
            V=make(n,b); r[n+tag]=[enc(lead(x),f'own4/{n}{tag}.{i}','128k') for i,x in enumerate(V)]
            if b==1: L.append(f'        sau   {rep(V[0])}'); r[n]=[enc(lead(x.mean(1,keepdims=True)*.95),f'own4/{n}.{i}','80k') for i,x in enumerate(V)]
        print('\n'.join(L),flush=True); return r
    todo=sys.argv[1:] or [*P,'boom','fall']
    for n in todo:
        if n in P: j.update(one(n))
        elif n=='boom': V=[boom(k) for k in range(3)]; print('nổ trước',rep((np.fromfile('out/boom.0.s16','<i2')/32768.)[:,None])); print('nổ sau  ',rep(V[0])); j['boom']=[enc(x.mean(1,keepdims=True),f'own4/boom.{k}','112k') for k,x in enumerate(V)]
        elif n=='fall': j['collapse']=[enc(fall(f'out/collapse.{k}.mp3',k).mean(1,keepdims=True),f'own4/collapse.{k}','96k') for k in range(3)]
    json.dump(j,open(PK,'w'),separators=(',',':')); print(os.path.getsize(PK)//1024,'KB')
