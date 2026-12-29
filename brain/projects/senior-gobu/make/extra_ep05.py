from PIL import Image,ImageDraw,ImageFont
t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",140)
for y,s,c in((180,"딸한테는",(255,255,255)),(360,"비밀이다",(255,221,64))): d.text((50,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
