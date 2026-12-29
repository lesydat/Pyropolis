import subprocess,numpy as np,json,base64,os,glob
SR=44100; F='x7/ffsl/Prepared SFX Library/'; C={}
def load(f):
    if f not in C:
        a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,*(['-af','pan=mono|c0=c0'] if 'ffsl' in f else ['-ac','1']),'-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float); assert len(a),f; C[f]=a
    return C[f]
def flt(x,lo=None,hi=None):
    X=np.fft.rfft(x,len(x)*2); fr=np.fft.rfftfreq(len(x)*2,1/SR)
    if lo: X*=1/(1+(fr/lo)**4)**.5
    if hi: X*=(fr/hi)**2/np.sqrt(1+(fr/hi)**4)
    return np.fft.irfft(X)[:len(x)]
def onset(a,t):   # tinh chỉnh đúng đầu phát quanh t
    i=int(max(0,t-.02)*SR); w=np.abs(a[i:i+int(.08*SR)]); return i+int(np.argmax(w>.18*w.max()))
def cut(f,t=None,d=.5,fade=.35,pre=.002):
    a=load(f); o=onset(a,t) if t is not None else int(np.argmax(np.abs(a)>.05*np.abs(a).max())); s=a[max(0,o-int(pre*SR)):][:int(d*SR)].copy(); s=np.pad(s,(0,int(d*SR)-len(s))); n=int(len(s)*fade); s[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; return s/(np.abs(s).max()+1e-9)
def mixl(d,*L):
    o=np.zeros(int(d*SR))
    for s,g,t in L: i=int(t*SR); n=min(len(s),len(o)-i); o[i:i+n]+=s[:n]*g
    return o
def shape(x,drive=1.3,low=0,fc=140): x=x+low*flt(x,lo=fc); x=np.tanh(x*drive); n=int(.03*SR); x[-n:]*=np.linspace(1,0,n); return x/np.abs(x).max()
def pit(x,r): i=np.arange(0,len(x)-1,r); return np.interp(i,np.arange(len(x)),x)
P={}
G=lambda k,f:F+k+'/'+f
def gun(name,near,far,d=.9,low=.5,drive=1.7,tail=.35,rate=1,df=1.7):
    N=[]; R=[]; ft=[cut(G(k,f),t,df,.6) for k,f,ts in far for t in ts]
    for j,(k,f,t) in enumerate([(k,f,t) for k,f,ts in near for t in ts]):
        a=cut(G(k,f),t,d,.55); b=ft[j%len(ft)][:len(a)].copy(); r=np.clip((np.arange(len(b))/SR-.03)/.08,0,1); b*=r*np.linspace(1,0,len(b))**.7; x=shape(a+.55*tail*b+.7*flt(flt(a,lo=1500),hi=220),drive,low); N.append(pit(x,rate) if rate!=1 else x)
    for a in ft: x=shape(flt(a,lo=5200),1.3,.35); R.append(pit(x,rate) if rate!=1 else x)
    P[name]=N[:4]; P[name+'_f']=R[:3]
gun('pistol',[('Walther PPQ','X_39P.wav',(1.41,6.44,10.66))],[('Walther PPQ','X_31P.wav',(1.08,5.24))],.65,.35,1.6,.3)
gun('heavy',[('Model 1894','L_23P.wav',(.57,4.12))],[('Model 1894','L_17P.wav',(.59,4.36))],1.0,.8,2,.42)
gun('smg',[('Carl Gustav M45','G_31P.wav',(.31,3.5,6.73)),('PPSh','P_30P.wav',(.97,))],[('PPSh','P_32P.wav',(.8,4.44))],.5,.35,1.5,.22)
gun('rifle',[('AR-15','D_32P.wav',(.7,5.65))],[('AR-15','D_24P.wav',(.55,3.91))],.85,.6,1.9,.34)
P['rifle'].append(shape(pit(cut(G('AR-15','D_32P.wav'),.7,.85,.55),1.03)+.3*pit(cut(G('AR-15','D_24P.wav'),3.91,.86,.6),1.01)[:len(pit(cut(G('AR-15','D_32P.wav'),.7,.85,.55),1.03))],1.9,.6))
gun('rifle2',[('AK-47','C_28P.wav',(.61,3.26,6.02,9.16))],[('AK-47','C_31P.wav',(.34,4.42))],.9,.8,2,.36)
gun('mg',[('SKS','U_14P.wav',(3.58,6.75,10.21,13.29))],[('SKS','U_19P.wav',(2.61,8.02))],.85,1,2.1,.32,.94)
gun('shot',[('Nova','O_21P.wav',(.43,3.46)),('Mossberg','N_30P.wav',(1.7,4.96))],[('Mossberg','N_26P.wav',(.79,4.57))],1.1,1,2,.45)
gun('bolt',[('Savage 10 .300 Blackout','T_27P.wav',(.95,4.97))],[('Savage 10 .300 Blackout','T_17P.wav',(.86,4.25))],1.2,.9,2,.5)
gun('sniper',[('Mosin Nagant','M_21P.wav',(1.03,5.02,9.15))],[('Mosin Nagant','M_26P.wav',(1.14,6.1))],1.5,1.3,2.4,.62,.9,2.3)
R7='raw/75-cc0-breaking-falling-hit-sfx/bfh1_'; MW='raw/100-cc0-metal-and-wood-sfx/'; S1='raw/100-cc0-sfx/'; S2='raw/100-cc0-sfx-2/sfx100v2_'; BG='raw/25-cc0-bang-firework-sfx/'
W35=sorted(glob.glob('x7/35-wooden*/**/*.flac',recursive=True)); fz=lambda n:glob.glob(f'x7/fantozzis*/**/Fantozzi-Stone{n}.flac',recursive=True)[0]
muf='dl/muffled-distant-explosion/NenadSimic_-_Muffled_Distant_Explosion.wav'; chk='dl/chunky-explosion/Chunky_Explosion.mp3'; far='dl/explosion-somewhere-far/explosion_somewhere_far.mp3'; exw='dl/explosion-0/explosion.wav'; cave='dl/cave-in/cave_in_-_starninjas_0.ogg'
rk=[R7+f'rock_falling_0{i}.ogg' for i in range(1,10)]+[R7+f'rock_breaking_0{i}.ogg' for i in (1,2,3)]
P['boom']=[shape(mixl(3.2,(cut(chk,None,3.2,.6),1,0),(cut(BG+c+'.ogg',None,.9),.8,0),(flt(cut(muf,None,3.2,.6),lo=200),1.1,0)),1.9,.6,110) for c in ('cannon_02','cannon_04')]
P['boom'].append(shape(mixl(3,(cut(muf,None,3,.6),1,.01),(cut(exw,None,1.2),.9,0),(cut(BG+'fw_06.ogg',None,1.3),.8,0),(pit(cut(chk,None,3,.6),.9)[:int(2.9*SR)],.6,.02)),1.9,.6,110)); P['boom_f']=[shape(mixl(3.6,(cut(muf,None,3.6,.6),1,0),(cut(far,None,2.9,.6),.7,.03)),1.4,.3),shape(mixl(3,(pit(cut(muf,None,3,.6),1.12),1,0),(cut(chk,None,2.6,.6),.25,0)),1.4,.3)]
rg=np.random.default_rng(4)
def fall(d,n,dec,base): 
    L=[(pit(cut(rk[rg.integers(len(rk))],None,.6),rg.uniform(.7,1.15)),rg.uniform(.35,1)*np.exp(-t*dec),t) for t in np.sort(rg.uniform(0,1,n)**1.6*(d-.5))]; return mixl(d,*L,*base)
P['collapse']=[shape(fall(3,34,.9,[(flt(cut(muf,None,2.8,.6),lo=260),1.3,0),(cut(cave,None,2.8,.6),.5,0)]),1.5,.4) for _ in range(3)]
P['crumble']=[shape(fall(1,6,1.8,[]),1.3,.2) for _ in range(4)]
P['hit']=[shape(cut(f,None,.2,.6),1.3,.3) for f in (R7+'rock_hit_01.ogg',rk[3],rk[7],rk[6],S2+'stones_01.ogg',S2+'stones_02.ogg')]
P['wood']=[shape(cut(f,None,.24,.6),1.2) for f in (MW+'wood_hit_01.ogg',MW+'wood_hit_04.ogg',MW+'wood_hit_06.ogg',MW+'wood_hit_08.ogg',R7+'wood_hit_03.ogg')]
P['woodbreak']=[shape(mixl(.75,(cut(a,None,.55),1,0),(cut(b,None,.6),.7,.05)),1.4,.2) for a,b in ((R7+'wood_breaking_01.ogg',MW+'wood_breaking_01.ogg'),(R7+'wood_breaking_03.ogg',R7+'wood_falling_01.ogg'),(R7+'wood_breaking_04.ogg',W35[3]),(W35[0],R7+'wood_falling_02.ogg'))]
P['claybreak']=[shape(mixl(.7,(cut(S1+a+'.ogg',None,.6),1,0),(cut(R7+b+'.ogg',None,.4),.5,0)),1.2) for a,b in (('dishes_01','rock_breaking_03'),('dishes_03','rock_falling_04'),('dishes_02','rock_falling_08'))]
P['glass']=[shape(mixl(.95,(cut(a,None,.8),1,0),(cut(R7+b,None,.6),.5,.16)),1.2) for a,b in ((R7+'glass_breaking_01.ogg','glass_falling_01.ogg'),(R7+'glass_breaking_03.ogg','glass_falling_02.ogg'),('dl/glass-break/glass_breaking.wav','glass_falling_03.ogg'))]
P['clang']=[shape(cut(f,None,.42,.6),1.2) for f in (MW+'metal_hit_01.ogg',MW+'metal_hit_03.ogg',MW+'metal_hit_04.ogg',MW+'metal_hit_05.ogg',MW+'metal_sheet_02.ogg',R7+'metal_hit_02.ogg')]
P['tink']=[shape(cut(f,None,.25,.6),1) for f in ('dl/metal-impact-sounds/clink1_0.wav','dl/metal-impact-sounds/clink2.wav','dl/metal-impact-sounds/clink3.wav')]
P['scrap']=[shape(mixl(1.5,(cut(R7+'metal_falling_01.ogg',.31,.9),1,.1),(cut(R7+'metal_falling_02.ogg',None,.7),.9,.45),(cut(MW+f'metal_sheet_0{k}.ogg',None,.5),.8,0),(cut(R7+'metal_falling_05.ogg',None,.4),.6,.95)),1.3) for k in (3,6)]
P['thud']=[shape(cut(f,None,.24,.6),1.2,.3) for f in (MW+'wood_hit_07.ogg',MW+'wood_hit_09.ogg','dl/metal-impact-sounds/thud3.wav')]; P['clay']=[shape(cut(S1+'pot_01.ogg',None,.3,.6),1)]; P['splash']=[shape(cut(S1+f'splash_0{i}.ogg',None,.6),1) for i in (1,2)]
for i,n in enumerate(('L1','R1','L2','R2')): P[f'st_stone{i}']=[shape(flt(cut(fz(n),None,.26,.5),lo=7000),1.1,.5,180)]
P['st_stone2'].append(shape(flt(cut(fz('L3'),None,.26,.5),lo=7000),1.1,.5,180)); P['st_stone3'].append(shape(flt(cut(fz('R3'),None,.26,.5),lo=7000),1.1,.5,180))
for i in range(4): P[f'st_wood{i}']=[shape(cut(S2+f'footstep_wood_0{i+1}.ogg',None,.28,.5),1.2,.2)]; P[f'st_water{i}']=[shape(cut(S2+f'footstep_wet_0{i%3+1}.ogg',None,.34,.5),1.1)]
GR='dl/gun-reload-sounds/'; P['magout']=[shape(cut(GR+'assaultriflereload1_0.wav',.28,.3,.5),1.2),shape(cut(GR+'gunreload1.wav',.18,.3,.5),1.2)]; P['magin']=[shape(cut(GR+'assaultriflereload1_0.wav',1.05,.42,.4),1.2)]; P['boltS']=[shape(cut(GR+'gunreload1.wav',1.29,.3,.5),1.2),shape(cut('dl/handgun-reload-sound-effect/reload.wav',1.05,.34,.4),1.2)]
P['pump']=[shape(cut(GR+'shotguncock_0.wav',.05,.42,.3),1.2)]; P['dry']=[shape(cut('dl/gun-reload-lock-or-click-sound/gun_reload_lock_or_click_sound.mp3',.02,.16,.5),1)]; P['pin']=[shape(cut('dl/equipment-clicks-ii/equipmentclicks.wav',.14,.3,.4),1)]
# giới hạn đỉnh: nén phần vọt lên, nhả 70 ms, giữ nguyên cú đập đầu
def comp(x,g,rel=.07,keep=.0012):
    y=x*g; e=np.abs(y); w=int(.0008*SR); m=np.max(np.lib.stride_tricks.sliding_window_view(np.pad(e,(0,w-1)),w),axis=1); r=np.exp(-1/(rel*SR)); env=np.empty_like(m); v=0
    for i,q in enumerate(m): v=q if q>v else q+(v-q)*r; env[i]=v
    k=int(keep*SR); env=np.r_[np.zeros(k)+env[0]*.6,env][:len(env)]; return np.tanh(y/np.maximum(env/.8,1)**.92*1.02)*.97
# cân độ to theo bộ cũ (RMS 60 ms to nhất)
def loud(x): w=int(.06*SR); x=np.pad(x,(0,max(0,w-len(x)))); c=np.cumsum(np.r_[0,x*x]); return np.sqrt((c[w:]-c[:-w]).max()/w)
LV=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'levels.json'))); lo=LV.get
GUNS={'pistol','heavy','smg','rifle','rifle2','mg','shot','bolt','sniper'}
al={'bolt':'rifle2','scrap':'clang'}; out={}; tot=0; os.makedirs('out',exist_ok=True)
for n,V in P.items():
    b=n[:-2] if n.endswith('_f') else n; T=lo(al.get(b,b)) or .2; T*=.75 if n.endswith('_f') else 1; r=[]
    for j,x in enumerate(V):
        g=T/loud(x); y=x*g; pk=np.abs(y).max()
        if b in GUNS:
            tg=T*(.82 if not n.endswith('_f') else .95); q=.95/np.abs(x).max()
            for _ in range(9):
                y=comp(x,q)
                if loud(y)>=tg or q>14: break
                q*=1.32
            pk=np.abs(y).max()
            if loud(y)>T: y*=T/loud(y)
        if pk>.97: y=np.tanh(y*1.0/.97*1.1)*.95 if pk<1.6 else y/pk*.97
        r.append((loud(y)/T)); f=f'out/{n}.{j}'; y=np.r_[np.zeros(int(.012*SR)),y]; (y*32767).astype('<i2').tofile(f+'.s16'); subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i',f+'.s16','-c:a','libmp3lame','-b:a','112k' if len(y)<SR*1.3 else '96k',f+'.mp3'],check=True); d=open(f+'.mp3','rb').read(); tot+=len(d); out.setdefault(n,[]).append(base64.b64encode(d).decode())
    print(f"{n:11}{len(V)} bản  độ to so với cũ {min(r):.2f}–{max(r):.2f}",end='  |  ')
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/snd'); os.makedirs(D,exist_ok=True); json.dump(out,open(D+'/pack.json','w'),separators=(',',':')); print('\n',len(out),'âm,',sum(map(len,out.values())),'bản,',os.path.getsize(D+'/pack.json')//1024,'KB')
