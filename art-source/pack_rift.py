# Packs only the portal from Perdition (rift). Run from art-source after ./world w_rift
import re,json
src=open('pack.py').read(); exec(src[:src.index("for a,L in ((1,CHARS)")])
i=src.index("act(4); f,ax,ay=load('w_rift')"); j=src.index("\n",i); exec(src[i:j])
s=open('../js/atlas.js').read(); new='"rift":'+json.dumps(META['rift'],separators=(',',':'))
s,n=re.subn(r'"rift":\{"a":\{[^}]*\},"d":1,"f":\[[^\]]*\]\}',lambda _:new,s)
if not n: s=s.replace('"props4":',new+',"props4":',1)
open('../js/atlas.js','w').write(s)
