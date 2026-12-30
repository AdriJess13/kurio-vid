import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 7; SR = 44100; TAU = 2 * np.pi; N = DUR * SR
rng = np.random.default_rng(7)
span = lambda d: np.arange(int(round(d * SR))) / SR
def filt(x, fc, btype='low'): return lfilter(*butter(2, np.array(fc) / (.5 * SR), btype=btype), x)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def pluck(m, d=.35):
    t = span(d); return (np.sin(TAU * hz(m) * t) + .4 * np.sin(TAU * 2 * hz(m) * t) * np.exp(-14 * t)) * np.exp(-9 * t) * np.minimum(t * 400, 1)
def sweep(f0, f1, d):
    t = span(d); return np.sin(TAU * f0 * d / np.log(f1 / f0) * ((f1 / f0) ** (t / d) - 1))
mix = np.zeros((2, N))
def put(x, t0, g=1, pan=.5):
    i = int(round(t0 * SR)); n = max(0, min(len(x), N - i))
    if n: mix[0, i:i+n] += x[:n] * g * (1 - pan) * 2; mix[1, i:i+n] += x[:n] * g * pan * 2
for i, t0 in enumerate((.05, 3.32, 4.35), 1):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'voz{i}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).astype(float); put(v / np.abs(v).max(), t0, .85)
# music: beat .25 s, silent from 2.95 s until the follow line
BASS, ARP = (48, 45, 41, 43), (0, 7, 12, 16, 19, 16, 12, 7)
for a, b, up in ((0, 2.95, 0), (4.3, 6.9, 2)):
    for k in range(int((b - a) / .125)):
        r = BASS[k // 8 % 4] + up
        put(pluck(r + 12 + ARP[k % 8] - (r in (45, 47) and k % 8 == 3)), a + k * .125, .075, .3 + .4 * (k % 2))
        if k % 4 == 0: put(pluck(r, .45), a + k * .125, .2)
        if k % 4 == 2: put(filt(rng.normal(size=2600), 5000, 'high') * np.exp(-span(2600 / SR) * 90), a + k * .125, .05)
shower = filt(rng.normal(size=N), (900, 7000), 'band'); shower[int(3.05*SR):int(3.45*SR)] *= .25; put(shower, 0, .028)
t = span(.95); put(sweep(220, 1500, .95) * (t / .95) ** 2 + filt(rng.normal(size=len(t)), 3000, 'high') * (t / .95) ** 3 * .3, 2.1, .13)
t = span(.7); put(filt(rng.normal(size=len(t)), (300, 3500), 'band') * np.exp(-7 * t) + sweep(170, 45, .7) * np.exp(-6 * t), 3.45, .4)
for k, m in enumerate((72, 76, 79, 84)): put(pluck(m, .6), 3.47 + k * .045, .13)
put(sweep(300, 900, .09) * np.hanning(len(span(.09))), 3.75, .3); put(sweep(250, 700, .12) * np.hanning(len(span(.12))), 4.5, .3)
put(filt(rng.normal(size=900), 2500, 'high') * np.exp(-span(900 / SR) * 300), 5.6, .3)
for k, m in enumerate((79, 84, 88)): put(pluck(m, .8), 5.66 + k * .07, .16)
mix = np.tanh(mix * 1.15) * .88
assert np.isfinite(mix).all() and np.abs(mix).max() > .1 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T * 32767).astype(np.int16))
