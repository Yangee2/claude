# 화자 일치 검사: 기준 목소리와의 음색 유사도(cos)와 음높이(Hz)
import torch,librosa,numpy as np,sys,json
from safetensors.torch import load_file
from qwen_tts import Qwen3TTSModel as M
_m=None
def enc(m,a): 
    with torch.no_grad(): v=m.model.extract_speaker_embedding(audio=a,sr=24000).float().flatten()
    return v/v.norm()
def f0(a):
    f,v,_=librosa.pyin(a,fmin=90,fmax=420,sr=24000,frame_length=2048,hop_length=480); f=f[v]; return float(np.median(f)) if len(f) else 0
if __name__=="__main__":
    from story import B
    torch.set_num_threads(2)
    m=M.from_pretrained("m/Base",device_map="cpu",dtype=torch.bfloat16)
    r=librosa.load("ref/r0.wav",sr=24000)[0]; R=enc(m,r); print("ref",round(f0(r)),"half",round(float(enc(m,r[:len(r)//2])@enc(m,r[len(r)//2:])),3))
    o=[]
    for b in B:
        for i,x in enumerate(b[2]):
            a=librosa.load(f"wav2/{b[0]}_{i}.wav",sr=24000)[0]; o.append((round(float(enc(m,a)@R),3),round(f0(a)),round(len(a)/24000,1),f"{b[0]}_{i}",x[:22]))
    s=[q[0] for q in o];h=[q[1] for q in o]
    print("sim",np.percentile(s,[0,10,50,90,100]),"f0",np.percentile(h,[0,10,50,90,100]))
    for q in o: print(*q)
