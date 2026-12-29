import torch,soundfile as sf,librosa,numpy as np,json,gc
from qwen_tts import Qwen3TTSModel as M
from spk import f0
from sv import sv
TG_="얘야, 거기 좀 앉아 봐라. 내가 할 말이 있다. 우리 집안 일인데, 네가 좀 알아둬야 하지 않겠니. 나는 평생 이렇게 살았다."
TD="그날 저는, 처음으로 제 이야기를 했습니다. 어머니, 이거 못 들으셨어요? 저는 화를 내지 않았어요. 대신, 하나만 물었습니다."
D={"g1":(TG_,"Korean grandmother aged 68. Low, husky, aged voice with a slightly rough, dry texture. Slow and firm, unhurried, like an old mother-in-law speaking at home. Steady tone."),
"g2":(TG_,"Old Korean woman in her late sixties, deep raspy elderly female voice, low pitch, weathered, a little hoarse, speaks slowly and plainly."),
"g3":(TG_,"60대 후반 한국 할머니. 낮고 걸걸하며 세월이 묻은 목소리. 천천히, 무뚝뚝하게 말한다."),
"d1":(TD,"Young Korean woman aged 30. Bright, clear, smooth youthful voice, higher pitch, light and clean timbre. Calm even narration, clear diction."),
"d2":(TD,"30대 초반 한국 여성. 맑고 또렷하며 젊은 목소리, 약간 높은 음. 차분하고 고르게 이야기한다."),
"d3":(TD,"Korean woman, 32 years old, soft airy young voice, medium-high pitch, gentle modern Seoul accent, audiobook narrator, consistent tone.")}
m=M.from_pretrained("m/VoiceDesign",device_map="cpu",dtype=torch.bfloat16)
for q in(["g1","g2","g3"],["d1","d2","d3"]):
    torch.manual_seed(77);a,sr=m.generate_voice_design(text=[D[k][0] for k in q],language=["Korean"]*3,instruct=[D[k][1] for k in q],temperature=.8,subtalker_temperature=.8,max_new_tokens=350)
    for k,x in zip(q,a): sf.write(f"ref/{k}.wav",x,sr);print("ref",k,round(len(x)/sr,1),round(f0(x)),flush=True)
del m;gc.collect()
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16);O={}
S1="그 돈 이야기를 아는 사람은 남편뿐이었습니다. 막내가 시집가는데 장롱 하나 번듯하게 못 해주면, 우리 집이 뭐가 되니."
S2="아이고, 그런 일이 있었구나. 저는 남편을 봤어요. 한마디만 해주길 바랐습니다. 너도 이 집 식구잖아."
for q in(["g1","g2","g3"],["d1","d2","d3"]):
    P=[m.create_voice_clone_prompt(ref_audio=f"ref/{k}.wav",ref_text=D[k][0])[0] for k in q]
    for n,s in enumerate((S1,S2)):
        torch.manual_seed(5+n);a,sr=m.generate_voice_clone(text=[s]*3,language=["Korean"]*3,voice_clone_prompt=P,max_new_tokens=300,temperature=.55,subtalker_temperature=.55,top_p=.9)
        for k,x in zip(q,a): sf.write(f"ref/{k}_c{n}.wav",x,sr);O[f"{k}{n}"]=(sv(x),round(f0(x)),round(float(librosa.feature.spectral_centroid(y=x,sr=sr).mean())))
R={k:sv(librosa.load(f"ref/{k}.wav",sr=24000)[0]) for k in D}
print("clone    ",list(O))
for k,v in O.items(): print("sv",k,"f0",v[1],"cent",v[2],"ref",round(float(v[0]@R[k[:2]]),2),[round(float(v[0]@w[0]),2) for w in O.values()],flush=True)
json.dump({k:v[0] for k,v in D.items()},open("ref/cast.json","w"),ensure_ascii=False)
