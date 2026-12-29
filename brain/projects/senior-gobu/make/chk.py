import librosa,re,difflib
from faster_whisper import WhisperModel as W
from story import B
m=W("m/wh",compute_type="int8",cpu_threads=2); n=lambda s:"".join(re.findall("[가-힣0-9]",s))
for b in B:
  for i,x in enumerate(b[2]):
    a,_=librosa.load(f"wav2/{b[0]}_{i}.wav",sr=16000)
    s="".join(q.text for q in m.transcribe(a,language="ko",beam_size=1)[0]); r=difflib.SequenceMatcher(None,n(x),n(s)).ratio()
    c=len(n(x))/(len(a)/16000)
    print(f"{b[0]}_{i} {r:.2f} {len(a)/16000:.1f}s {c:.1f}/s",(x+" => "+s) if r<.88 or c<2.5 or c>7 else "",flush=True)
