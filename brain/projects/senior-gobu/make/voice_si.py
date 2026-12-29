# 시누이(40대) 목소리: 후보 3개를 만들고, 며느리·시어머니와 가장 다르면서 복제가 안정적인 것을 자동 선택
import torch,soundfile as sf,librosa,json,gc
from qwen_tts import Qwen3TTSModel as M
from spk import f0
from sv import sv
T="아니, 내가 뭐 큰 걸 바랐니? 가족끼리 그 정도는 해줄 수 있잖아. 너는 꼭 사람을 이상하게 만들더라. 됐어, 끊어."
D=["Korean woman aged 43. Sharp, nasal, haughty voice, medium pitch, crisp fast speech, slightly irritated and demanding, bright hard timbre.",
"40대 초반 한국 여성. 콧소리가 섞인 날카롭고 거만한 목소리, 중간 높이, 또박또박 쏘아붙이듯 말한다.",
"Korean woman in her forties, firm mature chest voice with a sarcastic edge, confident, bossy older sister, clear diction."]
m=M.from_pretrained("m/VoiceDesign",device_map="cpu",dtype=torch.bfloat16);torch.manual_seed(43)
a,sr=m.generate_voice_design(text=[T]*3,language=["Korean"]*3,instruct=D,temperature=.8,subtalker_temperature=.8,max_new_tokens=300)
for i,x in enumerate(a): sf.write(f"ref/si{i}.wav",x,sr)
del m;gc.collect()
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16)
P=[m.create_voice_clone_prompt(ref_audio=f"ref/si{i}.wav",ref_text=T)[0] for i in range(3)]
S=["우리 냉장고 바꿀 때 됐는데, 절반만 보태. 이번 휴가, 숙소는 너희가 잡아줘. 그 정도는 할 수 있잖아.","입학식 날 엄마가 초라하면, 애가 기죽어. 그러니까 이게 애 선물이지. 너, 후회하지 마라."]
C=[]
for n,s in enumerate(S):
    torch.manual_seed(9+n);C.append(m.generate_voice_clone(text=[s]*3,language=["Korean"]*3,voice_clone_prompt=P,max_new_tokens=300,temperature=.55,subtalker_temperature=.55,top_p=.9)[0])
o=[sv(librosa.load(f"ref/voice_{k}.wav",sr=24000)[0]) for k in("gm","dl")];best=None
for i in range(3):
    r=sv(a[i]);c=[sv(C[n][i]) for n in(0,1)];st=min(float(c[0]@c[1]),float(r@c[0]),float(r@c[1]));df=max(float(c[n]@q) for n in(0,1) for q in o);h=f0(C[0][i])
    sc=st-df-(0.3 if not 170<=h<=270 else 0);print(i,"f0",round(h),"안정",round(st,2),"다른 배역과",round(df,2),"점수",round(sc,2),flush=True)
    if best is None or sc>best[0]: best=(sc,i)
i=best[1];sf.write("ref/voice_si.wav",C[0][i],sr);v=json.load(open("voices_base.json"));v["si"]={"name":"시누이 40대","ref":"ref/voice_si.wav","text":S[0]}
json.dump(v,open("voices.json","w"),ensure_ascii=False,indent=1);print("DONE",i)
