import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 31.4; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, btype='low'): return lfilter(*butter(2, fc/(SR/2), btype=btype), x)
music, fx = np.zeros((2, 2, N))
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i))
    bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
def pluck(m, d=.5): t = span(d); return (np.sin(TAU*hz(m)*t)+.35*np.sin(TAU*2*hz(m)*t)+.15*np.sin(TAU*4*hz(m)*t))*np.exp(-7*t)*np.minimum(1, t*400)
def bass(m): t = span(.42); return np.tanh(2*np.sin(TAU*hz(m)*t))*np.exp(-4*t)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) for k in (.997, 1, 1.004))*np.sin(np.pi*t/d)**.6
kt = span(.3); kick = np.sin(TAU*(48*kt+9*(1-np.exp(-28*kt))))*np.exp(-11*kt)
hat = filt(rng.standard_normal(3000), 7000, 'high')*np.exp(-span(3000/SR)*70)
clap = filt(rng.standard_normal(8000), 1500, 'high')*np.exp(-span(8000/SR)*26)
def whoosh(d, up=1):
    t = span(d); u = t/d; x = rng.standard_normal(len(t)); return (filt(x, 700)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**(1.6 if up else .6))**2
def rise(d, f0, f1): t = span(d); return np.sin(TAU*f0*d/np.log(f1/f0)*((f1/f0)**(t/d)-1))*np.sin(np.pi*t/d)**.5
def pop(m): t = span(.14); return np.sin(TAU*hz(m)*(t+.6*t*t))*np.exp(-28*t)
def bubble(f): t = span(.09); return np.sin(TAU*f*(t+4*t*t))*np.sin(np.pi*t/.09)
def hiss(d): t = span(d); return filt(rng.standard_normal(len(t)), 4500, 'high')*np.sin(np.pi*t/d)**.7
thump = np.sin(TAU*(70*kt+4*(1-np.exp(-30*kt))))*np.exp(-14*kt)
BEAT = 60/120; CHORDS = [(60, 64, 67, 71), (55, 59, 62, 67), (57, 60, 64, 67), (53, 57, 60, 64)]
CUTS = (1.45, 3.2, 4.62, 5.62, 8.0, 9.12, 10.8, 12.4, 14.24, 15.9, 17.3, 19.35, 21.24, 23.75, 25.5, 26.7, 28.05, 29.7)
for b in range(int(DUR/BEAT)):
    t0 = b*BEAT; ch = CHORDS[b//4 % 4]; hush = 2.4 <= t0 < 3.2 or 24 <= t0 < 25.4
    if b % 4 == 0:
        for i, m in enumerate(ch): put(music, pad(m, 4.4*BEAT), t0, .05, .3+.13*i)
    for j in range(2): put(music, pluck(ch[(b*2+j)*3 % 4]+12), t0+j*BEAT/2, .16, .35+.3*j)
    if hush: continue
    put(music, kick, t0, .7); put(music, bass(ch[0]-24), t0+BEAT/2, .22); put(music, hat, t0+BEAT/2, .12, .6)
    if b % 2: put(music, clap, t0, .16)
for t0 in CUTS: put(fx, whoosh(.45), t0-.27, .26)
def bubbles(t0, d, n, g):
    for t in np.sort(rng.uniform(t0, t0+d, n)): put(fx, bubble(rng.uniform(320, 950)), t, g*rng.uniform(.5, 1), rng.uniform(.2, .8))
for i in range(int(3.1/.16)): put(fx, pluck(84+(i*7) % 12, .1), .16*i, .07, .2+.6*(i*.37 % 1))
for i in range(16): put(fx, pluck((91, 79)[i*5 % 3 % 2], .12), 3.3+.14*i, .11, .3+.4*(i % 2))
put(fx, rise(1.4, 200, 1600), 10.8, .11); put(fx, whoosh(.8), 11.2, .4)
for i in range(4): put(fx, pluck(96, .5), 14.35+.36*i, .15)
bubbles(15.95, 3.3, 40, .17); put(fx, rise(3, 900, 160), 16, .05)
for i in range(18): put(fx, pluck(72+i, .15), 20.4+.17*i, .12, .3+.4*(i % 2))
put(fx, rise(.8, 260, 800), 25.55, .1); put(fx, rise(.7, 400, 1100), 26.75, .1)
for t0, m in ((1.5, 84), (4.75, 86), (6.8, 81), (9.2, 88), (12.5, 79), (14.3, 91), (16, 72), (19.9, 83), (26, 84), (26.8, 88), (29.7, 81)):
    for k, i in enumerate((0, 7)): put(fx, pluck(m+i, .8), t0+k*.06, .16, .35+.3*k)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.6*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
fade = np.clip((DUR-np.arange(N)/SR)/.8, 0, 1)
mix = v+(music*.2*duck+fx*.22)*fade
peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
mix = np.tanh(mix*1.5); mix *= .76/np.abs(mix).max()
wavfile.write('build/audio.wav', SR, (mix.T*32767).astype(np.int16))
