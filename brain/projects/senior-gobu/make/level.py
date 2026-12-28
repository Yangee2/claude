# 줄 단위 음높이 정리: 중앙값에서 1.5반음 넘게 벗어난 줄은 넘은 만큼만(최대 3반음) 되돌린다
import librosa,numpy as np,soundfile as sf,subprocess as S,sys
from spk import f0
from story import B
n=[f"{b[0]}_{i}" for b in B for i,x in enumerate(b[2]) if not x.startswith("삐,")]
A={k:librosa.load(f"wav2/{k}.wav",sr=24000)[0] for k in n};H={k:f0(a) for k,a in A.items()};md=np.median(list(H.values()))
for k in n:
    d=12*np.log2(H[k]/md)
    if abs(d)>1.5:
        s=-np.sign(d)*min(abs(d)-1.5,3)
        r=S.run(["ffmpeg","-v","error","-i",f"wav2/{k}.wav","-af",f"rubberband=pitch={2**(s/12)}:formant=preserved","-f","f32le","-ac","1","-ar","24000","-"],capture_output=True,check=True).stdout
        a=np.frombuffer(r,np.float32);sf.write(f"wav2/{k}.wav",a,24000);h=f0(a);print(k,round(H[k]),"->",round(h));H[k]=h
h=np.array([H[k] for k in n]);j=np.abs(12*np.log2(h[1:]/h[:-1]));print("median",md,"range",h.min().round(),h.max().round(),"jump mean",j.mean().round(2),"max",j.max().round(2),">3:",(j>3).sum())
