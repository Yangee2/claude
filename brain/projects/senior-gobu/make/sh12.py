from PIL import Image,ImageDraw
import story,os
def sheet(ids,w,h,c,o):
    r=-(-len(ids)//c);S=Image.new("RGB",(c*w,r*h));d=ImageDraw.Draw(S)
    for k,i in enumerate(ids):
        x,y=k%c*w,k//c*h;S.paste(Image.open(f"img/{i}.png").convert("RGB").resize((w,h)),(x,y));d.rectangle((x,y,x+30,y+14),fill=0);d.text((x+3,y+1),i,fill=(255,255,0))
    S.save(o,quality=90)
I=[b[0] for b in story.B]+['t1']
for n in range(0,len(I),12): sheet(I[n:n+12],512,292,3,f"sh/h{n//12}.jpg")
sheet([v[0] for v in story.V],300,530,5,"sh/v.jpg")
