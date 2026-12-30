import torch,time,os,sys
from diffusers import Flux2KleinPipeline as P
import story
from story import B,ST,V
torch.set_num_threads(4); D=torch.bfloat16
X=[(b[0],b[1]) for b in B]+V+getattr(story,'T',[])
S2=lambda t:ST.replace('plain bare walls, ','')+t[1:] if t[0]=='@' else ST+t  # @로 시작하면 야외 장면
X=[x for x in X if not os.path.exists(f"img/{x[0]}.png")]
if len(sys.argv)>1: X=[x for x in X if x[0] in sys.argv[1:]]
E="img/emb.pt"; emb=torch.load(E) if os.path.exists(E) else {}
need=[x for x in X if emb.get(x[0],(0,))[0]!=S2(x[1])]
if need:
    p=P.from_pretrained("m/k",torch_dtype=D,transformer=None,vae=None)
    with torch.no_grad():
        for i,t in need: emb[i]=(S2(t),p.encode_prompt(S2(t),max_sequence_length=192)[0].clone())
    torch.save(emb,E); del p
    import gc;gc.collect(); print("encoded",len(need),flush=True)
p=P.from_pretrained("m/k",torch_dtype=D,text_encoder=None,tokenizer=None)
p.set_progress_bar_config(disable=True)
for n,(i,_) in enumerate(X):
    t=time.time(); s=int(os.environ.get("SEED",40))+n
    im=p(prompt_embeds=emb[i][1],width=576 if i[0]=='v' else 1024,height=1024 if i[0]=='v' else 576,num_inference_steps=4,guidance_scale=1.0,generator=torch.Generator().manual_seed(s)).images[0]
    im.save(f"img/{i}.png"); print(i,round(time.time()-t),flush=True)
print("DONE",flush=True)
