import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 40; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, btype='low'): return lfilter(*butter(2, fc/(SR/2), btype=btype), x)
music, fx = np.zeros((2, 2, N))
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i))
    bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
def bell(m, d=1.4): t = span(d); return (np.sin(TAU*hz(m)*t)+.3*np.sin(TAU*3*hz(m)*t)*np.exp(-6*t)+.2*np.sin(TAU*2*hz(m)*t))*np.exp(-3.6*t)*np.minimum(1, t*300)
def bass(m): t = span(.42); return np.tanh(2*np.sin(TAU*hz(m)*t))*np.exp(-4*t)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) for k in (.997, 1, 1.004))*np.sin(np.pi*t/d)**.6
def glide(d, f0, f1, k=1): t = span(d); f = f0*(f1/f0)**((t/d)**k); return np.sin(TAU*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**.5
def whoosh(d): t = span(d); u = t/d; x = rng.standard_normal(len(t)); return (filt(x, 700)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**1.6)**2
kt = span(.3); kick = np.sin(TAU*(48*kt+9*(1-np.exp(-28*kt))))*np.exp(-11*kt)
clap = filt(rng.standard_normal(8000), 1500, 'high')*np.exp(-span(8000/SR)*26)
bt = span(1); boom = np.sin(TAU*(38*bt+14*(1-np.exp(-9*bt))))*np.exp(-4.5*bt)+.5*filt(rng.standard_normal(SR), 420)*np.exp(-8*bt)
BEAT = .5; CHORDS = [(60, 64, 67, 71), (57, 60, 64, 67), (53, 57, 60, 64), (55, 59, 62, 67)]; SAD = [(57, 60, 64, 69), (53, 57, 60, 65)]
for b in range(80):
    t0 = b*BEAT; party = 15 <= t0 < 19; sad = 6.4 <= t0 < 12.4 or 24.4 <= t0 < 28.5; still = 19.3 <= t0 < 24.4
    ch = SAD[b//4 % 2] if sad or still else CHORDS[b//4 % 4]
    if b % 4 == 0:
        for i, m in enumerate(ch): put(music, pad(m, 2.3), t0, .07, .3+.13*i)
    if still: continue
    for j in range(1 if sad else 2): put(music, bell(ch[(b*2+j)*3 % 4]+12), t0+j*BEAT/2, .13, .35+.3*j)
    if party:
        put(music, kick, t0, .75); put(music, bass(ch[0]-24), t0+BEAT/2, .3); put(music, bell(ch[b % 4]+24, .5), t0+BEAT/2, .14, .7)
        if b % 2: put(music, clap, t0, .2)
for t0 in (2.55, 6.42, 10.15, 12.5, 15.02, 16.2, 17.25, 19.32, 21.8, 26.05, 28.55, 31.05, 35, 37): put(fx, whoosh(.4), t0-.22, .28)
put(fx, glide(.5, 1500, 260), 0, .3); put(fx, boom, .5, 1.3); put(fx, glide(.35, 260, 620), .62, .2, .3)
for t0 in (6.6, 7.1, 7.7, 8.2, 8.8, 9.3): put(fx, filt(rng.standard_normal(SR//3), 1200)*np.exp(-span(1/3)*16), t0, .5, rng.uniform(.2, .8))
for m in (84, 91): put(fx, bell(m, .7), 14.0, .3, .65)
for k in range(3): put(fx, glide(.12, 500, 900), 17.5+.42*k, .12, .3); put(fx, glide(.12, 380, 700), 17.7+.42*k, .12, .7)
sea = filt(rng.standard_normal(round(2.4*SR)), 600)*(1-span(2.4)/2.4)**1.5; put(fx, sea, 19.3, .55)
for t0, p, f in ((21.85, .3, 400), (22.25, .7, 330)): put(fx, glide(.95, f, f*1.7, .4), t0, .13, p)
put(fx, glide(.16, 300, 1300), 29.72, .3)
for t0 in (29.8, 32.3, 35.3, 38.7):
    for k, i in enumerate((0, 4, 7, 12, 16)): put(fx, bell(79+i, .9), t0+k*.06, .17, .3+.1*k)
put(fx, glide(1.9, 280, 900), 33.05, .08); put(fx, glide(.5, 700, 1500, 2), 39.5, .16)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.34+fx*.4)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.89*32767).astype(np.int16))
