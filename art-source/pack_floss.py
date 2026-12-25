# Packs only the dance (floss). Run from art-source after ./chars floss0 floss1 floss2
import re,json
src=open('pack.py').read(); exec(src[:src.index("for a,L in ((1,CHARS)")])
i=src.index("act(1); fr=[]  # the dance"); j=src.index("\n",src.index("pack('floss'",i)); exec(src[i:j])
s=open('../js/atlas.js').read(); new='"floss":'+json.dumps(META['floss'],separators=(',',':'))
s,n=re.subn(r'"floss":\{"a":\{[^}]*\},"d":1,"f":\[[^\]]*\]\}',lambda _:new,s)
if not n: s=s.replace('"props4":',new+',"props4":',1)
open('../js/atlas.js','w').write(s)
