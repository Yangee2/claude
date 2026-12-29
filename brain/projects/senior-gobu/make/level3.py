# 배역별로 줄 음높이를 정리: 그 배역 중앙값에서 1.3반음 넘게 벗어난 만큼만 되돌린다
import librosa,numpy as np,soundfile as sf,subprocess as S
from spk import f0
import story;from story import B
R=getattr(story,"ROLE",{});G={}
for b in B:
    for i,x in enumerate(b[2]):
        if not x.startswith("삐,"): G.setdefault(R.get(f"{b[0]}_{i}",story.NARR),[]).append(f"{b[0]}_{i}")
for v,n in G.items():
    H={k:f0(librosa.load(f"wav2/{k}.wav",sr=24000)[0]) for k in n};md=np.median(list(H.values()))
    for k in n:
        d=12*np.log2(H[k]/md) if H[k] else 0
        if abs(d)>1.3:
            s=-np.sign(d)*min(abs(d)-1.3,3)
            r=S.run(["ffmpeg","-v","error","-i",f"wav2/{k}.wav","-af",f"rubberband=pitch={2**(s/12)}:formant=preserved","-f","f32le","-ac","1","-ar","24000","-"],capture_output=True,check=True).stdout
            a=np.frombuffer(r,np.float32);sf.write(f"wav2/{k}.wav",a,24000);H[k]=f0(a)
    h=np.array([H[k] for k in n]);print(v,len(n),"줄 중앙",round(md),"범위",h.min().round(),h.max().round())
