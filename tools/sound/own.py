# tiếng súng góc nhìn người bắn: nhiều lớp, stereo thật từ hai micro, không vang xa
import subprocess,numpy as np,json,base64,os,sys
SR=44100; F='x7/ffsl/Prepared SFX Library/'; C={}; rg=np.random.default_rng(11)
def st(f):
    if f not in C: C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
    return C[f]
def band(x,lo=None,hi=None,o=4):   # lo: cắt trên, hi: cắt dưới
    X=np.fft.rfft(x,len(x)*2,axis=0); fr=np.fft.rfftfreq(len(x)*2,1/SR); H=np.ones(len(fr))
    if lo: H/=np.sqrt(1+(fr/lo)**o)
    if hi: H*=np.sqrt((fr/hi)**o/(1+(fr/hi)**o))
    return np.fft.irfft((X.T*H).T,axis=0)[:len(x)]
def seg(k,f,t,d):
    a=st(F+k+'/'+f); i=int((t-.03)*SR); e=np.abs(a[i:i+int(.1*SR)]).max(1); o=i+int(np.argmax(e>.12*e.max())); s=a[o-20:o-20+int(d*SR)].copy()
    # căn hai micro trùng nhau để không triệt âm
    n=int(.02*SR); L,R=s[:n,0],s[:n,1]; c=np.correlate(L,R,'full'); lag=int(np.argmax(np.abs(c)))-(n-1); lag=max(-400,min(400,lag))
    if abs(lag)>2: s[:,1]=np.roll(s[:,1],lag)
    return s/np.abs(s).max()
def env(n,dec,att=.0004): t=np.arange(n)/SR; return np.minimum(1,t/att)*np.exp(-t*dec)
def limit(x,g,rel=.05):
    y=x*g; e=np.abs(y).max(1); r=np.exp(-1/(rel*SR)); v=0; E=np.empty(len(e))
    for i,q in enumerate(e): v=q if q>v else q+(v-q)*r; E[i]=v
    return np.tanh(y/np.maximum(E/.9,1)[:,None]**.85)
click=lambda f,t,d:(lambda a:(a[int(t*SR):int((t+d)*SR)].mean(1)))(st(f))
GR='dl/gun-reload-sounds/'
def bal(o,want):  # chỉnh phần dưới 250 Hz về đúng tỉ lệ năng lượng mong muốn
    lo=band(o,lo=250); hi=o-lo; a=(lo**2).sum(); b=(hi**2).sum(); return lo*np.sqrt(want/(1-want)*b/a)+hi
def make(shots,d,f0,f1,thump,body,crack,tail,mech,mt=.045,drive=3.2,bdec=26,style='day'):
    out=[]
    for (k,f,t) in shots:
        n=int(d*SR); s=seg(k,f,t,d); T=np.arange(n)/SR; o=np.zeros((n,2))
        if style=='danh': thump*=1; body_=body*.65; crack_=crack*1.35; th=thump*.62
        else: body_,crack_,th=body,crack,thump
        o+=s*env(n,16)[:,None]*crack_                                   # cú nổ sát tai, tắt nhanh
        b1=band(s,lo=1700,hi=260); b1/=np.abs(b1).max(); o+=np.tanh(b1*2.6)*env(n,13)[:,None]*body_*.95   # thân tiếng 260–1700 Hz, đủ cho loa điện thoại
        ph=np.cumsum(f1+(f0-f1)*np.exp(-T*38))/SR*2*np.pi; sb=np.tanh(np.sin(ph)*env(n,17,.0012)*2.4)*.62+np.sin(ph*2.02)*env(n,24,.0012)*.42; o+=(sb*th*.62)[:,None]    # cú thúc trầm vào vai
        nz=band(rg.standard_normal((n,2)),lo=3200,hi=420); nz/=np.abs(nz).max(); o+=nz*env(n,bdec)[:,None]*body_*.85     # luồng khí đầu nòng
        o+=s*(np.clip((T-.05)/.05,0,1)*np.exp(-T*5.5))[:,None]*tail     # đuôi ngắn, nhỏ
        m=click(GR+'gunreload1.wav',1.285,.16); m=m/np.abs(m).max(); i=int(mt*SR); L=min(len(m),n-i); o[i:i+L]+=(band(m,hi=700)[:L]*np.linspace(1,0,L)**.5*mech)[:,None]   # khóa nòng chạy
        o=bal(o,.36 if style=='day' else .2); o=limit(o/np.abs(o).max(),drive); o=bal(o,.4 if style=='day' else .24); o=limit(o/np.abs(o).max(),1.7); k2=int(.03*SR); o[-k2:]*=np.linspace(1,0,k2)[:,None]; out.append(o/np.abs(o).max()*.97)
    return out
