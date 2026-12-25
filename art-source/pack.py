# Packs raw renders (out/*.bin) into trimmed WebP atlases + js/atlas.js, and generates flipbook FX.
# Models are digitized on the way: see the section below.
import numpy as np, json, os, re, sys, cv2
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom
from sheet_view import load
A='../assets/'
# ---- digitizing: the late-90s look. Shrink to about 600 lines per screen, sharpen, cut hard pixel edges,
# then squeeze everything into one shared 256-colour palette with ordered dithering.
SC=0.75          # art pixels per world unit; renders are 1.0. js reads this from ATLAS.scale
SHARP,CONTRAST,SATURATION,DITHER=0.85,1.13,1.06,13
META={'scale':SC}
# 4x4 threshold matrix with equal row and column sums: plain Bayer leaves scanlines when the screen is scaled
BAYER=(np.array([[0,14,3,13],[11,5,8,6],[12,2,15,1],[7,9,4,10]])+.5)/16-.5
def lab(c): return cv2.cvtColor((np.asarray(c,np.float32)/255).reshape(1,-1,3),cv2.COLOR_RGB2LAB)[0]
def grade(c):  # c: float RGB 0..255
    g=c@np.array([.3,.59,.11],np.float32); c=g[...,None]+(c-g[...,None])*SATURATION
    return np.clip((c-70)*CONTRAST+70,0,255)
