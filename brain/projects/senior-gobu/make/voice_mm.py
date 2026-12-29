# 친정어머니(60대) 목소리: 후보 3개 중 시어머니·며느리·시누이와 가장 다르고 복제가 안정적인 것을 자동 선택
import torch,soundfile as sf,librosa,json,gc,shutil
from qwen_tts import Qwen3TTSModel as M
from spk import f0
from sv import sv
T="아이고, 우리 딸 왔니. 밥은 먹고 다니는 거야? 엄마는 괜찮아. 아무 걱정 하지 말고, 어서 들어와서 앉아."
D=["Korean mother aged 66. Soft, warm, gentle elderly voice, slightly breathy and tender, medium pitch, slow and affectionate, humble countryside mother.",
"60대 중반 한국 어머니. 부드럽고 따뜻하며 정이 많은 목소리, 살짝 떨리고 숨이 섞임, 중간 높이, 천천히 다정하게 말한다.",
"Elderly Korean woman, 65 years old, thin, light, kind voice with a little age tremble, quiet and shy, speaks slowly to her daughter."]
m=M.from_pretrained("m/VoiceDesign",device_map="cpu",dtype=torch.bfloat16);torch.manual_seed(66)
a,sr=m.generate_voice_design(text=[T]*3,language=["Korean"]*3,instruct=D,temperature=.8,subtalker_temperature=.8,max_new_tokens=350)
for i,x in enumerate(a): sf.write(f"ref/mm{i}.wav",x,sr)
del m;gc.collect()
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16)
P=[m.create_voice_clone_prompt(ref_audio=f"ref/mm{i}.wav",ref_text=T)[0] for i in range(3)]
S=["어, 너 왔니. 그냥, 동네 잔치가 있어서 그래. 내가 좋아서 하는 거야. 너는 신경 쓰지 말고, 밥부터 먹어.","네가 그 집에서, 대접받고 살았으면 해서. 내가 말을 했으면, 네가 이렇게 안 됐을 텐데."]
C=[]
for n,s in enumerate(S):
    torch.manual_seed(9+n);C.append(m.generate_voice_clone(text=[s]*3,language=["Korean"]*3,voice_clone_prompt=P,max_new_tokens=300,temperature=.55,subtalker_temperature=.55,top_p=.9)[0])
o=[sv(librosa.load(f"ref/voice_{k}.wav",sr=24000)[0]) for k in("gm","dl","si")];best=None
for i in range(3):
    r=sv(a[i]);c=[sv(C[n][i]) for n in(0,1)];st=min(float(c[0]@c[1]),float(r@c[0]),float(r@c[1]));df=max(float(c[n]@q) for n in(0,1) for q in o);h=f0(C[0][i])
    sc=st-df-(0.3 if not 150<=h<=235 else 0);print(i,"f0",round(h),"안정",round(st,2),"다른 배역과",round(df,2),"점수",round(sc,2),flush=True)
    if best is None or sc>best[0]: best=(sc,i)
i=best[1];sf.write("ref/voice_mm.wav",C[0][i],sr);v=json.load(open("../v4/voices.json"));v["mm"]={"name":"친정어머니 60대","ref":"ref/voice_mm.wav","text":S[0]}
json.dump(v,open("voices.json","w"),ensure_ascii=False,indent=1);print("DONE",i)