W={ # f0→f1: cao độ cú thúc
 'pistol':dict(shots=[('Walther PPQ','X_39P.wav',1.41),('Walther PPQ','X_39P.wav',6.44),('Walther PPQ','X_39P.wav',10.66)],d=.34,f0=210,f1=88,thump=.55,body=.8,crack=1,tail=.10,mech=.34,mt=.04),
 'heavy':dict(shots=[('1911','A_42P.wav',.94),('1911','A_42P.wav',5.0)],d=.5,f0=170,f1=58,thump=.95,body=1,crack=1,tail=.14,mech=.26,mt=.05,drive=5),
 'smg':dict(shots=[('Carl Gustav M45','G_31P.wav',.31),('Carl Gustav M45','G_31P.wav',3.5),('Carl Gustav M45','G_31P.wav',6.73),('PPSh','P_30P.wav',4.39)],d=.28,f0=190,f1=82,thump=.6,body=.8,crack=.9,tail=.08,mech=.4,mt=.03,bdec=34),
 'rifle':dict(shots=[('AR-15','D_32P.wav',.7),('AR-15','D_32P.wav',5.65)],d=.42,f0=185,f1=66,thump=.85,body=.95,crack=1.05,tail=.12,mech=.3,mt=.042,drive=3.6),
 'rifle2':dict(shots=[('AK-47','C_28P.wav',.61),('AK-47','C_28P.wav',3.26),('AK-47','C_28P.wav',6.02),('AK-47','C_28P.wav',9.16)],d=.45,f0=165,f1=58,thump=1,body=1.1,crack=1,tail=.13,mech=.32,mt=.048,drive=3.8,bdec=22),
 'mg':dict(shots=[('SKS','U_14P.wav',3.58),('SKS','U_14P.wav',6.75),('SKS','U_14P.wav',10.21)],d=.42,f0=160,f1=56,thump=1.05,body=1.15,crack=.95,tail=.11,mech=.42,mt=.035,drive=4),
 'shot':dict(shots=[('Nova','O_21P.wav',.43),('Nova','O_21P.wav',3.46),('Mossberg','N_30P.wav',4.96)],d=.65,f0=150,f1=46,thump=1.25,body=1.25,crack=.95,tail=.18,mech=0,drive=9,bdec=17),
 'bolt':dict(shots=[('Tikka','W_29P.wav',.58),('Tikka','W_29P.wav',5.66)],d=.65,f0=165,f1=52,thump=1.1,body=1.1,crack=1.1,tail=.2,mech=0,drive=9,bdec=19),
 'sniper':dict(shots=[('Mosin Nagant','M_21P.wav',1.03),('Mosin Nagant','M_21P.wav',5.02),('Mosin Nagant','M_21P.wav',9.15)],d=.95,f0=150,f1=40,thump=1.4,body=1.3,crack=1.1,tail=.26,mech=0,drive=10,bdec=14)}
def desc(x):
    m=x.mean(1) if x.ndim>1 else x; e=m*m; T=e.sum(); X=np.abs(np.fft.rfft(m))**2; fr=np.fft.rfftfreq(len(m),1/SR); lo=X[(fr>40)&(fr<250)].sum()/X.sum(); w=int(.06*SR); c=np.cumsum(np.r_[0,e])
    pb=band(m[:,None],hi=380)[:,0]; c2=np.cumsum(np.r_[0,pb*pb]); return f"loa điện thoại {np.sqrt((c2[w:]-c2[:-w]).max()/w):.2f}  60ms đầu {100*e[:w].sum()/T:3.0f}%  trầm<250Hz {100*lo:3.0f}%  độ to {np.sqrt((c[w:]-c[:-w]).max()/w):.2f}"
if __name__=='__main__':
    out={}; os.makedirs('own',exist_ok=True); j=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'))) 
    for n,c in W.items():
        old=np.fromfile(f'out/{n}.0.s16','<i2')/32768.; print(f'{n:7} cũ  {desc(old)}')
        for sty,tag in (('day','_me'),('danh','_md')):
            V=make(**c,style=sty)
            for i,x in enumerate(V):
                f=f'own/{n}{tag}.{i}'; y=np.r_[np.zeros((int(.012*SR),2)),x]; (y*32000).astype('<i2').tofile(f+'.s16'); subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i',f+'.s16','-c:a','libmp3lame','-b:a','160k',f+'.mp3'],check=True); out.setdefault(n+tag,[]).append(base64.b64encode(open(f+'.mp3','rb').read()).decode())
            print(f'        {tag} {desc(V[0])}')
    j={k:v for k,v in j.items() if not k.endswith(('_me','_md'))}; j.update(out); json.dump(j,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'),'w'),separators=(',',':')); print(os.path.getsize(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'))//1024,'KB')
