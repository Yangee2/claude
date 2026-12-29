# 녹음 재생 줄을 전화기 소리로: 원본은 wav2raw 에 남긴다 (tts3.py, level3.py 를 새로 돌린 뒤 한 번만 실행)
import subprocess as S,shutil,os
from story import PHONE
os.makedirs("wav2raw",exist_ok=True)
for k in PHONE:
    shutil.copy(f"wav2/{k}.wav",f"wav2raw/{k}.wav")
    S.run(["ffmpeg","-y","-v","error","-i",f"wav2raw/{k}.wav","-af","highpass=f=380,highpass=f=380,lowpass=f=3300,lowpass=f=3300,acompressor=threshold=-22dB:ratio=4:attack=5:release=80,volume=1.6,alimiter=limit=0.9","-ar","24000",f"wav2/{k}.wav"],check=True)
print("phone",len(PHONE))
