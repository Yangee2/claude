# 새 배역 목소리 고르기: 설계 후보 6개를 직접 기준으로 복제해 보고, 복제한 줄이 다른 배역과 가장 뚜렷이 갈리는 후보를 고른다
# 사용: python voice_pick.py 배역설정.json   (설정: role,name,text,designs,lines,others,f0,seed)
import torch,soundfile as sf,json,gc,sys,os,numpy as np,librosa
from qwen_tts import Qwen3TTSModel as M
sys.path.insert(0,os.getcwd())
from spk import f0
from sv import sv
q=json.load(open(sys.argv[1]));R=q["role"];T=q["text"];D=q["designs"];S=q["lines"];N=len(D);torch.set_num_threads(4)
m=M.from_pretrained("m/VoiceDesign",device_map="cpu",dtype=torch.bfloat16);a=[]
for k in range(0,N,3):
    torch.manual_seed(q["seed"]+k);d=D[k:k+3];w,sr=m.generate_voice_design(text=[T]*len(d),language=["Korean"]*len(d),instruct=d,temperature=.8,subtalker_temperature=.8,max_new_tokens=350);a+=list(w)
for i,x in enumerate(a): sf.write(f"ref/{R}_d{i}.wav",x,sr)
del m;gc.collect()
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16)
P=[m.create_voice_clone_prompt(ref_audio=f"ref/{R}_d{i}.wav",ref_text=T)[0] for i in range(N)];C=[[] for _ in D]
for n,s in enumerate(S):
    for k in range(0,N,3):
        torch.manual_seed(90+n);g=P[k:k+3]
        for i,x in enumerate(m.generate_voice_clone(text=[s]*len(g),language=["Korean"]*len(g),voice_clone_prompt=g,max_new_tokens=300,temperature=.55,subtalker_temperature=.55,top_p=.9)[0]): C[k+i].append(x)
o=[];hs=[]
for k in q["others"]: x=librosa.load(f"ref/voice_{k}.wav",sr=24000)[0];o.append(sv(x));hs.append(f0(x))
best=None
for i in range(N):
    r=sv(a[i]);c=[sv(x) for x in C[i]];h=float(np.median([f0(x) for x in C[i]]));own=min(float(x@r) for x in c);oth=max(float(x@y) for x in c for y in o)
    dp=min(abs(12*np.log2(h/x)) for x in hs);lo,hi=q["f0"];sc=min(float(x@r)-max(float(x@y) for y in o) for x in c)+.04*min(dp,3)-(0 if lo<=h<=hi else .3)
    print(i,"f0",round(h),"자기",round(own,2),"다른 배역",round(oth,2),"음높이차",round(dp,1),"점수",round(sc,2),flush=True)
    if best is None or sc>best[0]: best=(sc,i)
i=best[1];sf.write(f"ref/voice_{R}.wav",a[i],sr);v=json.load(open(q["base"]));v[R]={"name":q["name"],"ref":f"ref/voice_{R}.wav","text":T}
json.dump(v,open("voices.json","w"),ensure_ascii=False,indent=1);print("DONE",i,round(best[0],2))
