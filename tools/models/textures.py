import sys,os,numpy as np
from PIL import Image
R,OUT=sys.argv[1:3]; os.makedirs(OUT,exist_ok=True); S=1024; E=R+'/dl/aframe-enviropacks_0.10.0/package/asset/'
def im(f,rot=0,crop=None,gray=False):
    a=Image.open(f).convert('RGB'); 
    if rot: a=a.transpose(Image.ROTATE_90)
    if crop: a=a.crop(crop)
    return np.asarray(a.resize((S,S),Image.LANCZOS)).astype(float)/255
def fit(n): 
    r=im(f'{R}/fit/{n}_r.png')[...,1] if os.path.exists(f'{R}/fit/{n}_r.png') else np.full((S,S),.8); return im(f'{R}/fit/{n}_c.png'),im(f'{R}/fit/{n}_n.png')[...,:2]*2-1,r
def ph(d,pre,rot=0):
    c=im(E+f'{d}/{pre}_diff_2k.jpg',rot); n=im(E+f'{d}/{pre}_nor_2k.jpg',rot)[...,:2]*2-1; 
    if rot: n=np.stack([n[...,1],-n[...,0]],2)
    return c,n,im(E+f'{d}/{pre}_rough_2k.jpg',rot)[...,0]
def cc(n): c=im(E+f'{n}-JPG/{n}_Color.jpg'); return c,im(E+f'{n}-JPG/{n}_Normal.jpg')[...,:2]*2-1,im(E+f'{n}-JPG/{n}_Roughness.jpg')[...,0]
def neu(c,m,k=1,sat=.3): # trung hòa màu để còn nhuộm bằng sắc riêng của vật liệu
    l=c.mean(2,keepdims=True); q=l+(c-l)*sat; q=q/q.mean((0,1),keepdims=True); return m*(1+(q-1)*k)
