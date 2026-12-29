# Tiếng súng của người chơi, bản "đanh": cú nổ sắc, sáng, khô, dứt nhanh. Dựng từ bản thu CC0.
import numpy as np,subprocess,json,base64,os,sys,own
from own import SR,band,seg,click,GR,W
rg=np.random.default_rng(5); FC=np.array([63,125,250,500,1000,2000,4000,8000,14000.])
# phổ đích theo quãng tám (dB): hõm vùng "mũi" 500–1000 Hz, nổi vùng 2–6 kHz
CV={'pistol':[-20,-7,-5,-11,-9,-2,0,-3,-9],'heavy':[-11,-2,-3,-10,-8,-2,0,-4,-10],'smg':[-20,-8,-5,-11,-9,-2,0,-2,-8],'rifle':[-13,-4,-4,-11,-8,-2,0,-3,-9],'rifle2':[-9,-2,-3,-9,-7,-1,0,-4,-10],'mg':[-10,-2,-3,-10,-7,-1,0,-4,-10],'shot':[-7,-1,-2,-8,-6,-1,0,-4,-10],'bolt':[-9,-3,-3,-10,-7,-1,0,-3,-9],'sniper':[-5,0,-2,-9,-6,-1,0,-4,-10]}
DEC={'pistol':24,'heavy':17,'smg':30,'rifle':21,'rifle2':18,'mg':20,'shot':10,'bolt':10,'sniper':7.5}
def octv(m,n=1<<16):
    X=np.abs(np.fft.rfft(m,n))**2; f=np.fft.rfftfreq(n,1/SR); return np.array([10*np.log10(X[(f>=c/2**.5)&(f<c*2**.5)].sum()+1e-12) for c in FC])
