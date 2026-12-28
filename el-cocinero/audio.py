import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 27.9; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, btype='low'): return lfilter(*butter(2, fc/(SR/2), btype=btype), x)
music, fx = np.zeros((2, 2, N))
CUT = [(0, 3.85, 9.05), (5.2, 11.35, 16.3), (10.15, 18.1, 24.15), (16.2, 24.55, 29.5), (21.15, 30.4, 31.4), (22.15, 31.6, 33.05), (23.6, 36.02, 38.3), (25.88, 44.6, 46.1)]  # (new start, old start, old end): cues below are in the time of the uncut script
def cue(x, t, g=1, pan=.5):
    for n, a, b in CUT:
        if a-.2 <= t < b: put(fx, x, max(0, n+t-a), g, pan); break
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i))
    bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
def bell(m, d=1.4): t = span(d); return (np.sin(TAU*hz(m)*t)+.3*np.sin(TAU*3*hz(m)*t)*np.exp(-6*t)+.2*np.sin(TAU*2*hz(m)*t))*np.exp(-3.6*t)*np.minimum(1, t*300)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) for k in (.997, 1, 1.004))*np.sin(np.pi*t/d)**.6
def glide(d, f0, f1, k=1): t = span(d); f = f0*(f1/f0)**((t/d)**k); return np.sin(TAU*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**.5
def whoosh(d): t = span(d); u = t/d; x = rng.standard_normal(len(t)); return (filt(x, 700)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**1.6)**2
bt = span(1); boom = np.sin(TAU*(38*bt+14*(1-np.exp(-9*bt))))*np.exp(-4.5*bt)+.5*filt(rng.standard_normal(SR), 420)*np.exp(-8*bt)
noise = lambda d, fc: filt(rng.standard_normal(round(d*SR)), fc)
DARK = [(57, 60, 64), (53, 57, 60), (50, 57, 62), (52, 56, 59)]; WARM = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]
for i, t0 in enumerate(np.arange(0, DUR, 2)):
    warm = t0 >= 30; ch = (WARM if warm else DARK)[i % 4]; low = 14 < t0 < 22; still = 18 <= t0 < 22
    for j, m in enumerate(ch): put(music, pad(m-(12 if low else 0), 2.8), t0, .1, .25+.25*j)
    put(music, pad(ch[0]-24, 2.6), t0, .16)
    if not still:
        for j in range(4): put(music, bell(ch[(j*2+i) % 3]+(24 if warm else 12), 1.2), t0+j*.5, .12 if warm else .09, .3+.13*j)
for t0 in np.arange(18.1, 23, .75):
    for k in (0, .2): put(music, boom[:SR//3]*np.exp(-span(1/3)*9), t0+k, .8-.8*k)
sea = noise(DUR, 500)*(.6+.4*np.sin(TAU*span(DUR)/3.3)); put(music, sea, 0, .35)
for t0 in (1.75, 7.72, 13.2, 14.95, 16.5, 23.3, 24.6, 26.5, 31.6, 33.75, 35.95, 38.5, 41.5, 43.35, 44.6): cue(whoosh(.35), t0-.18, .2)
for t0 in (.3, 1.4, 2.4): cue(glide(.6, 190, 130), t0, .16)
cue(whoosh(1.1), 2.8, .7); cue(boom, 3.9, 2); cue(noise(1.8, 1500)*np.exp(-span(1.8)*1.6), 4, .7)
cue(glide(1.6, 120, 50), 6.2, .4); cue(glide(1.9, 200, 45), 9.3, .35); cue(boom, 11, .9)
u = span(1.9)/1.9; cue(noise(1.9, 1800)*u**1.5, 11.3, 1.1)
cue(bell(76, 1), 13.4, .2)
for k in range(5): cue(glide(.1, 1500, 700), 15.2+1.1*k, .1, .3+.1*k)
for t0 in (18.2, 19.05): cue(boom[:SR//2], t0, .7)
for k in range(3): cue(noise(.03, 6000), 19.6+.05*k, .5)
cue(glide(1.6, 220, 660), 21.6, .14); cue(bell(81, 1.6), 22.4, .14)
for k in range(22): cue(glide(.09, 260+50*(k % 5), 800), (7.8, 23.4, 25.2, 28.1, 43.4)[k % 5]+.13*(k//5), .1, .2+.3*(k % 3))
cue(boom, 28.1, 1.5)
for m in (72, 76, 79, 84): cue(bell(m, 1.4), 31.6+(m-72)*.02, .2)
for k in range(12): cue(noise(.03, 5000), 36+.12*k, .5)
cue(bell(84, 1), 37.42, .25); cue(glide(.6, 300, 160), 39.95, .14)
for k, m in enumerate((67, 72, 76, 79)): cue(bell(m, 1.2), 43.4+.07*k, .22)
put(fx, boom[:SR//2], 0, 1.5); put(fx, noise(.05, 5000)*np.exp(-span(.05)*60), 0, .9)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.76*32767).astype(np.int16))