def shrink(a,ax=0,ay=0):
    '''4:3 area reduction with the anchor kept on a pixel corner; returns colour, alpha and new anchor'''
    l,t=(-ax)%4,(-ay)%4; h,w=a.shape[:2]; a=np.pad(a,((t,(-(h+t))%4),(l,(-(w+l))%4),(0,0))).astype(np.float32)
    al=a[...,3:]/255; p=np.concatenate([a[...,:3]*al,al],2); p=cv2.resize(p,(p.shape[1]*3//4,p.shape[0]*3//4),interpolation=cv2.INTER_AREA)
    al=p[...,3]; c=p[...,:3]/np.maximum(al,1e-3)[...,None]
    b=cv2.GaussianBlur(p,(0,0),.9); b=b[...,:3]/np.maximum(b[...,3],1e-3)[...,None]; c=c+(c-b)*SHARP
    return grade(np.clip(c,0,255)),al,(ax+l)*3//4,(ay+t)*3//4
def parts(c,al):
    '''solid pixels lose their soft edges, baked shadows keep three dithered levels'''
    lum=c.max(2); solid=(al>.8)|((al>.46)&(lum>26)); sh=np.where(solid|(lum>26),0,al)
    h,w=al.shape; d=np.tile(BAYER,(h//4+1,w//4+1))[:h,:w]; return solid,np.clip(np.round(sh*4+d*.9),0,3)/4*255
LUT=None
def quant(c):
    h,w=c.shape[:2]; d=np.tile(BAYER,(h//4+1,w//4+1))[:h,:w,None]; q=(np.clip(c+d*DITHER,0,255)/4).astype(int); return LUT[q[...,0],q[...,1],q[...,2]]
def dig(a,ax=0,ay=0):
    c,al,ax,ay=shrink(a,ax,ay); solid,sh=parts(c,al); o=np.zeros(al.shape+(4,),np.uint8); o[...,:3]=quant(c)*solid[...,None]; o[...,3]=np.where(solid,255,sh); return o,ax,ay
def build_palette(sheets,grounds):
    rng=np.random.default_rng(1); S=[]
    for n in sheets:
        f,ax,ay=load(n); ix=np.unique(np.linspace(0,len(f)-1,min(len(f),14)).astype(int)); v=[]
        for i in ix: c,al,_,_=shrink(f[i]); v.append(c[al>.9])
        v=np.concatenate(v); S.append(v[rng.integers(0,len(v),9000)])
    for n in grounds: v=ground(n).reshape(-1,3); S.append(v[rng.integers(0,len(v),14000)])
    X=lab(np.concatenate(S)); X=X*np.array([1,1.5,1.5],np.float32)  # guard hue, so small saturated areas get entries
    cv2.setRNGSeed(3); _,_,C=cv2.kmeans(X,254,None,(3,30,.2),1,cv2.KMEANS_PP_CENTERS); C=C/np.array([1,1.5,1.5],np.float32)
    P=np.clip(cv2.cvtColor(C[None],cv2.COLOR_LAB2RGB)[0]*255+.5,0,255).astype(np.uint8); P=P[np.argsort(P.sum(1))]
    return np.concatenate([[[0,0,0]],P,[[255,255,255]]]).astype(np.uint8)
def ground(n):
    a=np.fromfile(f'out/g_{n}.rgb',np.uint8).reshape(512,1024,3).astype(np.float32); a=cv2.copyMakeBorder(a,16,16,16,16,cv2.BORDER_WRAP); a=cv2.resize(a,None,fx=.75,fy=.75,interpolation=cv2.INTER_AREA); a=a+(a-cv2.GaussianBlur(a,(0,0),.9))*SHARP*.7; return grade(np.clip(a[12:-12,12:-12],0,255))
def make_lut(P):
    g=(np.stack(np.meshgrid(*[np.arange(64)]*3,indexing='ij'),-1).reshape(-1,3)*4+2).astype(np.float32); L=lab(g); C=lab(P); o=np.empty(len(L),int)
    for i in range(0,len(L),8192): o[i:i+8192]=((L[i:i+8192,None]-C[None])**2).sum(2).argmin(1)
    return P[o].reshape(64,64,64,3)
import glob
CHARS=['hero0','hero1','hero2','skeleton','archer','ghoul','cultist','wraith','knight','boss','hound','spider']
CHARS2=['mummy','jackal','sunpriest','scarab','pharaoh']; CHARS3=['frostwolf','yeti','revenant','witch','titan']; CHARS5=['assassin','merc']; CHARS4=['ozrakh','fiend','imp','hellhound']
BIG={'boss':3072,'pharaoh':3072,'titan':4096,'ozrakh':4096}
PROPS='tree grave statue gallows chapel smithy inn cottage stall well bonfire brazier lamp fence post gate mausoleum sarc altar chest bones rock stump bush cart pew candles waypoint stairs column spire banner barrel wall_c wall_k twall ttower gatehouse'.split()
part=lambda p: sorted(os.path.basename(f)[:-4] for f in glob.glob(f'out/{p}*.bin'))
PROPS2,PROPS3,PROPS5=part('d_'),part('s_'),part('h_')
GROUNDS=['grass','dirt','cobble','flag','marble','forest']; GROUNDS2=['sand','slab']; GROUNDS3=['snow','ice','pack']; GROUNDS4=['basalt','lava']
# one 256-colour palette per act. A palette is kept once made, so that adding a sprite does not recolour the rest;
# delete its file to rebuild it.
def palette(fn,sheets,grounds):
    if os.path.exists(fn): return np.array(Image.open(fn).convert('RGB'))[6::12,6::12].reshape(256,3)
    P=build_palette(sheets,grounds); Image.fromarray(np.repeat(np.repeat(P.reshape(16,16,3),12,0),12,1)).save(fn); return P
LUTS={1:make_lut(palette('palette.png',CHARS+['npc_smith','npc_apoth','npc_curio','npc_priest']+PROPS,GROUNDS)),
 2:make_lut(palette('palette2.png',CHARS2*2+['npc_smith2','npc_apoth2','npc_priest2']+PROPS2,GROUNDS2)),
 3:make_lut(palette('palette3.png',CHARS3*2+['npc_smith3','npc_apoth3','npc_priest3']+PROPS3,GROUNDS3)),
 4:make_lut(palette('palette4.png',CHARS4*2+PROPS5,GROUNDS4))}
def act(n):
    global LUT; LUT=LUTS[n]
act(1)
# ---- atlases
def rift_fire(img,n):
    """n looping frames of fire drawn into a hole, over the green that marks where it goes"""
    img=img.astype(np.float32); G=img[...,1]-np.maximum(img[...,0],img[...,2]); top=np.percentile(G[G>40],90); k=np.clip(G/top,0,1); k[k<.06]=0; key=np.median(img[k>.95][:,:3],0)
    ys,xs=np.where(k>.5); cx,cy=(xs.min()+xs.max())/2,(ys.min()+ys.max())/2; W,H=(xs.max()-xs.min())/2+1,(ys.max()-ys.min())/2+1
    y,x=np.mgrid[:img.shape[0],:img.shape[1]].astype(np.float32); x=(x-cx)/W; y=(y-cy)/H; r=np.hypot(x,y); a=np.arctan2(y,x)
    g=np.random.default_rng(11); T=sum(w*(lambda q:(q-q.mean())/q.std())(gaussian_filter(g.random((256,256)),s,mode='wrap')) for s,w in ((26,1.),(12,.75),(5,.42),(2.2,.22)))  # wraps both ways, so the loop has no seam
    ramp=np.array([[0,7,2,4],[.30,34,5,5],[.50,104,14,6],[.66,190,44,8],[.80,240,112,22],[.92,255,190,72],[1,255,236,170]],np.float32); out=[]
    for i in range(n):
        f=i/n; u=(a+2.6*np.log(r+.16)+f*2*np.pi/3)*3/(2*np.pi); v=.62*np.log(r+.10)+f
        t=cv2.remap(np.tile(T,(3,3)).astype(np.float32),((u%1)*256+256).astype(np.float32),((v%1)*256+256).astype(np.float32),cv2.INTER_LINEAR)
        h=np.clip(.47+.17*t+.50*np.exp(-(r/.26)**2)-.10*np.exp(-((r-.62)/.22)**2)+.16*np.clip((r-.86)/.14,0,1),0,1)
        c=np.stack([np.interp(h,ramp[:,0],ramp[:,j]) for j in (1,2,3)],-1); o=img.copy(); o[...,:3]=np.clip(img[...,:3]-k[...,None]*key+k[...,None]*c,0,255); out.append(o)
    return out
def pack(name, frames, W, anims=None, dirs=1):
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
    Image.fromarray(im).save(A+name+'.webp',lossless=True,quality=60,method=4)
    META[name]={'a':anims or {}, 'd':dirs, 'f':f}; print(name,im.shape,os.path.getsize(A+name+'.webp')//1024,'KB')
PA=[('idle',6),('walk',10),('attack',7),('cast',6),('death',8)]; EA=[('idle',4),('walk',8),('attack',7),('death',7)]
def an(l,d):
    o={};s=0
    for n,c in l:o[n]=[s,c];s+=c*d
    return o
for a,L in ((1,CHARS),(2,CHARS2),(3,CHARS3),(4,CHARS4),(1,CHARS5)):
    act(a)
    for n in L: f,ax,ay=load(n); pack(n,[dig(k,ax,ay) for k in f],BIG.get(n,2048),an(PA if n[:4]=='hero' else EA,8),8)
fr=[];an_={}
for n,a in [('smith',1),('apoth',1),('curio',1),('priest',1),('smith2',2),('apoth2',2),('priest2',2),('smith3',3),('apoth3',3),('priest3',3)]:
    act(a); f,ax,ay=load('npc_'+n); an_[n]=[len(fr),len(f)]; fr+=[dig(k,ax,ay) for k in f]
pack('npcs',fr,1024,an_)
for a,sheet,L in ((1,'props',PROPS),(2,'props2',PROPS2),(3,'props3',PROPS3),(4,'props5',PROPS5)):
    act(a); fr=[];an_={}
    for n in L: f,ax,ay=load(n); an_[n if a==1 else n[2:]]=[len(fr),len(f)]; fr+=[dig(k,ax,ay) for k in f]
    pack(sheet,fr,2048,an_)
fr=[];an_={}  # the buried city (x_) and the frozen lake (y_) and the shack (z_), each in its act's palette
for a,L in ((2,part('x_')),(3,part('y_')),(1,part('z_'))):
    act(a)
    for n in L: f,ax,ay=load(n); an_[n[2:]]=[len(fr),len(f)]; fr+=[dig(k,ax,ay) for k in f]
pack('props4',fr,2048,an_)
fr=[];an_={}  # what the druid grows, and the signs over people with an errand (w_). The ground patches crumble away at the edge, faint shadows go
act(1); rg_=np.random.default_rng(5)
for n in ('w_root','w_bloom','w_sprout','w_bed','w_mark'):
    f,ax,ay=load(n); an_[n[2:]]=[len(fr),len(f)]
    for k in f:
        k=k.copy(); k[...,3][k[...,3]<26]=0; o,x,y=dig(k,ax,ay)
        if n=='w_bed':
            h,w=o.shape[:2]; dt=cv2.distanceTransform(np.pad((o[...,3]>0).astype(np.uint8),1),cv2.DIST_L2,3)[1:-1,1:-1]; m=gaussian_filter(rg_.random((h,w)),1.1); m=(m-m.min())/(m.max()-m.min()); o[(dt/26<m*.75+rg_.random((h,w))*.35-.1)]=0
        fr.append((o,x,y))
pack('flora',fr,1024,an_)
act(4); f,ax,ay=load('w_rift'); pack('rift',[dig(k,ax,ay) for k in rift_fire(f[0],16)],1024,{'open':[0,16]})  # the portal that packs from Perdition come out of
act(1); fr=[]  # the dance, one run of frames for each hero sheet
for i in range(3): f,ax,ay=load(f'floss{i}'); fr+=[dig(k,ax,ay) for k in f]
pack('floss',fr,1024,{f'hero{i}':[24*i,24] for i in range(3)})
act(1)
f,ax,ay=load('icons'); names=re.findall(r'"([^"]+)"',open('icons.h').read().split(';')[0]); names=''.join(names).split(); assert len(names)==len(f),(len(names),len(f))
im=np.zeros((96*((len(f)+7)//8),768,4),np.uint8)
for i,k in enumerate(f): im[i//8*96:i//8*96+96,i%8*96:i%8*96+96]=k
Image.fromarray(im).save(A+'icons.webp',quality=92); META['icons']={'n':names,'cols':8,'rows':im.shape[0]//96}
for a,L in ((1,GROUNDS+['plank']),(2,GROUNDS2),(3,GROUNDS3),(4,GROUNDS4)):
  act(a)
  for n in L: Image.fromarray(quant(ground(n))).save(A+f'g_{n}.webp',lossless=True,quality=60,method=4)
act(3)  # open water between the ice: the ice texture, drowned
w=ground('ice'); w=np.array([17,43,62])+(cv2.GaussianBlur(np.tile(w,(3,3,1)),(0,0),3)[w.shape[0]:2*w.shape[0],w.shape[1]:2*w.shape[1]]-w.mean((0,1)))*.28
Image.fromarray(quant(np.clip(w,0,255).astype(np.float32))).save(A+'g_water.webp',lossless=True,quality=60,method=4)
act(1)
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
def digfx(a,ax,ay): # flames and smoke stay translucent, in eight dithered steps
    c,al,ax,ay=shrink(a,ax,ay); h,w=al.shape; d=np.tile(BAYER,(h//4+1,w//4+1))[:h,:w]; al=np.clip(np.round(al*8+d*.9),0,8)/8; o=np.zeros((h,w,4),np.uint8); o[...,:3]=np.clip(c+d[...,None]*DITHER,0,255)//12*12; o[...,3]=al*255; o[al==0]=0; return o,ax,ay
def soft(a,ax,ay): c,al,ax,ay=shrink(a,ax,ay); return np.dstack([np.zeros_like(c),al*255]).astype(np.uint8),ax,ay
pack('fx',[digfx(*f) for f in fl+ex+sm+bl]+[soft(*f) for f in mk],1024,{'flame':[0,16],'boom':[16,14],'smoke':[30,3],'blood':[33,5],'mask':[38,4]})
n=.5*pnoise(512,512,3,3)+.3*pnoise(512,512,8,8)+.2*pnoise(512,512,20,20); o=np.ones((512,512,4)); o[...,3]=np.clip((n-.42)*2.4,0,1); Image.fromarray((o*255).astype(np.uint8)).save(A+'fog.webp',quality=70)
open('../js/atlas.js','w').write('// generated by art-source/pack.py\nwindow.ATLAS='+json.dumps(META,separators=(',',':'))+';\n')