def match(o,tgt,mx=16):   # kéo phổ về đường đích, pha tối thiểu để không nhòe cú nổ
    for _ in range(3):
        g=np.array(tgt)-octv(o.mean(1)); g-=np.median(g); g=np.clip(g,-mx,mx); n=1<<16; f=np.fft.rfftfreq(n,1/SR); G=np.interp(np.log2(np.maximum(f,20)),np.log2(FC),g); L=G/20*np.log(10)
        c=np.fft.irfft(L,n); w=np.zeros(n); w[0]=1; w[1:n//2]=2; w[n//2]=1; H=np.exp(np.fft.rfft(c*w)); o=np.fft.irfft(np.fft.rfft(o,n,axis=0)*H[:,None],n,axis=0)[:len(o)]
    return o
def phone(y):
    w=int(.05*SR); pb=band(y.mean(1)[:,None],hi=400)[:,0]; return np.sqrt(np.convolve(pb**2,np.ones(w)/w,'valid').max())
def dens(o,t,goal):   # nén tăng dần tới khi đủ dày, mỗi lần kéo lại phổ để không bị đục
    o=o/np.abs(o).max()
    for g in (2,3,4.5,6.5,9,13,18,25):
        y=own.limit(o,g,.035); y=match(y,t,9); y/=np.abs(y).max(); y=np.tanh(y*1.9); y=match(y,t,5); y/=np.abs(y).max(); y=np.tanh(y*1.5)/np.tanh(1.5)
        if phone(y)>=goal: break
    return y
def make(n0,low):
    c=W[n0]; out=[]; d=min(c['d'],.3 if DEC[n0]>=17 else .8); k=DEC[n0]
    for sh in c['shots']:
        N=int(d*SR); T=np.arange(N)/SR; s=seg(*sh,d); o=np.zeros((N,2))
        o+=s*(np.minimum(1,T/.0002)*np.exp(-T*k))[:,None]                                     # bản thu thật, tắt nhanh
        hi=band(s,hi=1800); hi/=np.abs(hi).max(); o+=hi*np.exp(-T*k*1.6)[:,None]*.8          # tiếng "chát"
        nz=band(rg.standard_normal((N,2)),lo=11000,hi=2200); nz/=np.abs(nz).max(); o+=nz*(np.exp(-T*150)*.9+np.exp(-T*k*2)*.22)[:,None]   # xé gió đầu nòng
        ph=np.cumsum(c['f1']*1.25+(c['f0']*1.5-c['f1']*1.25)*np.exp(-T*60))/SR*2*np.pi; o+=(np.sin(ph)*np.minimum(1,T/.0008)*np.exp(-T*(k*1.5+6))*c['thump']*.7)[:,None]   # cú thúc ngắn
        t=np.array(CV[n0],float); t[:3]+=low; o=dens(match(o,t),t,.30 if low<3 else .27); o*=(np.where(T<.03,1,np.exp(-(T-.03)*k*1.8)) if k>=17 else np.where(T<.075,1,np.exp(-(T-.075)*k*1.0)))[:,None]
        if c['mech']:
            m=click(GR+'gunreload1.wav',1.285,.12); m=band(m[:,None],hi=1500)[:,0]; m/=np.abs(m).max(); i=int(c['mt']*SR); L=min(len(m),N-i); o[i:i+L]+=(m[:L]*np.linspace(1,0,L)*c['mech']*1.0)[:,None]   # khóa nòng kim loại
        q=int(.025*SR); o[-q:]*=np.linspace(1,0,q)[:,None]; out.append(o/np.abs(o).max()*.97)
    return out
def desc(x):
    m=x.mean(1) if x.ndim>1 else x; X=np.abs(np.fft.rfft(m,1<<16))**2; f=np.fft.rfftfreq(1<<16,1/SR); P=lambda a,b:X[(f>=a)&(f<b)].sum(); e=np.cumsum(m*m); e/=e[-1]; w=int(.05*SR); pb=band(m[:,None],hi=400)[:,0]; r=np.sqrt(np.convolve(pb**2,np.ones(w)/w,'valid').max())
    return f"mũi {10*np.log10(P(400,1200)/P(2000,8000)):5.1f} dB  trọng tâm {np.sum(X*f)/X.sum():5.0f} Hz  90% năng lượng trong {np.searchsorted(e,.9)/SR*1000:4.0f} ms  loa điện thoại {r:.2f}"
def enc(x,f,br='160k'):
    ch=x.shape[1] if x.ndim>1 else 1; (np.clip(x,-1,1)*32000).astype('<i2').tofile(f+'.s16'); subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac',str(ch),'-i',f+'.s16','-c:a','libmp3lame','-b:a',br,f+'.mp3'],check=True); return base64.b64encode(open(f+'.mp3','rb').read()).decode()
if __name__=='__main__':
    PK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'); j=json.load(open(PK)); os.makedirs('own2',exist_ok=True); os.makedirs('out2',exist_ok=True)
    for n in W:
        old=(np.fromfile(f'own/{n}_me.0.s16','<i2')/32768.).reshape(-1,2); print(f'{n:7} trước   {desc(old)}')
        for tag,low in (('_md',0),('_me',5)):
            V=make(n,low); j[n+tag]=[enc(np.r_[np.zeros((int(.012*SR),2)),x],f'own2/{n}{tag}.{i}') for i,x in enumerate(V)]
            print(f'        {tag}     {desc(V[0])}')
        # súng của người khác ở gần: cùng tính chất nhưng giữ đuôi vang
        r=[]; i=0
        while os.path.exists(f'out/{n}.{i}.s16'):
            x=np.fromfile(f'out/{n}.{i}.s16','<i2')/32768.; t=np.array(CV[n],float); t[5:]-=3; y=dens(match(np.c_[x,x],t,11),t,.22)[:,0]; y[:9]*=np.linspace(0,1,9); y[-900:]*=np.linspace(1,0,900); y/=np.abs(y).max(); r.append(enc(y*.97,f'out2/{n}.{i}','112k')); i+=1
        print(f'        bot {i}   {desc(x)}\n             →   {desc(y)}'); j[n]=r
    json.dump(j,open(PK,'w'),separators=(',',':')); print(os.path.getsize(PK)//1024,'KB')
