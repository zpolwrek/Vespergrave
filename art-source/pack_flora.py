# Packs only the flora sheet (roots, mushrooms, grove, errand signs). Run from art-source after ./world w_
import re,json
src=open('pack.py').read(); exec(src[:src.index("for a,L in ((1,CHARS)")]); act(1)
i=src.index("fr=[];an_={}  # what the druid grows"); j=src.index("\n",src.index("pack('flora'",i)); exec(src[i:j])
s=open('../js/atlas.js').read(); new='"flora":'+json.dumps(META['flora'],separators=(',',':'))
s,n=re.subn(r'"flora":\{"a":\{[^}]*\},"d":1,"f":\[[^\]]*\]\}',lambda _:new,s)
if not n: s=s.replace('"props4":',new+',"props4":',1)
open('../js/atlas.js','w').write(s); print(an_)
