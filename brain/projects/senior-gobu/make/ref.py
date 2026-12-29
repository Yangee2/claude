import torch,time,soundfile as sf
from qwen_tts import Qwen3TTSModel as M
m=M.from_pretrained("m/VoiceDesign",device_map="cpu",dtype=torch.bfloat16)
T="육 년을 누른 번호였습니다. 그날, 아들네 비밀번호가 바뀌어 있었어요. 저는 올해 예순여덟, 순자라고 합니다. 수요일마다 아들네 집에 반찬을 넣어줬어요."
D=["68-year-old Korean woman, a grandmother. Warm, slightly husky, low aged voice. Natural Seoul Korean. Calm, slow, intimate late-night radio storytelling, restrained emotion, clear diction.",
"Elderly Korean woman in her late sixties with a gentle, thin, slightly raspy voice. Speaks slowly and plainly, like telling her own life story to a neighbor, quiet sadness, no exaggeration."]
for i,d in enumerate(D):
    torch.manual_seed(7+i);t=time.time()
    w,sr=m.generate_voice_design(text=T,language="Korean",instruct=d)
    sf.write(f"ref/r{i}.wav",w[0],sr);print(i,len(w[0])/sr,time.time()-t,flush=True)
