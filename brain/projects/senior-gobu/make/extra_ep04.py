from PIL import Image,ImageDraw,ImageFont
t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",124)
for y,s,c in((190,"입학 선물이",(255,255,255)),(345,"380만 원?",(255,221,64))): d.text((30,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
# 통장 내역 글자 (i2): 종이 기울기에 맞춰 붙인다
import os,numpy as np
if not os.path.exists("old/i2_blank.png"): Image.open("img/i2.png").save("old/i2_blank.png")
S=2;im=Image.open("old/i2_blank.png").convert("RGB");im=im.resize((im.width*S,im.height*S),3)
Wd,Hd=1500,900;L=Image.new("RGBA",(Wd,Hd),(0,0,0,0));q=ImageDraw.Draw(L);F=ImageFont.truetype("NanumGothic-ExtraBold.ttf",62);C=(66,70,88,225)
for x,s in((90,"날짜"),(480,"받는 분"),(1210,"금액")): q.text((x,70),s,font=F,fill=(110,90,80,225),anchor="lm" if x<1200 else "rm")
for i,(d,a) in enumerate((("10월 12일","500,000"),("11월 3일","300,000"),("12월 20일","700,000"),("1월 15일","400,000"),("2월 8일","600,000"))):
    y=205+i*132;q.text((90,y),d,font=F,fill=C,anchor="lm");q.text((480,y),"딸 미란",font=F,fill=C,anchor="lm");q.text((1210,y),a,font=F,fill=C,anchor="rm")
P=[(140,265),(614,105),(852,332),(347,510)];P=[(x*S,y*S) for x,y in P];Q=[(0,0),(Wd,0),(Wd,Hd),(0,Hd)]
A=[];B=[]
for (X,Y),(u,v) in zip(P,Q): A+=[[X,Y,1,0,0,0,-u*X,-u*Y],[0,0,0,X,Y,1,-v*X,-v*Y]];B+=[u,v]
L=L.transform(im.size,Image.PERSPECTIVE,np.linalg.solve(np.array(A,float),np.array(B,float)),3);im.paste(L,(0,0),L);im.save("img/i2.png")
