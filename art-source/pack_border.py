# Packs only the border sheet: the broken walls beside the gates between zones, one kind for each act. Run from art-source after ./world r_
import re,json
src=open('pack.py').read(); exec(src[:src.index("for a,L in ((1,CHARS)")])
i=src.index("fr=[];an_={}  # broken walls"); j=src.index("\n",src.index("pack('border'",i)); exec(src[i:j])
s=open('../js/atlas.js').read(); new='"border":'+json.dumps(META['border'],separators=(',',':'))
s,n=re.subn(r'"border":\{"a":\{[^}]*\},"d":1,"f":\[[^\]]*\]\}',lambda _:new,s)
if not n: s=s.replace('"flora":',new+',"flora":',1)
open('../js/atlas.js','w').write(s); print(an_)
