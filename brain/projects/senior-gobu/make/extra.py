import numpy as np,soundfile as sf,librosa
from PIL import Image,ImageDraw,ImageFont
SR=24000
def bp(f,d): t=np.arange(int(d*SR))/SR; return .12*np.sin(2*np.pi*f*t)*np.minimum(1,np.minimum(t,d-t)/.006)
z=lambda d:np.zeros(int(d*SR))
err=np.concatenate([bp(1050,.09),z(.05),bp(1050,.09),z(.05),bp(780,.32)])
sf.write("wav/a1_0.wav",np.concatenate(sum([[bp(1900,.11),z(.42)] for _ in range(4)],[])+[z(.1),err]),SR)
a,_=librosa.load("ref/fix5.wav",sr=SR);a,_=librosa.effects.trim(a,top_db=38)
sf.write("wav/a2_0.wav",np.concatenate([a,z(.35),err]),SR)
b=Image.open("old/g2blank.png").convert("RGB").resize((2048,1152),3)
F=lambda s:ImageFont.truetype("NanumPenScript-Regular.ttf",s); c=(62,58,66)
L=["3월 2일","멸치볶음, 시금치","하윤이 밥 두 공기","","3월 9일","장조림","\"할머니 최고\""];R=["3월 16일","콩자반, 무나물","하윤이가 또 달라고 함","","3월 31일","어머니 반찬값","30만 원"]
def page(im,hl):
    d=ImageDraw.Draw(im)
    if hl: d.rounded_rectangle((1062,690,1450,868),20,fill=(252,232,150))
    for x,T in((492,L),(1078,R)):
        for i,l in enumerate(T): d.text((x+(i%2)*4,222+i*92),l,font=F(74),fill=c)
    return im
page(b.copy(),0).save("img/g2.png"); page(b.copy(),1).crop((820,440,1844,1016)).resize((2048,1152),3).save("img/g3.png")
t=Image.open("img/a2.png").convert("RGB").resize((1536,864),3).crop((256,40,1536,760)); d=ImageDraw.Draw(t)
g=lambda s:ImageFont.truetype("NanumGothic-ExtraBold.ttf",s)
for i,(l,col) in enumerate((("비밀번호가",(255,255,255)),("바뀌었다",(255,221,64)))):
    d.text((600,50+i*150),l,font=g(140),fill=col,stroke_width=12,stroke_fill=(20,16,20))
t.save("out/thumb.png")
