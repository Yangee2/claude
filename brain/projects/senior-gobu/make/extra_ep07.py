from PIL import Image,ImageDraw,ImageFont,ImageFilter
import os
# 옷 위 점, 서명 같은 자국 지우기: 옆의 천을 떠서 덮는다 (그림, x, y, 반지름, 옆 dx, dy)
F={"a3":[(458,410,13,26,14)],"a6":[(470,379,14,10,-28)],"b1":[(452,368,12,10,-26)],"a4":[(584,333,9,18,10)],"b4":[(524,350,9,20,6),(515,372,9,20,4)],"vb":[(232,590,13,28,14),(500,968,14,-44,0),(520,968,16,-60,0),(536,968,14,-80,0)]}
for i,L in F.items():
    b=f"old/{i}_0.png"
    if not os.path.exists(b): Image.open(f"img/{i}.png").save(b)
    im=Image.open(b).convert("RGB")
    for x,y,r,dx,dy in L:
        p=im.crop((x+dx-r,y+dy-r,x+dx+r,y+dy+r));m=Image.new("L",(2*r,2*r),0);ImageDraw.Draw(m).ellipse((3,3,2*r-4,2*r-4),fill=255)
        im.paste(p,(x-r,y-r),m.filter(ImageFilter.GaussianBlur(2)))
    im.save(f"img/{i}.png")
if os.path.exists("img/t1.png"):
    t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",124)
    for y,s,c in((190,"남편한테는",(255,255,255)),(350,"말하지 마라",(255,221,64))): d.text((40,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
    t.save("out/thumb.png")
# d5: 손가락 수가 맞는 왼손을 뒤집어 오른손으로
from PIL import ImageOps
b="old/d5_0.png"
if not os.path.exists(b): Image.open("img/d5.png").save(b)
im=Image.open(b).convert("RGB");h=im.crop((6,0,518,576));im.paste(ImageOps.mirror(h),(518,0));im.crop((12,0,1024,576)).resize((1024,576),3).save("img/d5.png")
# ve: 아래쪽 엉킨 손을 잘라내고 얼굴 위주로
b="old/ve_0.png"
if not os.path.exists(b): Image.open("img/ve.png").save(b)
Image.open(b).convert("RGB").crop((90,20,522,788)).resize((576,1024),3).save("img/ve.png")
