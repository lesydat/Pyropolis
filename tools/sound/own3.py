# Bộ tiếng thứ ba: ba lớp. (1) cú nổ của bản thu súng thật, (2) tiếng súng thiết kế cho game (Superpowers, CC0), (3) lớp trầm lấy từ bản thu tiếng nổ
import numpy as np,json,os,sys,own
from own import SR,band,seg,click,GR,W
from own2 import match,octv,enc,desc,phone
rg=np.random.default_rng(9); SP='dl2/c/sound effects/western-fps-2d/'
def onset(x,th=.25): a=np.abs(x).max(1); return max(0,int(np.argmax(a>th*a.max()))-30)
def layer(f,N,rate=1.):
    x=own.st(f); x=x[onset(x):]; g=np.arange(0,len(x)-1,rate)[:N]; y=np.stack([np.interp(g,np.arange(len(x)),x[:,c]) for c in(0,1)],1); y=np.pad(y,((0,N-len(y)),(0,0))); return y/np.abs(y).max()
# phổ đích: trầm đầy (63–250), hõm nhẹ ở vùng mũi, vẫn giữ tiếng chát 2–5 kHz
CV={'pistol':[-9,-1,0,-6,-7,-3,-3,-7,-13],'heavy':[-3,0,-1,-6,-7,-3,-4,-8,-14],'smg':[-9,-1,0,-6,-7,-3,-3,-6,-12],'rifle':[-4,0,-1,-6,-7,-3,-4,-7,-13],'rifle2':[-2,0,0,-5,-6,-3,-5,-9,-14],'mg':[-2,0,-1,-6,-6,-3,-4,-8,-14],'shot':[-1,0,-1,-5,-6,-4,-5,-9,-14],'bolt':[-2,0,-1,-6,-6,-3,-4,-8,-13],'sniper':[0,0,-2,-6,-6,-4,-5,-9,-14]}
# dài lớp trầm (s), nguồn game, tốc độ, nguồn nổ, tốc độ nổ
P={'pistol':(.055,'gun-5',1,'explosion-2',1.9),'heavy':(.09,'gun-3',.9,'explosion-1',1.35),'smg':(.05,'gun-5',1.12,'explosion-2',2.1),'rifle':(.075,'gun-3',1.1,'explosion-3',1.6),'rifle2':(.085,'gun-4',1.05,'explosion-1',1.45),'mg':(.075,'gun-4',1.1,'explosion-3',1.5),'shot':(.16,'gun-4',.85,'explosion-3',1.05),'bolt':(.15,'gun-3',.85,'explosion-1',1.2),'sniper':(.24,'gun-4',.75,'explosion-3',.85)}
def make(n0,var):
    c=W[n0]; tl,gs,gr,es,er=P[n0]; auto=n0 in('smg','rifle','rifle2','mg'); d={'pistol':.34,'heavy':.5,'smg':.26,'rifle':.36,'rifle2':.4,'mg':.36,'shot':.75,'bolt':.75,'sniper':1.05}[n0]; N=int(d*SR); T=np.arange(N)/SR; out=[]
    for i,sh in enumerate(c['shots']):
        w=1+(i-1)*.03; s=seg(*sh,d); g=layer(SP+gs+'.ogg',N,gr*w); e=layer(SP+es+'.ogg',N,er*w)
        lo=band(e,lo=230,o=6); lo/=np.abs(lo).max(); ev=np.minimum(1,T/.0015)*np.where(T<tl,1,np.exp(-(T-tl)/(tl*.42)))        # thân trầm: đầy rồi rút nhanh
        ph=np.cumsum(c['f1']+(c['f0']*1.25-c['f1'])*np.exp(-T*42))/SR*2*np.pi; kick=np.sin(ph)*np.minimum(1,T/.001)*np.exp(-T/(tl*.75))               # cú đấm
        low=lo*ev[:,None]*.9+kick[:,None]*1.0; low=np.tanh(low*2.2); hrm=band(np.tanh(low*4),lo=700,hi=150); low=low+hrm*.5                             # họa âm để loa nhỏ vẫn nghe ra tiếng trầm
        k=18 if auto or n0=='pistol' else 9; top=s*np.exp(-T*k)[:,None]*.9+g*np.exp(-T*k*.9)[:,None]*(.9 if var=='a' else .45); top=band(top,hi=260); top/=np.abs(top).max()
        nz=band(rg.standard_normal((N,2)),lo=9000,hi=2500); top+=nz/np.abs(nz).max()*np.exp(-T*170)[:,None]*.5
        t=np.array(CV[n0],float); t[:3]+=0 if var=='a' else 3; L=octv(low.mean(1)); o=match(low,np.r_[t[:3],-24,-40,-60,-70,-80,-80],7); o/=np.sqrt((o**2).mean()); top=match(top,np.r_[-40,-22,t[2:]],13); top/=np.sqrt((top**2).mean())
        Q=lambda y,a,b:np.sum(10**(octv(y.mean(1))[a:b]/10)); r=np.sqrt(np.sum(10**(t[:3]/10))/np.sum(10**(t[3:]/10))*Q(top,3,9)/Q(o,0,3)); m=o*r+top; m/=np.abs(m).max()
        for gdr in (2,3,4.5,6.5,9):
            y=own.limit(m,gdr,.03); y/=np.abs(y).max(); y=np.tanh(y*1.5)/np.tanh(1.5); wn=int(.05*SR); q=(y**2).mean(1); rms=np.sqrt(np.convolve(q,np.ones(wn)/wn,'valid').max())
            if rms>(.46 if auto else .5): break
        rel=(.032 if n0=='smg' else .044) if auto else tl*1.1; y*=np.where(T<rel,1,np.exp(-(T-rel)/((.013 if n0=='smg' else .017) if auto else tl*.5)))[:,None]    # chừa khoảng hở giữa hai phát
        if c['mech']: m1=click(GR+'gunreload1.wav',1.285,.12); m1=band(m1[:,None],hi=1200)[:,0]; m1/=np.abs(m1).max(); a=int(c['mt']*1.25*SR); Lm=min(len(m1),N-a); y[a:a+Lm]+=(m1[:Lm]*np.linspace(1,0,Lm)*c['mech']*.7)[:,None]
        z=int(.02*SR); y[-z:]*=np.linspace(1,0,z)[:,None]; out.append(y/np.abs(y).max()*.98)
    return out
