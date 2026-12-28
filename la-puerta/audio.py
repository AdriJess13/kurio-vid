import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 41.6; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
for i, t0 in enumerate(np.arange(0, 41.6, 2)):
    warm = 27.4 <= t0 < 39.9; ch = (B if warm else A)[i % 4]; spin = 20 <= t0 < 22
    for j, m in enumerate(ch): put(music, pad(m, 2.6), t0, .06, .25+.25*j)
    for j in range(8): put(music, pluck(ch[(0, 1, 2, 1)[j % 4]]+12+(12 if spin else 0)), t0+j*.25, .3 if j % 2 == 0 else .2, .35+.3*(j % 2))
    for j in range(4): put(music, pluck(ch[0]-12+7*(j % 2), .5), t0+j*.5, .5)
    for j in range(4): put(music, noise(.05, 7000)*np.exp(-span(.05)*70), t0+.25+j*.5, .18)
for t0 in np.arange(0, 3, .185): put(fx, boom[:SR//8]*np.exp(-span(.125)*22), t0, .8, .3+.4*t0/3)
bus = filt(rng.standard_normal(N), 160)
for a0, b0 in ((0, 4.3), (37.5, 41.4)): put(fx, bus[round(a0*SR):round(b0*SR)], a0, .5)
for t0 in (1.6, 4.33, 6, 9.15, 12.62, 16.4, 17.5, 20.88, 22.15, 27.5, 29.35, 31.45, 33.05, 37.5): put(fx, whoosh(.32), t0-.16, .22)
knock = lambda t0, g=1.6: [put(fx, boom[:SR//5]*np.exp(-span(.2)*24), t0+k*.13, g) for k in range(2)]
knock(2.95); knock(40)
for i in range(3): put(fx, pluck(76+3*i), 4.4+.18*i, .3)
put(fx, whoosh(.3), 6.3, .25); put(fx, whoosh(.3), 6.8, .25); put(fx, noise(1.4, 4000)*np.exp(-span(1.4)*1.5), 7.5, .35); put(fx, boom, 7.55, .9)
click = lambda t0, g=.8: (put(fx, noise(.03, 6000), t0, g), put(fx, boom[:SR//10]*np.exp(-span(.1)*40), t0+.02, g))
click(9.5); click(9.8); put(fx, glide(.5, 260, 900), 10.75, .2); put(fx, bell(84, .6), 11.2, .2)
for k in range(9): click(12.62+.2*k, .45)
put(fx, glide(1.4, 240, 120), 14.6, .22)
for t0 in np.arange(16.4, 17.5, .185): put(fx, boom[:SR//8]*np.exp(-span(.125)*22), t0, .8)
for i, t0 in enumerate((18.47, 19.26, 20)): click(t0, 1); put(fx, boom[:SR//2], t0, .9+.4*i); put(fx, pluck(69+4*i, .5), t0, .3)
put(fx, glide(1.2, 300, 1100), 20.9, .2)
for k in range(7): put(fx, pluck(72+2*k), 23.25+.14*k, .22)
put(fx, glide(.9, 600, 150), 25.4, .25)
for k, m in enumerate((79, 84, 88)): put(fx, bell(m, .9), 27.55+.07*k, .2)
click(30.36, 1.1); put(fx, boom, 30.38, 1.1)
for m in (72, 76, 79): put(fx, bell(m, 1), 30.42, .2)
put(fx, noise(1.3, 1200)*np.sin(np.pi*span(1.3)/1.3), 31.7, .5)
for k in range(20): put(fx, pluck(76+(k % 5)*2, .2), 33.3+.1*k, .13)
put(fx, glide(1.2, 150, 90), 36, .2); put(fx, bell(84, 1.2), 37.6, .2)
put(fx, glide(.25, 900, 300), 39.95, .25); put(fx, boom, 40.05, 1.4)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.89*32767).astype(np.int16))
