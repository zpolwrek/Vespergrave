import sys,numpy as np
from PIL import Image
def load(n):
    b=np.fromfile(f'out/{n}.bin',np.uint8);n_,w,h,ax,ay=np.frombuffer(b[:20].tobytes(),np.int32);return b[20:].reshape(n_,h,w,4),ax,ay
def main(names,out,bg=(58,54,56)):
    rows=[]
    for n in names:
        f,ax,ay=load(n);rows.append(Image.fromarray(np.concatenate(list(f),1)))
    W=max(r.width for r in rows);H=sum(r.height for r in rows);im=Image.new('RGB',(W,H),bg);y=0
    for r in rows: im.paste(r,(0,y),r);y+=r.height
    im.save(out)
if __name__=='__main__':main(sys.argv[2:],sys.argv[1])
