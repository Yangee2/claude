# usage: refix.py N ; fix.json 문구로 story.py 바꾸고 그림을 old로
import json,sys,os
n=sys.argv[1];D=json.load(open("fix.json"));f=f"v{n}/story.py";s=open(f).read();ns={};exec(s,ns)
A={b[0]:b[1] for b in ns['B']+ns['V']+ns['T']}
os.makedirs(f"v{n}/old",exist_ok=True)
for i,t in D.items():
    k="('%s', %r"%(i,A[i]);assert s.count(k)==1,i
    s=s.replace(k,"('%s', %r"%(i,t))
    if os.path.exists(f"v{n}/img/{i}.png"): os.rename(f"v{n}/img/{i}.png",f"v{n}/old/{i}.png")
open(f,"w").write(s)
