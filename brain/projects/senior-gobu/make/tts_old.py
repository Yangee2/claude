import torch,time,soundfile as sf,os,numpy as np
from qwen_tts import Qwen3TTSModel as M
from story import B
torch.set_num_threads(4)
m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16)
T="육 년을 누른 번호였습니다. 그날, 아들네 비밀번호가 바뀌어 있었어요. 저는 올해 예순여덟, 순자라고 합니다. 수요일마다 아들네 집에 반찬을 넣어줬어요."
P=m.create_voice_clone_prompt(ref_audio="ref/r0.wav",ref_text=T)
J=[(f"wav/{b[0]}_{i}.wav",x.rstrip("/")) for b in B for i,x in enumerate(b[2])]
J=[j for j in J if not os.path.exists(j[0])]
J.sort(key=lambda j:len(j[1]))
for k in range(0,len(J),4):
    c=J[k:k+4];torch.manual_seed(100+k);t=time.time()
    w,sr=m.generate_voice_clone(text=[x for _,x in c],language=["Korean"]*len(c),voice_clone_prompt=P*len(c) if isinstance(P,list) else P,max_new_tokens=400)
    for (f,x),a in zip(c,w): sf.write(f,a,sr)
    print(k,round(sum(len(a) for a in w)/sr,1),round(time.time()-t),flush=True)
print("DONE")
