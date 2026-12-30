# 발음이 뭉개진 줄만 다시 읽힌다: python reline.py  (R: 줄 id → 읽을 글)
import shutil,os
src=open("tts3.py").read().split("A=list(K);gen")[0]
R={"a5_1":"점심에는, 반닐 도와주시는 분들까지, 열 사람 밥을 차렸습니다.","b1_0":"수영복은, 해마다 그대로, 가방에 담겨 돌아왔습니다.","g1_1":"얼굴은, 까맣게 타고, 꽃무늬 고무줄 바지를 입고요."}
src=src.replace("C=[]\nfor v in VO:","C=[]\nL=[(k,R[k]) for k,_ in L if k in R]\nfor v in VO:",1);exec(src)
for sd in (7000,7500,8000,8500): gen(list(K),sd)
os.makedirs("wavold",exist_ok=True)
for i in K:
    for j,(n,x) in enumerate(C[i][1]):
        best=None
        for q,z in enumerate(K[i]):
            b=[0]+[int(u*SR) for u in z["cu"]]+[len(z["a"])];a=z["a"][b[j]:b[j+1]];h=f0(a)
            t="".join(s.text for s in w_.transcribe(librosa.resample(a,orig_sr=SR,target_sr=16000),language="ko",beam_size=5)[0]);r=difflib.SequenceMatcher(None,nz(x),nz(t)).ratio()
            st=abs(12*np.log2(h/203));own=float(z["e"]@OT[C[i][0]]);sc=r*10-max(0,st-1)*2+own;print(n,q,round(r,2),round(h),round(own,2),round(len(a)/SR,1),t,flush=True);sf.write(f"chunk/{n}_{q}.wav",a,SR)
            if best is None or sc>best[0]: best=(sc,a,q)
        if not os.path.exists(f"wavold/{n}.wav"): shutil.copy(f"wav2/{n}.wav",f"wavold/{n}.wav")
        sf.write(f"wav2/{n}.wav",best[1],SR);print("pick",n,best[2],flush=True)