def proc(i): a=np.fromfile(f'{R}/lod/proc/{i}.f32',np.float32).reshape(S,S,5); return a[...,:3],a[...,3],a[...,4]
def hn(h,k): dx=(np.roll(h,1,1)-np.roll(h,-1,1))*k; dy=(np.roll(h,1,0)-np.roll(h,-1,0))*k; q=1/np.sqrt(dx*dx+dy*dy+1); return np.stack([dx*q,dy*q],2)
def tileup(a,n): return np.tile(np.asarray(Image.fromarray((np.clip(a if a.min()>=0 else a*.5+.5,0,1)*255).astype(np.uint8)).resize((S//n,S//n),Image.LANCZOS)).astype(float)/255,(n,n)+(1,)*(a.ndim-2)) if a.min()>=0 else tileup(a*.5+.5,n)*2-1
def save(i,c,n,r):
    Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)).save(f'{OUT}/{i}_c.webp',quality=84,method=4); z=np.dstack([n[...,0]*.5+.5,n[...,1]*.5+.5,r]); Image.fromarray((np.clip(z,0,1)*255).astype(np.uint8)).save(f'{OUT}/{i}_n.webp',quality=86,method=4)
def mix(i,src,k=1,bump=1,nk=1,rep=1,rough=None):
    a,ro,h=proc(i); c,n,r=src; 
    if rep>1: c=tileup(c,rep); n=tileup(n,rep)
    save(i,a*(1+(neu(c,1,1,.35)-1)*k),hn(h,bump*2)+n*nk,ro if rough is None else rough)
pl=fit('wall.plaster-white'); sc=ph('sandstone_cracks_2k_jpg','sandstone_cracks'); rk=ph('rock_05_2k_jpg','rock_05'); con=fit('floor.concrete'); clay=fit('wall.plaster-clay'); ter=fit('floor.terrazzo'); m9=cc('Metal009_2K'); gr=ph('forrest_ground_03_2k_jpg','forrest_ground_03')
save(0,neu(pl[0],.86,.75,.5)*neu(sc[0],1,.45,.4),pl[1]*1.2+sc[1]*.55,np.full((S,S),.92))
b=fit('wall.brick-red'); save(1,b[0]*np.array([.86,.82,.8]),b[1]*1.2,b[2])
st=fit('wall.stone'); save(2,neu(st[0],.66,1,.6)*neu(tileup(rk[0],2),1,.35,.3),st[1]*1.3+tileup(rk[1],2)*.4,np.clip(st[2],.6,1))
cb=fit('floor.stone'); save(3,neu(cb[0],.36,1.1,.6),cb[1]*1.4,np.clip(cb[2]*.95,.45,1))
p=ph('brown_planks_04_2k_jpg','brown_planks_04',1); save(4,neu(p[0],1,1,.7)*np.array([.68,.52,.37]),p[1]*1.1,p[2])
o=fit('wall.oak'); save(5,neu(o[0],1,1.2,.6)*np.array([.78,.64,.48]),o[1]*1.3,np.full((S,S),.7))
save(7,neu(clay[0],1,1.5,.5)*neu(rk[0],1,.5,.5)*np.array([.76,.44,.3]),clay[1]+rk[1]*.5,np.full((S,S),.86))
save(8,neu(rk[0],1,1.1,1)*np.array([.52,.47,.41]),rk[1]*1.6,np.full((S,S),.95)); save(9,neu(gr[0],1,1,.8)*np.array([.47,.39,.29]),gr[1]*1.3,gr[2])
t=fit('floor.tile'); save(10,neu(t[0],1,1.2,.5)*neu(ter[0],1,.4,.4)*np.array([.66,.4,.28]),t[1]*1.2,np.full((S,S),.62))
save(12,neu(m9[0],.72,1,0),m9[1],np.clip(m9[2]*.8+.08,.2,.7)); f=fit('fabric.linen'); save(13,neu(f[0],.9,1.2,.1),f[1]*1.5,np.full((S,S),.95)); save(14,neu(pl[0],.92,.35,.2),pl[1]*.4,np.full((S,S),.76)); sf=cc('Plastic_2K') if 0 else m9; save(16,neu(pl[0],.96,.16,0),m9[1]*.12,np.full((S,S),.34)+(pl[0].mean(2)-pl[0].mean())*.25)
mix(6,pl,.25,.4,.1); mix(11,pl,.35,.4,.1); mix(15,rk,.75,1.2,.7,2); a,ro,h=proc(17); save(17,a*neu(gr[0],1,1.1,.2)*neu(con[0],1,.5,.2),hn(h,2.2)+gr[1]*.8,np.full((S,S),.92)); mix(18,con,.55,1.5,.4,2,np.full((S,S),.88)); a,ro,h=proc(19); g=(.6+.28*h/h.max())[...,None]*np.ones(3); save(19,g*neu(m9[0],1,.5,0),hn(h,2.4)+m9[1]*.2,np.full((S,S),.5)); mix(20,ter,.7,1.5,.5,2); mix(21,clay,.9,2,.8,2); a,ro,h=proc(22); g=(.55+.3*h/h.max())[...,None]*np.ones(3); save(22,g*neu(m9[0],1,.5,0),hn(h,2.8)+m9[1]*.2,np.full((S,S),.46))
b=ph('bark_brown_02_2k_jpg','bark_brown_02'); save(23,b[0]*np.array([.95,.9,.86]),b[1]*1.5,b[2])
print(len(os.listdir(OUT)))
# 24: bê tông đổ khuôn: vệt ván ngang, lỗ ti, rỗ khí
yy,xx=np.mgrid[0:S,0:S]/S; rng=np.random.default_rng(7); h=np.zeros((S,S)); shade=np.ones((S,S))
for k in range(4): h-=.55*np.exp(-((((yy-k/4+.5)%1)-.5)/.0035)**2); shade*=1-.16*np.exp(-((((yy-k/4+.5)%1)-.5)/.006)**2); m=(yy>=k/4)&(yy<(k+1)/4); shade[m]*=.94+.1*rng.random()
for a in range(260):
    px,py,r=rng.random(),rng.random(),rng.uniform(.0014,.0045); d=np.hypot((xx-px+.5)%1-.5,(yy-py+.5)%1-.5); q=np.exp(-(d/r)**2); h-=q*.6; shade*=1-.3*q
for px,py in ((.25,.125),(.75,.125),(.25,.625),(.75,.625)): d=np.hypot((xx-px+.5)%1-.5,(yy-py+.5)%1-.5); q=1/(1+np.exp((d-.013)/.0016)); h-=q*1.4; shade*=1-.45*q
save(24,neu(con[0],.86,.8,.25)*shade[...,None],hn(h,3.2)+con[1]*.9,np.full((S,S),.9))
