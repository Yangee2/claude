import os,numpy as np
from PIL import Image,ImageDraw,ImageFont
if os.path.exists("img/t1.png"):
    t=Image.open("img/t1.png").convert("RGB").crop((224,126,1024,576)).resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",112)
    for y,s,c in((150,"어머니,",(255,255,255)),(300,"그만 오세요",(255,221,64))): d.text((28,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
    t.save("out/thumb.png")
# 통장 내역 (d4: 날짜·금액만, d6: '할머니 월급'까지 보이는 확대)
for i in("d4","d6"):
    if not os.path.exists(f"old/{i}_blank.png"): Image.open(f"img/{i}.png").save(f"old/{i}_blank.png")
S=4;W,H=1000,1150;C=(66,70,88,230);F=ImageFont.truetype("NanumGothic-ExtraBold.ttf",74)
def page(im,quad,months,label):
    L=Image.new("RGBA",(W,H),(0,0,0,0));q=ImageDraw.Draw(L)
    for k,m in enumerate(months):
        y=170+k*185;q.text((70,y),f"{m}월 25일",font=F,fill=C,anchor="lm");q.text((930,y),"800,000",font=F,fill=C,anchor="rm")
        if label: q.text((930,y+78),"할머니 월급",font=ImageFont.truetype("NanumGothic-ExtraBold.ttf",60),fill=(176,70,50,235),anchor="rm")
        q.line((60,y+(118 if label else 92),940,y+(118 if label else 92)),fill=(150,150,160,110),width=3)
    A=[];B=[]
    for (X,Y),(u,v) in zip(quad,((0,0),(W,0),(W,H),(0,H))): X*=S;Y*=S;A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]];B+=[u,v]
    L=L.transform(im.size,Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(B,float)),3);im.paste(L,(0,0),L)
def blue(im):  # 갈색 표지를 앞 장면의 하늘색 통장에 맞춘다
    a=np.asarray(im).astype(float);m=Image.new("L",im.size,0);ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in((262,164),(771,160),(803,471),(233,471))],fill=255)
    p=Image.new("L",im.size,0);ImageDraw.Draw(p).polygon([(x*S,y*S) for x,y in((281,150),(515,163),(754,150),(790,461),(515,460),(247,454))],fill=255)
    k=((np.asarray(m)>0)&(np.asarray(p)==0)&((a.max(2)-a.min(2))/(a.max(2)+1)>.18))[...,None];g=a.mean(2,keepdims=True)
    return Image.fromarray(np.where(k,np.clip(g*np.array([.95,1.45,1.6])+25,0,255),a).astype("uint8"))
for i,lab in(("d4",0),("d6",1)):
    im=Image.open("old/d4_blank.png").convert("RGB");im=im.resize((im.width*S,im.height*S),3);im=blue(im)
    page(im,[(282,152),(514,152),(514,448),(250,448)],(3,4,5,6,7),lab);page(im,[(518,152),(752,152),(786,448),(518,448)],(8,9,10,11,12),lab)
    if lab: im=im.crop((236*S,146*S,802*S,(146+318)*S)).resize((2048,1152),3)
    else: im=im.resize((2048,1152),3)
    im.save(f"img/{i}.png")
