# 화자 인식(WeSpeaker ResNet34): 같은 사람이면 보통 0.6 이상, 다른 사람이면 0.4 이하
import numpy as np,onnxruntime as O,kaldi_native_fbank as K,librosa
_s=O.InferenceSession("m/spk/r34.onnx",providers=["CPUExecutionProvider"])
def sv(a,sr=24000):
    a=librosa.resample(np.asarray(a,np.float32),orig_sr=sr,target_sr=16000);a=librosa.effects.trim(a,top_db=35)[0]
    o=K.FbankOptions();o.frame_opts.samp_freq=16000;o.frame_opts.dither=0;o.frame_opts.window_type="hamming";o.mel_opts.num_bins=80
    f=K.OnlineFbank(o);f.accept_waveform(16000,(a*32768).tolist());f.input_finished()
    x=np.stack([f.get_frame(i) for i in range(f.num_frames_ready)]);x=x-x.mean(0)
    e=_s.run(None,{_s.get_inputs()[0].name:x[None].astype(np.float32)})[0][0];return e/np.linalg.norm(e)
