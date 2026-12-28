import random
from PIL import Image,ImageDraw,ImageFont
random.seed(5);F=lambda s:ImageFont.truetype("NanumPenScript-Regular.ttf",s)
def hand(im,t,x,y,s,col,j=1.0):
    for ch in t:
        z=int(s*random.uniform(1-.16*j,1+.16*j));g=Image.new("RGBA",(z*2,z*2),(0,0,0,0));ImageDraw.Draw(g).text((z,z),ch,font=F(z),fill=col+(235,),anchor="mm",stroke_width=max(1,z//60),stroke_fill=col+(235,))
        g=g.rotate(random.uniform(-9,9)*j,resample=3);im.paste(g,(int(x-z),int(y-z+random.uniform(-.09,.09)*s*j)),g);x+=s*random.uniform(.74,.86)
def op(n):
    import os
    if not os.path.exists(f"old/{n}_blank.png"): Image.open(f"img/{n}.png").save(f"old/{n}_blank.png")
    return Image.open(f"old/{n}_blank.png").convert("RGB").resize((2048,1152),3)
P=(70,66,74)
g=op("g1")
for px in(270,1140):
    for r in range(5): 
        for c in range(2): hand(g,"김경자",px+c*400+random.uniform(-15,15),165+r*205,150,P,1.25)
g.save("img/g1.png")
l=op("l2");hand(l,"김경자",270,560,290,P,.8);hand(l,"박순례",1130,570,290,P,1.1);l.save("img/l2.png")
j=op("j2");ImageDraw.Draw(j).text((1523,562),"박순례",font=ImageFont.truetype("NanumGothic-ExtraBold.ttf",92),fill=(60,56,60),anchor="mm");j.save("img/j2.png")
t=Image.open("img/i2.png").convert("RGB").resize((1536,864),3).crop((130,60,1410,780));d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",136)
for i,(s,c) in enumerate((("43년 만에",(255,255,255)),("부른 이름",(255,221,64)))): d.text((36,400+i*150),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
