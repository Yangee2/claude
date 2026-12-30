from PIL import Image,ImageDraw,ImageFont,ImageFilter
import os,random
t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",124)
for y,s,c in((190,"내 앞치마를",(255,255,255)),(350,"왜 입었어?",(255,221,64))): d.text((40,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
# 앞치마 이름 수놓기: 손글씨체 + 실 무늬 (b2, g1)
def sew(i,items,rot):
    b=f"old/{i}_blank.png"
    if not os.path.exists(b): Image.open(f"img/{i}.png").save(b)
    im=Image.open(b).convert("RGB");S=4
    for s,(x,y),z,c in items:
        F=ImageFont.truetype("NanumPenScript-Regular.ttf",z*S);W,H=z*S*3,z*S*2
        m=Image.new("L",(W,H),0);ImageDraw.Draw(m).text((W//2,H//2),s,font=F,fill=255,anchor="mm",stroke_width=S)
        th=Image.new("RGB",(W,H),c);q=ImageDraw.Draw(th);k=tuple(max(0,v-38) for v in c)
        for a in range(-H,W,S*3): q.line((a,0,a+H,H),fill=k,width=S)
        L=th.convert("RGBA");L.putalpha(m);L=L.rotate(rot,3,True);L=L.resize((L.width//S,L.height//S),3)
        A=L.getchannel("A");D=Image.new("RGBA",L.size,(110,75,15,0));D.putalpha(A.filter(ImageFilter.GaussianBlur(1.2)).point(lambda v:int(v*.6)))
        p=(x-L.width//2,y-L.height//2);im.paste(D,(p[0]+2,p[1]+2),D);im.paste(L,p,L)
    im.save(f"img/{i}.png")
N=(122,52,32)
G=(70,96,44)
for i,it,r in(("b2",[("미진",(512,325),84,N)],1),("g1",[("미진",(465,325),96,N),("봄",(592,338),62,G)],-1),("a3",[("미진",(508,372),40,N)],0),("c5",[("미진",(586,306),26,N)],0),("d3",[("미진",(520,372),46,N)],0),("f4",[("미진",(622,400),40,N)],0),("f5",[("미진",(676,372),36,N)],-2),("vd",[("미진",(310,600),44,N)],0),("vf",[("미진",(300,664),46,N)],0)): sew(i,it,r)
# d2: 옷 위에 찍힌 점 지우기
b="old/d2_blank.png"
if not os.path.exists(b): Image.open("img/d2.png").save(b)
im=Image.open(b).convert("RGB");p=im.crop((500,488,530,518));m=Image.new("L",(30,30),0);ImageDraw.Draw(m).ellipse((4,4,26,26),fill=255);im.paste(p,(468,488),m.filter(ImageFilter.GaussianBlur(3)));im.save("img/d2.png")
