import json,subprocess as S,os,sys
SH=len(sys.argv)>1;O="out/short" if SH else "out/ep";Z,Q=("2160:3840","1080x1920") if SH else ("3840:2160","1920x1080")
from concurrent.futures import ThreadPoolExecutor as T
d=json.load(open(O+".json"));C=d["cuts"];os.makedirs("out/c",exist_ok=True)
def one(a):
    k,(i,s,e)=a; f0,f1=round(s*30),round(e*30); n=f1-f0
    z=f"1+0.07*on/{n}" if k%2==0 else f"1.07-0.07*on/{n}"
    S.run(["ffmpeg","-y","-v","error","-i",f"img/{i}.png","-vf",f"scale={Z}:flags=lanczos,zoompan=z='{z}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d={n}:s={Q}:fps=30,format=yuv420p","-frames:v",str(n),"-c:v","libx264","-preset","veryfast","-crf","16","-threads","2",f"out/c/{i}.mp4"],check=True)
list(T(3).map(one,enumerate(C)))
open(O+".txt","w").write("".join(f"file 'c/{c[0]}.mp4'\n" for c in C))
S.run(f"ffmpeg -y -v error -f concat -safe 0 -i {O}.txt -i {O}.wav -vf ass={O}.ass:fontsdir=. -af loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000 -c:v libx264 -preset fast -crf 21 -c:a aac -b:a 192k -movflags +faststart -shortest {O}.mp4",shell=True,check=True)
