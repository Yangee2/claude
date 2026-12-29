# 배역별 고정 목소리. 배역마다 기준 음성 하나로만 복제하고, 같은 배역의 줄끼리 이어 읽힌 뒤 자른다.
# 후보를 2개 이상 뽑아 그 배역의 평균 음색·음높이에 가장 가까운 것을 고른다.
import torch,time,os,re,sys,difflib,subprocess,json,numpy as np,soundfile as sf,librosa
from qwen_tts import Qwen3TTSModel as M
from faster_whisper import WhisperModel as W
from spk import f0
from sv import sv
import story;from story import B
SR=24000;torch.set_num_threads(4)
VO=json.load(open("voices.json"));ROLE=getattr(story,"ROLE",{});NARR=story.NARR
nz=lambda s:"".join(re.findall("[가-힣0-9]",s))
L=[(f"{b[0]}_{i}",re.sub(r"삐[삐비빅,. ]*빅\.?","",x.rstrip("/")).strip().replace("공일일사","공, 일, 일, 사")) for b in B for i,x in enumerate(b[2])]
L=[(k,re.sub(r"(^|\s)네(가|(?= 남편))",r"\1니\2",x)) for k,x in L]  # 네가/내가가 똑같이 들려 뜻이 바뀌는 것을 막는다
L=[l for l in L if nz(l[1]) and (not os.environ.get("ONLY") or ROLE.get(l[0],NARR) in os.environ["ONLY"].split(","))];C=[]
for v in VO:
    c=[]
    for l in [l for l in L if ROLE.get(l[0],NARR)==v]:
        if c and sum(len(x[1]) for x in c)+len(l[1])>130: C.append((v,c));c=[]
        c.append(l)
    if c:
        if C and C[-1][0]==v and sum(len(x[1]) for x in c)<40: C[-1]=(v,C[-1][1]+c)
        else: C.append((v,c))
MUST=json.load(open("must.json")) if os.path.exists("must.json") else {};SEED=int(os.environ.get("SEED",4000))
os.makedirs("wav2",exist_ok=True);os.makedirs("chunk",exist_ok=True)
print("chunks",[(v,len(c)) for v,c in C],flush=True)
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16);w_=W("m/wh",compute_type="int8",cpu_threads=4)
P={v:m.create_voice_clone_prompt(ref_audio=q["ref"],ref_text=q["text"])[0] for v,q in VO.items()}
OT={v:sv(librosa.load(q["ref"],sr=SR)[0]) for v,q in VO.items()}  # 다른 배역 목소리로 끌려간 후보를 거른다
def cuts(a,c):
    ws=[w for s in w_.transcribe(librosa.resample(a,orig_sr=SR,target_sr=16000),language="ko",word_timestamps=True,beam_size=2)[0] for w in s.words]
    H="";tm=[]
    for w in ws:
        q=nz(w.word)
        for k in range(len(q)): H+=q[k];tm.append(w.start+(w.end-w.start)*(k+1)/len(q))
    G="".join(nz(x) for _,x in c);sm=difflib.SequenceMatcher(None,G,H,autojunk=False);mp={}
    for x,y,n in sm.get_matching_blocks():
        for k in range(n): mp[x+k]=tm[y+k]
    e=librosa.feature.rms(y=a,frame_length=960,hop_length=240)[0];e=np.convolve(e,np.ones(31)/31,"same");out=[];g=0;prev=0
    for _,x in c[:-1]:
        g+=len(nz(x));lo=[k for k in mp if k<g];hi=[k for k in mp if k>=g]
        t0=mp[max(lo)] if lo else 0;t1=mp[min(hi)] if hi else len(a)/SR
        s=max(prev+.5,t0-.35);u=max(s+.2,t1+.1);i0,i1=int(s*100),int(u*100)
        t=(i0+int(np.argmin(e[i0:i1])))/100 if i1>i0 and i0<len(e) else s
        out.append(t);prev=t
    lf=[f0(a[int(p*SR):int(q*SR)]) for p,q in zip([0]+out,out+[len(a)/SR])]
    txt="".join(w.word for w in ws);bad=[v for n,_ in c for v in [MUST.get(n)] if v and not re.search(v,txt)]
    return out,sm.ratio(),lf,bad
K={i:[] for i in range(len(C))}
def gen(ids,sd):
    ids=sorted(ids,key=lambda i:sum(len(x[1]) for x in C[i][1]))
    for k in range(0,len(ids),3):
        g=ids[k:k+3];torch.manual_seed(sd+k);t=time.time()
        w,_=m.generate_voice_clone(text=[" ".join(x for _,x in C[i][1]) for i in g],language=["Korean"]*len(g),voice_clone_prompt=[P[C[i][0]] for i in g],max_new_tokens=700,temperature=.55,subtalker_temperature=.55,top_p=.9)
        for i,a in zip(g,w):
            cu,q,lf,bad=cuts(a,C[i][1]);K[i].append(dict(a=a,cu=cu,q=q,lf=lf,bad=bad,h=f0(a),e=sv(a),e1=sv(a[:len(a)//2]),e2=sv(a[len(a)//2:])))
        print("gen",g,round(time.time()-t),flush=True)
def pick():
    ch={}
    for v in VO:
        I=[i for i in K if C[i][0]==v]
        if not I: continue
        al=[z for i in I for z in K[i]];H=np.median([z["h"] for z in al]);E=sum(z["e"] for z in al);E=E/np.linalg.norm(E)
        for i in I:
            for z in K[i]:
                z["s"]=float(z["e"]@E);z["d"]=min(float(z["e1"]@E),float(z["e2"]@E));z["st"]=12*np.log2(H/z["h"]);z["mx"]=max(abs(12*np.log2(x/H)) for x in z["lf"] if x>0)
                z["sc"]=abs(z["st"])*2+max(0,.95-z["s"])*30+max(0,.85-z["d"])*20+max(0,.92-z["q"])*40+max(0,z["mx"]-2.5)+6*len(z["bad"]);z["ot"]=max([float(z["e"]@OT[x])-float(z["e"]@OT[v]) for x in OT if x!=v] or [-1]);z["sc"]+=max(0,z["ot"]+.1)*30
            b=min(K[i],key=lambda z:z["sc"]);ch[i]=(b,H)
    return ch
A=list(K);gen(A,SEED);gen(A,SEED+500);ch=pick()
for rd in range(2):
    bad=[i for i,(z,_) in ch.items() if z["bad"] or z["q"]<.85 or abs(z["st"])>1.2 or z["mx"]>3.6 or z["s"]<.85 or z["d"]<.72 or z["ot"]>0]
    print("redo",bad,flush=True)
    if not bad: break
    gen(bad,SEED+1000+rd*500);ch=pick()
for i,(z,H) in sorted(ch.items()):
    print(f"c{i} {C[i][0]} f0={z['h']:.0f}/{H:.0f} 화자={z['s']:.2f}/{z['d']:.2f} txt={z['q']:.2f} 튐={z['mx']:.1f} 남과={z['ot']:+.2f} bad={z['bad']}",flush=True)
    a=z["a"];b=[0]+[int(q*SR) for q in z["cu"]]+[len(a)]
    for (n,_),x,y in zip(C[i][1],b,b[1:]): sf.write(f"wav2/{n}.wav",a[x:y],SR)
print("DONE",flush=True)
