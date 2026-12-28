import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 25.5; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); lift muzak that sours, then no music 17.87-18.37 (the only pause)
D = [(57, 60, 64), (56, 59, 65), (53, 56, 60), (52, 55, 58)]
SEC = [(0, 5.51, B, .06, .32, .4, .2, 24), (5.51, 8.97, A, .08, .26, .5, .14, 12), (8.97, 12.9, D, .1, .18, .5, .1, 12), (12.9, 14.33, D, .12, 0, 0, 0, 0),
       (14.33, 17.87, D, .08, .22, .6, .1, 0), (18.37, 23.3, A, .1, .32, .65, .22, 12), (23.3, DUR, B, .06, .3, .4, .2, 24)]
for a, b, chords, gp, ga, gb, gh, octv in SEC:
    sec = np.zeros((2, N)); step = .25 if a != 14.33 else .2215
    for k, t0 in enumerate(np.arange(a, b, step)):
        ch = chords[k//8 % 4]
        if k % 8 == 0:
            for m in ch: put(sec, pad(m, step*8+.5), t0, gp)
        put(sec, pluck(ch[(0, 1, 2, 1, 2, 0, 1, 2)[k % 8]]+octv), t0, ga, .35+.3*(k % 2))
        if k % 2 == 0: put(sec, pluck(ch[0]-12+7*(k % 4 == 2), .5), t0, gb)
        else: put(sec, noise(.05, 7000)*np.exp(-span(.05)*70), t0, gh)
    i, n = round(a*SR), min(N, round(b*SR)); sec[:, n:] = 0; sec[:, max(0, n-900):n] *= np.linspace(1, 0, n-max(0, n-900)); music += sec
put(fx, boom[:SR//2], 0, 1.5); put(fx, noise(.05, 5000)*np.exp(-span(.05)*60), 0, .9)
def ding(t0, m=88, g=.35): put(fx, bell(m, 1), t0, g); put(fx, bell(m-4, 1), t0+.16, g)
def beat(t0, g=1.2): put(fx, boom[:SR//3], t0, g); put(fx, boom[:SR//3], t0+.16, g*.7)
def splat(t0, g=.6): put(fx, noise(.18, 1200)*np.exp(-span(.18)*22), t0, g*2); put(fx, glide(.12, 500, 160), t0, g*.6)
for t0 in (2.34, 4.31, 5.51, 6.46, 7.75, 8.97, 10.28, 11.83, 12.9, 14.33, 15.8, 19.73, 21.2, 22.19, 23.3): put(fx, whoosh(.32), t0-.16, .22)
fall = lambda d, f: noise(d, f)*np.minimum(1, np.minimum(span(d)*4, (d-span(d))*8))
for t0, d, f in ((0, 2.3, 700), (5.51, 2.2, 1000), (8.97, 1.3, 1300), (18.37, 1.36, 900)): put(fx, fall(d, f), t0, .6)
for k in range(9): put(fx, noise(.04, 2500), .15+.24*k, .6)
for k in range(3): put(fx, pluck(76+4*k, .4), 2.5+.15*k, .35)
put(fx, noise(.04, 4000), 4.76, 1.2); ding(4.8, 84, .25)
for k in range(9): put(fx, pluck(88, .08), 5.55+.1*k, .22)
ding(6.5, 79); ding(9.0, 74); put(fx, noise(1, 2500)*np.sin(np.pi*span(1)), 7.8, .3)
for t0 in (10.4, 10.75, 11.1, 11.45): splat(t0, .45)
splat(11.85, .9); put(fx, glide(.4, 700, 300), 13, .25)
for k in range(2): beat(14.33+.03+k/1.5)
for t0 in (15.9, 16.6, 17.2): beat(t0, .9)
put(fx, noise(.9, 900)*np.abs(np.sin(TAU*9*span(.9)))**3, 16.95, .6)
# riser into the pause, then the hit on the answer
r = span(1.95); u = r/1.95; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.95-r)*200), 15.92, .9)
put(fx, boom, 18.37, 1.5); put(fx, glide(1.1, 95, 55)+.5*glide(1.1, 142, 80), 19.73, .9); put(fx, boom, 19.73, 1)
for k in range(5): put(fx, pluck(88, .08), 21.25+.1*k, .22)
ding(21.7, 67); put(fx, noise(.7, 1500)*np.exp(-span(.7)*6), 22.19, 1.5); put(fx, boom, 22.19, .8)
for k in range(7): put(fx, glide(.1, 260+60*(k % 3), 700), 22.35+.13*k, .25)
ding(23.35, 88); put(fx, whoosh(.6), 23.55, .4); put(fx, glide(.5, 90, 60), 24.95, .7)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.70*32767).astype(np.int16))
