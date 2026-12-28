import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 26.5; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, btype='low'): return lfilter(*butter(2, fc/(SR/2), btype=btype), x)
music, fx = np.zeros((2, 2, N))
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i))
    bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
def bell(m, d=1.4): t = span(d); return (np.sin(TAU*hz(m)*t)+.3*np.sin(TAU*3*hz(m)*t)*np.exp(-6*t)+.2*np.sin(TAU*2*hz(m)*t))*np.exp(-3.6*t)*np.minimum(1, t*300)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) for k in (.997, 1, 1.004))*np.sin(np.pi*t/d)**.6
def glide(d, f0, f1, k=1): t = span(d); f = f0*(f1/f0)**((t/d)**k); return np.sin(TAU*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**.5
def whoosh(d): t = span(d); u = t/d; x = rng.standard_normal(len(t)); return (filt(x, 700)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**1.6)**2
bt = span(1); boom = np.sin(TAU*(38*bt+14*(1-np.exp(-9*bt))))*np.exp(-4.5*bt)+.5*filt(rng.standard_normal(SR), 420)*np.exp(-8*bt)
noise = lambda d, fc: filt(rng.standard_normal(round(d*SR)), fc)
A = [(57, 60, 64), (53, 57, 60), (50, 53, 57), (52, 56, 59)]; B = [(60, 64, 67), (57, 60, 64), (53, 57, 60), (55, 59, 62)]
pluck = lambda m, d=.35: bell(m, d)*np.exp(-span(d)*9)
for i, t0 in enumerate(np.arange(0, DUR, 2)):
    warm = 9.9 <= t0 < 13; ch = (B if warm else A)[i % 4]; spin = 16 <= t0 < 18
    for j, m in enumerate(ch): put(music, pad(m, 2.6), t0, .06, .25+.25*j)
    for j in range(8): put(music, pluck(ch[(0, 1, 2, 1)[j % 4]]+12+(12 if spin else 0)), t0+j*.25, .3 if j % 2 == 0 else .2, .35+.3*(j % 2))
    for j in range(4): put(music, pluck(ch[0]-12+7*(j % 2), .5), t0+j*.5, .5)
    for j in range(4): put(music, noise(.05, 7000)*np.exp(-span(.05)*70), t0+.25+j*.5, .18)
def buzz(t0, d=.32, g=.5): s = span(d); put(fx, np.tanh(3*np.sin(TAU*150*s))*(.6+.4*np.sin(TAU*28*s))*np.minimum(1, np.minimum(s*80, (d-s)*80)), t0, g)
put(fx, boom[:SR//2], 0, 1.5); put(fx, noise(.05, 5000)*np.exp(-span(.05)*60), 0, .9)
for t0 in (0, .42, .84, 1.26, 1.72, 2.14, 19.1, 19.6, 20.1, 20.6, 25.96): buzz(t0)
for k in range(7): buzz(21.17+k/7, .11, .6); put(fx, pluck(76+k, .3), 21.17+k/7, .3)
for t0 in (1.68, 2.7, 4.2, 5.88, 8, 10.08, 11.85, 13.42, 15.1, 16.56, 19, 23.3, 24.45): put(fx, whoosh(.32), t0-.16, .22)
put(fx, noise(.9, 1600)*np.abs(np.sin(TAU*3.8*span(.9))), 3.1, .5); put(fx, glide(.3, 300, 900), 4.2, .3)
for k in range(16): put(fx, noise(.03, 3000), 4.5+.08*k, .12)
for t0 in (6, 7.05): put(fx, noise(.9, 500)*np.sin(np.pi*span(.9)/.9), t0, .9)
for t0 in (8.05, 8.6): put(fx, pluck(57, .6), t0, .4)
put(fx, boom, 9.12, 1.1); put(fx, glide(.35, 260, 900), 10.6, .25); put(fx, bell(84, .7), 10.75, .2)
for k in range(6): put(fx, noise(.03, 6000), 11.95+.24*k, .5)
for k in range(5): put(fx, pluck(93, .1), 13.5+.33*k, .12)
put(fx, noise(1.4, 3500)*np.abs(np.sin(TAU*1.3*span(1.4)))**2, 15.12, .5)
for t0 in np.arange(16.56, 17.8, .4): put(fx, glide(.2, 620, 640), t0, .3); put(fx, glide(.2, 460, 470), t0+.2, .3)
put(fx, boom, 17.88, 1.3); put(fx, boom, 23.32, 1.3)
for m in (45, 51): put(fx, bell(m+12, 1.2), 23.32, .2)
for k, m in enumerate((72, 76, 79)): put(fx, pluck(m, .5), 24.5+.08*k, .35)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.76*32767).astype(np.int16))
