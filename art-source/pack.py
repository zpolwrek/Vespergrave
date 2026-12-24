# Packs raw renders (out/*.bin) into trimmed WebP atlases + js/atlas.js, and generates flipbook FX.
import numpy as np, json, os, re, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from sheet_view import load
A='../assets/'; META={}
def pack(name, frames, W, anims=None, dirs=1, q=88):
    """frames: list of (img RGBA array, ax, ay)"""
    rec=[]
    for a,ax,ay in frames:
        al=a[...,3]>3; ys=np.where(al.any(1))[0]; xs=np.where(al.any(0))[0]
        if len(ys)==0: rec.append((np.zeros((1,1,4),np.uint8),0,0)); continue
        y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1; rec.append((a[y0:y1,x0:x1],int(x0-ax),int(y0-ay)))
    order=sorted(range(len(rec)),key=lambda i:-rec[i][0].shape[0]); x=y=rh=0; pos=[None]*len(rec)
    for i in order:
        h,w=rec[i][0].shape[:2]
        if x+w>W: x=0;y+=rh+1;rh=0
        pos[i]=(x,y); x+=w+1; rh=max(rh,h)
    im=np.zeros((y+rh,W,4),np.uint8); f=[]
    for (a,ox,oy),(px,py) in zip(rec,pos):
        h,w=a.shape[:2]; im[py:py+h,px:px+w]=a; f+= [px,py,w,h,ox,oy]
    Image.fromarray(im).save(A+name+'.webp',quality=q,method=4,alpha_quality=90)
    META[name]={'a':anims or {}, 'd':dirs, 'f':f}; print(name,im.shape,os.path.getsize(A+name+'.webp')//1024,'KB')
PA=[('idle',6),('walk',10),('attack',7),('cast',6),('death',8)]; EA=[('idle',4),('walk',8),('attack',7),('death',7)]
def an(l,d):
    o={};s=0
    for n,c in l:o[n]=[s,c];s+=c*d
    return o
for n in ['hero0','hero1','hero2','skeleton','archer','ghoul','cultist','wraith','knight','boss','hound','spider']:
    f,ax,ay=load(n); pack(n,[(k,ax,ay) for k in f],4096 if n=='boss' else 3072 if n=='knight' else 2560,an(PA if n[:4]=='hero' else EA,8),8,86)
fr=[]
an_={}
for n in ['smith','apoth','curio','priest']:
    f,ax,ay=load('npc_'+n); an_[n]=[len(fr),len(f)]; fr+=[(k,ax,ay) for k in f]
pack('npcs',fr,1024,an_)
fr=[];an_={}
for n in 'tree grave statue gallows chapel smithy inn cottage stall well bonfire brazier lamp fence post gate mausoleum sarc altar chest bones rock stump bush cart pew candles waypoint stairs column spire banner barrel wall_c wall_k'.split():
    f,ax,ay=load(n); an_[n]=[len(fr),len(f)]; fr+=[(k,ax,ay) for k in f]
pack('props',fr,2048,an_,1,90)
f,ax,ay=load('icons'); names=re.findall(r'"([^"]+)"',open('icons.h').read().split(';')[0]); names=''.join(names).split(); assert len(names)==len(f),(len(names),len(f))
im=np.zeros((96*((len(f)+7)//8),768,4),np.uint8)
for i,k in enumerate(f): im[i//8*96:i//8*96+96,i%8*96:i%8*96+96]=k
Image.fromarray(im).save(A+'icons.webp',quality=92); META['icons']={'n':names,'cols':8,'rows':im.shape[0]//96}
for n in ['grass','dirt','cobble','flag','marble','forest']:
    Image.fromarray(np.fromfile(f'out/g_{n}.rgb',np.uint8).reshape(512,1024,3)).save(A+f'g_{n}.webp',quality=86)
# ---- FX flipbooks
rng=np.random.default_rng(7)
def pnoise(h,w,cy,cx): # tileable smooth noise
    from scipy.ndimage import map_coordinates
    y,x=np.mgrid[0:h,0:w]; return map_coordinates(rng.random((cy,cx)),[y*cy/h,x*cx/w],order=3,mode='grid-wrap')
def ramp(t):
    t=np.clip(t,0,1)[...,None]; pts=np.array([[0,.25,.02,.0],[.3,.75,.10,.01],[.55,1.,.36,.05],[.8,1.,.72,.22],[1,1.,.96,.72]]);o=np.zeros(t.shape[:2]+(3,))
    for c in range(3):o[...,c]=np.interp(t[...,0],pts[:,0],pts[:,c+1])
    return o
H,W=112,72; n1=pnoise(H*2,W,14,7); n2=pnoise(H*2,W,28,14); fl=[]
yy,xx=np.mgrid[0:H,0:W]; u=(xx-W/2+.5)/(W/2); v=1-yy/H
for i in range(16):
    s=int(i/16*H*2); a=np.roll(n1,-s,0)[:H]; b=np.roll(n2,-2*s,0)[:H]; n=.6*a+.4*b
    wob=(np.roll(n1,-s,0)[:H]-.5)*v*1.1; r=np.abs(u+wob); wd=.80*np.sqrt(np.clip(v*6,0,1))*(1-v)**1.05
    b0=np.clip(1-r/np.maximum(wd,.02),0,1); d=b0*1.35+(n-.55)*1.7*(.35+v)*np.sqrt(b0); d*=np.clip(v*14,0,1)*np.clip((1-v)*1.5,0,1)**.8; d=np.clip(d,0,1)
    o=np.zeros((H,W,4)); o[...,:3]=ramp(d*1.05); o[...,3]=np.clip(d*1.8,0,1); fl.append(((o*255).astype(np.uint8),W//2,H-6))
S=176; ex=[]; yy,xx=np.mgrid[0:S,0:S]; ux=(xx-S/2+.5)/(S/2); uy=(yy-S/2+.5)/(S/2); rr=np.hypot(ux,uy)
nb=pnoise(S,S,7,7);nb2=pnoise(S,S,16,16);nb3=pnoise(S,S,34,34)
for i in range(14):
    t=i/13; R=.30+.62*(1-(1-t)**2.6); n=.5*nb+.3*nb2+.2*nb3; e=R*(.72+.62*(n-.3)); d=np.clip((e-rr)/.22,0,1); heat=np.clip(d*(1.25-t*1.3)+(n-.5)*.9*(1-t),0,1); hole=np.clip((t*1.25-.35-n*.75)*4,0,1)
    a=np.clip(d*1.4,0,1)*(1-hole*np.clip(1.5-rr/R,0,1))*(1-t**3); o=np.zeros((S,S,4)); smoke=np.stack([.10+.12*n]*3,-1); mixh=np.clip(heat*1.6,0,1)[...,None]; o[...,:3]=ramp(heat)*mixh+smoke*(1-mixh); o[...,3]=a*np.clip((1-rr)*6,0,1); ex.append(((np.clip(o,0,1)*255).astype(np.uint8),S//2,S//2))
sm=[]
for i in range(3):
    n=.6*pnoise(96,96,5,5)+.4*pnoise(96,96,12,12); y,x=np.mgrid[0:96,0:96]; r=np.hypot(x-47.5,y-47.5)/48; a=np.clip(1-r,0,1)**1.2*np.clip(n*1.9-.35,0,1); o=np.ones((96,96,4)); o[...,3]=a*.9; sm.append(((o*255).astype(np.uint8),48,48))
bl=[]
for i in range(5):
    w,h=150,84; m=np.zeros((h,w)); y,x=np.mgrid[0:h,0:w]
    for k in range(42):
        a=rng.random()*6.28; q=rng.random()**1.4; cx,cy=w/2+np.cos(a)*q*62,h/2+np.sin(a)*q*32; r=(1-q)*13*rng.random()+1.6; m=np.maximum(m,np.clip((r-np.hypot(x-cx,(y-cy)*1.9))/1.6+.5,0,1))
    m=gaussian_filter(m,1.1); m=np.clip((m-.35)*3,0,1); hi=np.clip(np.gradient(gaussian_filter(m,2),axis=0)*-6,0,1); o=np.zeros((h,w,4)); o[...,0]=.20+.22*hi;o[...,1]=.012+.1*hi;o[...,2]=.012+.1*hi;o[...,3]=m*.82; bl.append(((o*255).astype(np.uint8),w//2,h//2))
mk=[]
for i in range(4):
    w,h=320,160; n=.55*pnoise(h,w,6,9)+.3*pnoise(h,w,14,22)+.15*pnoise(h,w,40,70); y,x=np.mgrid[0:h,0:w]; r=np.hypot((x-w/2)/(w/2),(y-h/2)/(h/2)); a=np.clip((.80-r+(n-.5)*.85)*4.5,0,1)*np.clip((1-r)*9,0,1); o=np.zeros((h,w,4)); o[...,3]=a; mk.append(((o*255).astype(np.uint8),w//2,h//2))
pack('fx',fl+ex+sm+bl+mk,1024,{'flame':[0,16],'boom':[16,14],'smoke':[30,3],'blood':[33,5],'mask':[38,4]},1,90)
n=.5*pnoise(512,512,3,3)+.3*pnoise(512,512,8,8)+.2*pnoise(512,512,20,20); o=np.ones((512,512,4)); o[...,3]=np.clip((n-.42)*2.4,0,1); Image.fromarray((o*255).astype(np.uint8)).save(A+'fog.webp',quality=70)
open('../js/atlas.js','w').write('// generated by art-source/pack.py\nwindow.ATLAS='+json.dumps(META,separators=(',',':'))+';\n')
