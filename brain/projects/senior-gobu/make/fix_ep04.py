# 녹음 재생 장면(g2_0)은 첫 장면 통화(a1_0)의 뒷부분을 그대로 쓴다: 같은 통화이고 "가방"이 더 또렷하다
import soundfile as sf,numpy as np,librosa,subprocess as S
from faster_whisper import WhisperModel as W
m=W("m/wh",compute_type="int8",cpu_threads=4)
a,sr=sf.read("wav2/a1_0.wav");x=librosa.resample(a.astype("float32"),orig_sr=sr,target_sr=16000)
w=[w for s in m.transcribe(x,language="ko",word_timestamps=True)[0] for w in s.words];print([(q.word,round(q.start,2)) for q in w])
t=[q.start for q in w if "가방" in q.word][0];p=[q.end for q in w if q.end<=t+.05][-1]
e=librosa.feature.rms(y=a,frame_length=960,hop_length=240)[0];i0,i1=int(max(0,min(p,t)-.3)*sr/240),int((t+.1)*sr/240);c=(i0+int(np.argmin(e[i0:i1])))*240
b=a[c:].copy();f=int(.02*sr);b[:f]*=np.linspace(0,1,f);sf.write("wav2raw/g2_0.wav",b,sr)
S.run(["ffmpeg","-y","-v","error","-i","wav2raw/g2_0.wav","-af","highpass=f=380,highpass=f=380,lowpass=f=3300,lowpass=f=3300,acompressor=threshold=-22dB:ratio=4:attack=5:release=80,volume=1.6,alimiter=limit=0.9","-ar","24000","wav2/g2_0.wav"],check=True)
for k in("g2_0","j2_0"):
    for p in(None,"무서운 애네, 걔."):
        x=librosa.load(f"wav2/{k}.wav",sr=16000)[0];print(k,round(len(x)/16000,1),"".join(s.text for s in m.transcribe(x,language="ko",initial_prompt=p)[0]))
