# Packs only some of the character sheets: python3 pack_chars.py hero0 boss npcs floss ... Run from art-source after ./chars has drawn them
import re,json,sys
want=sys.argv[1:]; src=open('pack.py').read(); exec(src[:src.index("PA=[('idle'")]); i=src.index("PA=[('idle'"); j=src.index("for a,L in ((1,CHARS)"); exec(src[i:j])
for a,L in ((1,CHARS),(2,CHARS2),(3,CHARS3),(4,CHARS4),(1,CHARS5)):
    act(a)
    for n in L:
        if n in want: f,ax,ay=load(n); pack(n,[dig(k,ax,ay) for k in f],BIG.get(n,2048),an(PA if n[:4]=='hero' else EA,8),8)
if 'npcs' in want: i=src.index("fr=[];an_={}\nfor n,a in [('smith',1)"); j=src.index("\n",src.index("pack('npcs'",i)); exec(src[i:j])
if 'floss' in want: i=src.index("act(1); fr=[]  # the dance"); j=src.index("\n",src.index("pack('floss'",i)); exec(src[i:j])
s=open('../js/atlas.js').read(); k=s.index('{',s.index('window.ATLAS')); A=json.loads(s[k:s.rindex('}')+1])
for n in want: A[n]=META[n]
open('../js/atlas.js','w').write(s[:k]+json.dumps(A,separators=(',',':'))+';\n')
