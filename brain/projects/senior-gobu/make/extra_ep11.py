import os,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
def keep(i):
    if not os.path.exists(f"old/{i}_raw.png"): Image.open(f"img/{i}.png").save(f"old/{i}_raw.png")
    return Image.open(f"old/{i}_raw.png").convert("RGB")
# d2: 옛 사진. 오른쪽 여자는 외투와 팔만 남기고 자른다
a=np.asarray(keep("d2")).astype(float);L=a[14:566,20:494].copy();R=a[14:566,516:836].copy();sh=56
R=np.vstack([R[sh:],R[508:536][::-1],R[508:536]]);w=60
R*= (L[:200,-40:].mean((0,1))/R[:140,:40].mean((0,1)))
q=np.linspace(0,1,w)[None,:,None];J=np.hstack([L[:,:-w],L[:,-w:]*(1-q)+R[:,:w]*q,R[:,w:]])
J=Image.fromarray(np.clip(J,0,255).astype("uint8"));h=1000;J=J.resize((int(J.width*h/J.height),h),3)
B=Image.new("RGB",(2048,1152),(122,98,76));B=Image.blend(B,Image.effect_noise((2048,1152),30).convert("RGB"),.08);s=Image.new("L",B.size,0);x=(2048-J.width)//2;y=76
ImageDraw.Draw(s).rectangle((x-26,y-26,x+J.width+44,y+h+44),fill=150);B.paste((40,28,20),(0,0),s.filter(ImageFilter.GaussianBlur(16)))
ImageDraw.Draw(B).rectangle((x-28,y-28,x+J.width+28,y+h+28),fill=(240,231,212));B.paste(J,(x,y));B.save("img/d2.png")
# c1: 거실 사진을 f2 장면의 사진과 같은 것으로 바꾼다
def warp(im,quad,W,H):
    A=[];b=[]
    for (X,Y),(u,v) in zip(quad,((0,0),(W,0),(W,H),(0,H))): A+=[[u,v,1,0,0,0,-X*u,-X*v],[0,0,0,u,v,1,-Y*u,-Y*v]];b+=[X,Y]
    return im.transform((W,H),Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(b,float)),3)
P=warp(Image.open("img/f2.png").convert("RGB"),((191,31),(608,52),(612,382),(198,403)),760,640)
p=np.asarray(P).copy();p[:,676:]=p[:,:84][:,::-1];p[557:,380:]=p[557:,:380][:,::-1];P=Image.fromarray(p)  # 액자에 걸친 손 지우기: 왼쪽 틀을 뒤집어 덮는다
c=np.asarray(keep("c1")).astype(float);x0,x1,y0,y1=262,768,20,350
g=np.linspace(0,1,x1-x0)[None,:,None];l=c[y0:y1,x0-14:x0].mean((0,1));r=c[y0:y1,x1:x1+14].mean((0,1));f=l*(1-g)+r*g
n=np.random.default_rng(1).normal(0,1.2,(y1-y0,x1-x0,1));m=Image.new("L",(1024,576),0);ImageDraw.Draw(m).rectangle((x0+8,y0+8,x1-8,y1-8),fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(6)))[...,None]/255.
F=c.copy();F[y0:y1,x0:x1]=f+n;c=Image.fromarray(np.clip(c*(1-m)+F*m,0,255).astype("uint8")).resize((2048,1152),3)
s=Image.new("L",c.size,0);X=1016-380;Y=26;ImageDraw.Draw(s).rectangle((X+8,Y+12,X+772,Y+656),fill=110);c.paste((90,70,55),(0,0),s.filter(ImageFilter.GaussianBlur(9)));c.paste(P,(X,Y));c.save("img/c1.png")
if os.path.exists("img/t1.png"):
    t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",140)
    for y,z,k in((180,"며느리는",(255,255,255)),(360,"빠져라",(255,221,64))): d.text((40,y),z,font=G,fill=k,stroke_width=12,stroke_fill=(20,16,20))
    t.save("out/thumb.png")
