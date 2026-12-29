# 쇼츠 ve 간판의 글자처럼 보이는 무늬를 간판 색으로 덮는다 (가로줄마다 밝은/어두운 쪽 바탕색)
import numpy as np,os,shutil
from PIL import Image,ImageDraw,ImageFilter
if not os.path.exists("old/ve.png"): shutil.copy("img/ve.png","old/ve.png")
im=Image.open("old/ve.png").convert("RGB");a=np.asarray(im).astype(float);rng=np.random.default_rng(1);out=a.copy()
for P,q in(([(927,146),(992,146),(992,598),(927,598)],85),([(186,302),(236,302),(236,672),(186,672)],40),([(888,765),(980,728),(980,800),(888,850)],80)):
    P=[(x/2,y/2) for x,y in P];M=Image.new("L",im.size,0);ImageDraw.Draw(M).polygon(P,fill=255);m=np.asarray(M)>0
    ys,xs=np.where(m);y0,y1=ys.min(),ys.max();L=a.mean(2);row=[]
    for y in range(y0,y1+1):
        u=m[max(y0,y-14):y+15];z=a[max(y0,y-14):y+15][u];l=z.mean(1);t=np.percentile(l,q);row.append(z[np.argsort(abs(l-t))[:40]].mean(0))
    row=np.array(row);k=np.ones(21)/21;row=np.stack([np.convolve(np.pad(row[:,c],10,"edge"),k,"valid") for c in range(3)],1)
    f=a.copy();f[y0:y1+1]=row[:,None,:]+rng.normal(0,4,(y1-y0+1,a.shape[1],1));w=np.asarray(M.filter(ImageFilter.GaussianBlur(1.5)))[...,None]/255;out=out*(1-w)+f*w
o=Image.fromarray(out.clip(0,255).astype("uint8"));o.save("img/ve.png");o.crop((0,0,576,520)).resize((1152,1040)).save("sh/ve.png")
