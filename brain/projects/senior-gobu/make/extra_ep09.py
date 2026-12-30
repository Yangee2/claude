from PIL import Image,ImageDraw,ImageFont
t=Image.open("img/t1.png").convert("RGB").resize((1280,720),3);d=ImageDraw.Draw(t);G=ImageFont.truetype("NanumGothic-ExtraBold.ttf",124)
for y,s,c in((190,"제가",(255,255,255)),(350,"안 그랬어요",(255,221,64))): d.text((36,y),s,font=G,fill=c,stroke_width=12,stroke_fill=(20,16,20))
print(d.textlength("안 그랬어요",font=G));t.save("out/thumb.png")