def pc(x):
    m=x.mean(1); X=np.abs(np.fft.rfft(m,1<<16))**2; f=np.fft.rfftfreq(1<<16,1/SR); T=X.sum(); P_=lambda a,b:100*X[(f>=a)&(f<b)].sum()/T; w=int(.05*SR); return f"<120: {P_(20,120):3.0f}%  120-300: {P_(120,300):3.0f}%  300-1.2k: {P_(300,1200):3.0f}%  >2k: {P_(2000,16000):3.0f}%  độ to {np.sqrt(np.convolve(m*m,np.ones(w)/w,'valid').max()):.2f}  loa đt {phone(x):.2f}"
if __name__=='__main__':
    PK=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd/pack.json'); j=json.load(open(PK)); os.makedirs('own3',exist_ok=True)
    for n in W:
        old=(np.fromfile(f'own2/{n}_md.0.s16','<i2')/32768.).reshape(-1,2); print(f'{n:7} trước {pc(old)}')
        for tag,var in (('_md','a'),('_me','b')):
            V=make(n,var); j[n+tag]=[enc(np.r_[np.zeros((int(.012*SR),2)),x],f'own3/{n}{tag}.{i}') for i,x in enumerate(V)]; print(f'     {tag}  {pc(V[0])}')
    json.dump(j,open(PK,'w'),separators=(',',':')); print(os.path.getsize(PK)//1024,'KB')
