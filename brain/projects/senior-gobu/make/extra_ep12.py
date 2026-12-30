import os,numpy as np
from PIL import Image,ImageDraw,ImageFont
t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",150)
for y,s,c in((170,"휴가를 또",(255,255,255)),(360,"시댁으로?",(255,221,64))): d.text((44,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
# g4: 종이 세 장에 손글씨
if not os.path.exists("old/g4_raw.png"): Image.open("img/g4.png").save("old/g4_raw.png")
im=Image.open("old/g4_raw.png").convert("RGB").resize((2048,1152),3)
Q=[[(x*2,y*2) for x,y in q] for q in __import__("json").load(open("g4.json"))]
W,H=600,800
for q,s,z,r in zip(Q,("바다","바다","운전은,\n내가"),(270,250,200),(-5,4,-3)):
    L=Image.new("RGBA",(W,H),(0,0,0,0));ImageDraw.Draw(L).multiline_text((W/2,H/2),s,font=ImageFont.truetype("NanumPenScript-Regular.ttf",z),fill=(48,50,66,235),anchor="mm",align="center",stroke_width=2,stroke_fill=(48,50,66,235));L=L.rotate(r,3)
    A=[];b=[]
    for (X,Y),(u,v) in zip(q,((0,0),(W,0),(W,H),(0,H))): A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]];b+=[u,v]
    L=L.transform(im.size,Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(b,float)),3);im.paste(L,(0,0),L)
im.save("img/g4.png")
# c5: 남는 꼬리표·끈 지우기, ve: 얼굴 덮은 부채를 온전한 동그라미로, e2: 소매 잘라내기
from PIL import ImageFilter
import math
c=Image.open("old/c5_v2.png").convert("RGB")
def patch(poly,dx,dy,b=2):
    global c
    m=Image.new("L",c.size,0);ImageDraw.Draw(m).polygon(poly,fill=255);m=m.filter(ImageFilter.GaussianBlur(b))
    s=c.transform(c.size,Image.AFFINE,(1,0,dx,0,1,dy));c=Image.composite(s,c,m)
patch([(508,292),(572,244),(590,246),(589,262),(575,285),(565,305),(556,334),(540,326)],420,0)
patch([(700,210),(744,212),(744,242),(700,240)],-46,8)
patch([(812,408),(846,398),(850,392),(915,418),(970,418),(970,456),(870,456),(828,434)],0,72)
patch([(803,380),(818,380),(822,398),(806,402)],-24,8,1)
patch([(803,402),(822,398),(834,404),(834,424),(808,418)],30,40,1)
patch([(772,452),(820,430),(836,480),(820,504),(774,462)],70,40)
c.save("img/c5.png")
v=Image.open("old/ve_v2.png").convert("RGB");Z=4;w=v.resize((v.width*Z,v.height*Z),3);L=Image.new("RGBA",w.size,(0,0,0,0));d=ImageDraw.Draw(L);cx,cy,r=151*Z,541*Z,55*Z
o=(92,72,52,255)
d.line((cx+r*.6,cy+r*.75,cx+r*1.05,cy+r*1.35),fill=o,width=9*Z);d.line((cx+r*.6,cy+r*.75,cx+r*1.04,cy+r*1.33),fill=(190,148,98,255),width=7*Z)
d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(246,236,206,255),outline=o,width=5)
for k in range(36):
    a=k*math.pi/18;d.line((cx,cy,cx+math.cos(a)*(r-5),cy+math.sin(a)*(r-5)),fill=(204,184,142,255),width=4)
d.ellipse((cx-9,cy-9,cx+9,cy+9),fill=(150,116,78,255))
w.paste(L,(0,0),L);w.resize(v.size,1).save("img/ve.png")
if not os.path.exists("old/e2_raw.png"): Image.open("img/e2.png").save("old/e2_raw.png")
Image.open("old/e2_raw.png").convert("RGB").crop((14,60,846,528)).resize((1536,864),3).save("img/e2.png")
