# Voz gratuita (Piper, es_ES davefx) para cuando no hay créditos: python voz_provisional.py 10 modelo.onnx
import sys, subprocess, numpy as np
from piper import PiperVoice, SynthesisConfig
from animales import A
n, mod = sys.argv[1:3]; v = PiperVoice.load(mod); sr = v.config.sample_rate; o = [np.zeros(int(.1*sr), np.float32)]
for s in A[n]["seg"]:
    x = np.concatenate([c.audio_float_array for c in v.synthesize(s[0], SynthesisConfig(length_scale=.92, noise_scale=.7))]); o += [x, np.zeros(int(.3*sr), np.float32)]
x = np.concatenate(o).astype(np.float32)
subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(sr),"-ac","1","-i","-","-af","loudnorm=I=-16","-ar","48000","-b:a","160k",f"voz/numeros/{n}.mp3"], input=x.tobytes(), check=True)
