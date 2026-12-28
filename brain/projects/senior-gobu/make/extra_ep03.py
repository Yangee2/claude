from PIL import Image,ImageDraw,ImageFont
import os
F=lambda n,s:ImageFont.truetype(n,s);PEN="NanumPenScript-Regular.ttf";GO="NanumGothic-ExtraBold.ttf";MJ="NanumMyeongjo-ExtraBold.ttf"
def op(n):
    if not os.path.exists(f"old/{n}_blank.png"): Image.open(f"img/{n}.png").save(f"old/{n}_blank.png")
    return Image.open(f"old/{n}_blank.png").convert("RGB").resize((2048,1152),3)
def text(im,t,xy,f,col,rot=0,anchor="mm",sw=0):
    l=Image.new("RGBA",im.size,(0,0,0,0));ImageDraw.Draw(l).text(xy,t,font=f,fill=col+(235,),anchor=anchor,stroke_width=sw,stroke_fill=col+(235,));l=l.rotate(rot,center=xy,resample=3);im.paste(l,(0,0),l)
C=(52,54,78)
b=op("b5");text(b,"우리 정희,",(1000,440),F(PEN,210),C,2,sw=2);text(b,"어디 가서 기죽지 말라고.",(1020,680),F(PEN,170),C,2,sw=2);b.save("img/b5.png")
c=op("c4");y=170
text(c,"혼수 목록",(1020,y),F(PEN,130),C,0,sw=2)
for i,(n,p) in enumerate((("냉장고","180만 원"),("세탁기","90만 원"),("장롱, 화장대","730만 원"),("예단, 예물","1,800만 원"))):
    text(c,n,(430,320+i*125),F(PEN,110),C,0,"lm",1);text(c,p,(1620,320+i*125),F(PEN,110),C,0,"rm",1)
d=ImageDraw.Draw(c);d.line((400,815,1650,808),fill=C,width=5)
text(c,"합계",(430,920),F(PEN,140),(170,40,40),0,"lm",2);text(c,"2,800만 원",(1620,920),F(PEN,150),(170,40,40),0,"rm",2);c.save("img/c4.png")
i=op("i1");text(i,"영수네 수선집",(1013,258),F(MJ,138),(70,52,44));i.save("img/i1.png")
n=op("i4");text(n,"우리 정희,",(1612,275),F(PEN,48),C,-3);text(n,"어디 가서",(1612,325),F(PEN,48),C,-3);text(n,"기죽지 말라고.",(1612,375),F(PEN,44),C,-3);n.save("img/i4.png")
if os.path.exists("img/e5.png"):
    t=Image.open("img/e5.png").convert("RGB").resize((1536,864),3).crop((0,20,1280,740));d=ImageDraw.Draw(t);G=F(GO,132)
    for y,q,c in((200,"그럴 수도",(255,255,255)),(350,"있지",(255,255,255)),(530,"이혼하자",(255,221,64))): d.text((36,y),q,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
    t.save("out/thumb.png")
