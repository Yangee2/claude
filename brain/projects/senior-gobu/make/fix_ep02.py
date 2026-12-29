import soundfile as sf,numpy as np,librosa,os,shutil
if not os.path.exists("old/g1_1.wav"): shutil.copy("wav2/g1_1.wav","old/g1_1.wav")
g,sr=sf.read("old/g1_1.wav");a,s2=sf.read("wav2/a2_0.wav");assert sr==s2
sp=lambda x:librosa.effects.split(x,top_db=30,frame_length=int(.05*sr),hop_length=int(.01*sr))
A=sp(a);print("a2",[(round(s/sr,2),round(e/sr,2)) for s,e in A]);G=sp(g)
p=int(.05*sr)
def cut(x,s,e):
    y=x[max(0,s-p):e+p].copy();f=int(.02*sr);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);return y
r=lambda x:np.sqrt(np.mean(x**2))
n=cut(a,A[-1][0],A[-1][1]);q1=cut(g,*G[0]);q2=cut(g,*G[-1]);n*=r(q1)/r(n)
z=np.zeros(int(.6*sr));sf.write("wav2/g1_1.wav",np.concatenate([n,z,q1,z,q2]),sr)
