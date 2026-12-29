# 같은 화자 유지용 음성 생성: 문단을 한 번에 읽힌 뒤 줄 단위로 자른다
# 기준: 음색 유사도 0.975 이상, 문단 음높이 200Hz 근처. 벗어나면 다시 만들고 남은 차이는 최대 1.5반음만 보정
import torch,time,os,re,sys,difflib,subprocess,json,numpy as np,soundfile as sf,librosa
from qwen_tts import Qwen3TTSModel as M
from faster_whisper import WhisperModel as W
from spk import enc,f0
from story import B
SR=24000;TG=200.;torch.set_num_threads(4)
nz=lambda s:"".join(re.findall("[가-힣0-9]",s))
D={"0":"영","1":"일","2":"이","3":"삼","4":"사","5":"오","6":"육","7":"칠","8":"팔","9":"구"}
L=[(f"{b[0]}_{i}",re.sub(r"삐[삐비빅,. ]*빅\.?","",x.rstrip("/")).strip().replace("공일일사","공, 일, 일, 사")) for b in B for i,x in enumerate(b[2])]
L=[l for l in L if nz(l[1])]
C=[];c=[]
for l in L:
    if c and sum(len(x[1]) for x in c)+len(l[1])>120: C.append(c);c=[]
    c.append(l)
if len(c)==1 and C: C[-1]+=c
else: C.append(c)
os.makedirs("wav2",exist_ok=True);os.makedirs("chunk",exist_ok=True)
if len(sys.argv)>1: ids=[int(q) for q in sys.argv[1:]]
else: ids=list(range(len(C)))
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16);w_=W("m/wh",compute_type="int8",cpu_threads=4)
T="육 년을 누른 번호였습니다. 그날, 아들네 비밀번호가 바뀌어 있었어요. 저는 올해 예순여덟, 순자라고 합니다. 수요일마다 아들네 집에 반찬을 넣어줬어요."
r=librosa.load("ref/r0.wav",sr=SR)[0];R=enc(m,r);P=m.create_voice_clone_prompt(ref_audio="ref/r0.wav",ref_text=T)
MUST=json.load(open("must.json")) if os.path.exists("must.json") else {}
SEED=int(os.environ.get("SEED",500));N=int(os.environ.get("ROUNDS",4))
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
        g+=len(nz(x)); lo=[k for k in mp if k<g];hi=[k for k in mp if k>=g]
        t0=mp[max(lo)] if lo else 0; t1=mp[min(hi)] if hi else len(a)/SR
        s=max(prev+.5,t0-.35);u=max(s+.2,t1+.1); i0,i1=int(s*100),int(u*100)
        t=(i0+int(np.argmin(e[i0:i1])))/100 if i1>i0 and i0<len(e) else s
        out.append(t);prev=t
    lf=[f0(a[int(p*SR):int(q*SR)]) for p,q in zip([0]+out,out+[len(a)/SR])]
    txt="".join(w.word for w in ws);bad=[v for n,_ in c for v in [MUST.get(n)] if v and not re.search(v,txt)]
    return out,sm.ratio(),max(lf),bad
best={};todo=ids
for rd in range(N):
    if not todo: break
    nx=[]
    for k in range(0,len(todo),3):
        g=todo[k:k+3];torch.manual_seed(SEED+rd*97+g[0]);t=time.time()
        w,_=m.generate_voice_clone(text=[" ".join(x for _,x in C[i]) for i in g],language=["Korean"]*len(g),voice_clone_prompt=P*len(g),max_new_tokens=700,temperature=.6,subtalker_temperature=.6,top_p=.9)
        for i,a in zip(g,w):
            h=f0(a);s=float(enc(m,a)@R);cu,q,mx,bad=cuts(a,C[i]);st=12*np.log2(TG/h);score=abs(st)+max(0,.985-s)*100+max(0,.9-q)*30+max(0,12*np.log2(mx/h)-2.5)+5*len(bad)
            ok=abs(st)<1.6 and s>.972 and q>.8 and not bad and 12*np.log2(mx/h)<3
            print(f"r{rd} c{i} f0={h:.0f} sim={s:.3f} txt={q:.2f} {len(a)/SR:.1f}s max={mx:.0f} bad={bad} ok={ok}",flush=True)
            if i not in best or score<best[i][0]: best[i]=(score,a,cu,st)
            if not ok: nx.append(i)
        print("t",round(time.time()-t),flush=True)
    todo=nx
for i,(_,a,cu,st) in best.items():
    st=float(np.clip(st,-1.5,1.5));sf.write(f"chunk/{i}.wav",a,SR)
    z=subprocess.run(["ffmpeg","-v","error","-i",f"chunk/{i}.wav","-af",f"rubberband=pitch={2**(st/12)}:formant=preserved","-f","f32le","-ac","1","-ar",str(SR),"-"],capture_output=True,check=True).stdout
    z=np.frombuffer(z,np.float32);b=[0]+[int(q*SR) for q in cu]+[len(z)]
    for (n,_),x,y in zip(C[i],b,b[1:]): sf.write(f"wav2/{n}.wav",z[x:y],SR)
print("DONE",len(C),"left",todo,flush=True)
