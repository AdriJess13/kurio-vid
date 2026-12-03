#!/usr/bin/env python3
"""Voz gratuita offline (Piper, voz es_ES-davefx-medium) frase a frase + tiempos por carácter estimados.
Uso: python voz.py /ruta/a/es_ES-davefx-medium.onnx"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

os.chdir(os.path.dirname(os.path.abspath(__file__)))
MODEL = sys.argv[1]
SR = 22050
PAUSA = 0.45
lines = [x.strip() for x in open("guion.txt") if x.strip()]
os.makedirs("build/voz", exist_ok=True)
audio, frases, chars, cst, cen = [], [], [], [], []
t = 0.25
audio.append(np.zeros(int(SR * t), np.int16))
for i, line in enumerate(lines):
    p = f"build/voz/{i:02d}.wav"
    subprocess.run([sys.executable, "-m", "piper", "-m", MODEL, "-f", p, "--length-scale", "0.92",
                    "--sentence-silence", "0.25"], input=line.encode(), check=True, capture_output=True)
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    # recorta silencios del principio/fin
    nz = np.nonzero(np.abs(a) > 300)[0]
    a = a[max(0, nz[0] - 400): nz[-1] + 1200]
    d = len(a) / SR
    frases.append((t, t + d, line))
    # tiempos por carácter: proporcional, con peso extra en signos de pausa
    wts = [3.0 if c in ".,:;?!…" else 1.0 for c in line]
    tot = sum(wts)
    acc = t
    for c, wgt in zip(line + " ", wts + [0]):
        chars.append(c)
        cst.append(acc)
        acc += d * wgt / tot
        cen.append(acc)
    audio.append(a)
    audio.append(np.zeros(int(SR * PAUSA), np.int16))
    t += d + PAUSA
pcm = np.concatenate(audio)
with wave.open("build/voz_raw.wav", "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
# un poco más de presencia y volumen
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "build/voz_raw.wav", "-af",
                "highpass=f=80,equalizer=f=3000:t=q:w=1:g=3,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-16",
                "-ar", "44100", "-b:a", "192k", "voz.mp3"], check=True)
json.dump({"characters": chars, "character_start_times_seconds": cst, "character_end_times_seconds": cen},
          open("alignment.json", "w"))
json.dump(frases, open("frases.json", "w"), ensure_ascii=False, indent=0)
print("duración", round(t, 1), "s,", len(frases), "frases")
