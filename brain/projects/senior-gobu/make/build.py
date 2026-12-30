SPEED=1.25  # 2026-12-28 사용자 요청: 목소리 1.25배속
import soundfile as sf,numpy as np,librosa,subprocess as S,os,re,json
import sys
from story import B
SH=len(sys.argv)>1;O="out/short" if SH else "out/ep"
if SH: from story import SHORT as B
from story import B as FULL
TX={f"{b[0]}_{i}":x.rstrip("/") for b in FULL for i,x in enumerate(b[2])}
SR=48000;FPS=30
RB=" rubberband " in S.run(["ffmpeg","-hide_banner","-filters"],capture_output=True,text=True).stdout
os.makedirs("out",exist_ok=True)
def load(f):
    r=S.run(["ffmpeg","-v","error","-i",f,"-af",f"aresample={SR},rubberband=tempo={SPEED}:formant=preserved" if RB else f"aresample={SR},atempo={SPEED}","-ac","1","-f","f32le","-"],capture_output=True,check=True).stdout; a=np.frombuffer(r,np.float32).copy(); a,_=librosa.effects.trim(a,top_db=38)
    r=np.sqrt(np.mean(a**2)); a=a*(0.08/r); f=int(.01*SR); a[:f]*=np.linspace(0,1,f); a[-f:]*=np.linspace(1,0,f); return a
def split(x,n=17):
    # 문장을 n자 이하로 나누되, 쉼표 뒤를 우선하고 꾸미는 말 뒤에서는 끊지 않는다
    BAD=set("꽃무늬 밭일 빨간 오고 남편 새벽 갈 잔뜩 옷 멀쩡한 옆에 받아 그냥 아침 그다음 이번 걸 아빠 하루같이 바지 구 일 그런 한마디였다는 작은방에 젖 대실 싫다는 먼저 난처한 엄마 수술하신 아픈 고작 제가 혼자 제일 아홉 상 사십 서른한 솥 큰 작은 새로운 젊은 무거운 빈 안에 보는 문 의사 이걸 아무 먹을 오늘 팔 이제 모은 임신 잘 안 못 한 두 세 네 다섯 더 제 내 그 이 저 온 딱 꼭 늘 좀 다 또 첫 할 말도 누가 어디다 수도 이런 우리 어머님 시어머니가".split())
    out=[]
    for s in re.findall(r"[^.?!]+[.?!]*",x):
        w=s.split()
        if not w: continue
        best=[(0,[])]+[(1e9,[])]*len(w)
        for j in range(1,len(w)+1):
            for i in range(j):
                l=" ".join(w[i:j])
                if len(l)>n and j-i>1: continue
                c=best[i][0]+20+(max(0,8-len(l))**2)
                if j<len(w): c+=-12 if w[j-1][-1]=="," else (25 if w[j-1] in BAD else 0)
                if c<best[j][0]: best[j]=(c,best[i][1]+[l])
        out+=best[-1][1]
    m=[]
    for l in out:
        if m and len(m[-1])+1+len(l)<=n and (len(l)<6 or len(m[-1])<6): m[-1]+=" "+l
        else: m.append(l)
    return m
A=[];subs=[];cuts=[];t=0.1 if SH else 0.6;A.append(np.zeros(int(t*SR)))
for id_,_,ls in B:
    st=0 if not cuts else t
    for i,x in enumerate(ls):
        key=x.rstrip("/") if SH else f"{id_}_{i}"; a=load(f"wav2/{key}.wav"); d=len(a)/SR; L=split(TX[key],12 if SH else 17)
        w=[len(re.findall("[가-힣]",l))+1.5*len(re.findall("[,.?!]",l)) for l in L]; u=t
        for l,q in zip(L,w): v=u+d*q/sum(w); subs.append((u,v,l)); u=v
        g=((.5 if SH else 1.0) if x.endswith("/") else (.25 if SH else .45))/SPEED
        A+= [a,np.zeros(int(g*SR))]; t+=d+g
    cuts.append((id_,st,t))
END=t+(2 if SH else 4); cuts[-1]=(cuts[-1][0],cuts[-1][1],END); A.append(np.zeros(int(4.5*SR)))
v=np.concatenate(A)[:int(END*SR)]; sf.write(O+".voice.wav",v,SR)
# 직접 합성한 잔잔한 배경음 (저작권 없음): 부드러운 피아노풍 분산화음
rng=np.random.default_rng(3); n=len(v); m=np.zeros(n+SR*8)
CH=[[57,64,69,72],[53,60,65,69],[48,55,60,64],[55,62,67,71]]; bt=1.5; k=0
while k*bt*SR<n:
    c=CH[(k//8)%4]; o=[0,2,1,3,2,1,3,2][k%8]; f=440*2**((c[o]-69)/12)*(1 if k%8 else .5)
    if k%8==0 or rng.random()<.72:
        q=np.arange(int(6*SR))/SR; s=sum(np.sin(2*np.pi*f*h*q)*np.exp(-q*(.7+.6*h))/h**2.2 for h in(1,2,3,4))*np.minimum(1,q/.012)
        p=int((k*bt+rng.uniform(0,.03))*SR); m[p:p+len(s)]+=s[:len(m)-p]*rng.uniform(.6,1)
    k+=1
for dl,g in((.23,.35),(.41,.25),(.67,.18)): z=int(dl*SR); m[z:]+=g*m[:-z]
m=m[:n]; m*=0.0095/np.sqrt(np.mean(m**2)); e=3*SR; m[:e]*=np.linspace(0,1,e); m[-e:]*=np.linspace(1,0,e)
sf.write(O+".wav",v+m,SR)
def ts(x): return f"{int(x//3600)}:{int(x%3600//60):02d}:{x%60:05.2f}"
h="""[Script Info]
PlayResX: 1920
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: S,NanumGothic,96,&H00FFFFFF,&H0,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,7,2,2,60,60,70,1
Style: N,NanumGothic,44,&H00FFFFFF,&H0,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,7,50,50,40,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
ev=f"Dialogue: 0,{ts(0)},{ts(8)},N,,0,0,0,,창작 이야기 · AI 음성과 그림\n"
for a,b,l in subs: ev+=f"Dialogue: 0,{ts(a)},{ts(b)},S,,0,0,0,,{l.rstrip('.').rstrip(',')}\n"
if SH:
    h=h.replace("PlayResX: 1920","PlayResX: 1080").replace("PlayResY: 1080","PlayResY: 1920").replace(",96,",",122,").replace("2,60,60,70,1","2,40,40,520,1")
    ev+=f"Dialogue: 1,{ts(t)},{ts(END)},S,,0,0,0,,본편에서 이어집니다\n"
open(O+".ass","w").write(h+ev)
json.dump({"cuts":cuts,"subs":subs,"end":END},open(O+".json","w"),ensure_ascii=False)
print("sec",END,"subs",len(subs),"max",max(len(l) for *_,l in subs),"cuts",min(b-a for _,a,b in cuts),max(b-a for _,a,b in cuts))
