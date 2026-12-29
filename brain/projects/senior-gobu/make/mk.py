# 대본(epNN.md)과 장면 설명(shots_epNN.py)을 합쳐 story.py 를 만든다. 글은 대본에서 그대로 가져온다.
import re,sys,runpy
n=int(sys.argv[1]);D=sys.argv[2];O=sys.argv[3]
q=runpy.run_path(f"{D}/make/shots_ep{n:02d}.py");md=open(f"{D}/ep{n:02d}.md").read()
sec=lambda t:re.search(rf"## {t}\n(.*?)(?=\n## |\Z)",md,re.S)[1]
TAG={"시":"gm","며":"dl"};P=[[l for l in p.split("\n") if l.strip()] for p in sec("대본").strip().split("\n\n")]
S=list(q["S"]);B=[];ROLE={};k=0;ID=[a+str(d) for a in "abcdefghijklm" for d in range(1,7)];NARR=q["NARR"]
for p in P:
    i=0
    while i<len(p):
        s=S[k] if k<len(S) else "X";c=s[1] if isinstance(s,tuple) else len(p)-i;t=s[0] if isinstance(s,tuple) else s;L=[]
        for x in p[i:i+c]:
            m=re.match(r"\[(.)\] (.*)",x)
            if m: ROLE[f"{ID[k]}_{len(L)}"]=TAG[m[1]];x=m[2]
            L.append(x)
        B.append((ID[k],t,L));i+=c;k+=1
if k!=len(S): print("장면 수가 다름",k,len(S))
z=lambda s:"".join(re.findall("[가-힣]",s));LN={z(x):f"{b[0]}_{i}" for b in B for i,x in enumerate(b[2])}
sh=[re.sub(r"^- (\[.\] )?","",l) for l in sec("쇼츠").strip().split("\n") if "자막만" not in l]
V=[("v"+"abcdefgh"[i],t) for i,t in enumerate(q["V"])];assert len(V)==len(sh)
SH=[(v[0],"",[LN[z(s)]+"/"]) for v,s in zip(V,sh)]
f=lambda n,v:n+"=[\n"+"".join(repr(x)+",\n" for x in v)+"]\n"
open(O,"w").write(f"ST={q['ST']!r}\n"+f("B",B)+f("V",V)+f("SHORT",SH)+f"NARR={NARR!r}\nROLE={ROLE!r}\n"+f("T",[("t1",q["T"])]))
print(n,len(P),"문단",len(B),"장면",sum(len(b[2]) for b in B),"줄",ROLE)
if len(sys.argv)>4:
    for b in B: print(b[0],re.sub(r"\d\d-year-old Korean (\w+) with [^,]*,","<\\1>",b[1])[:95],"||"," ".join(b[2])[:60])
