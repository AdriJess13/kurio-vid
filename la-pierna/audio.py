import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 26.4; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 17.55-18.08, the only pause
SEC = [(0, 5.6, A, .05, .26, .5, .18, 12), (5.6, 7.58, B, .09, .1, 0, 0, 0), (7.58, 11.94, B, .06, .3, .45, .2, 12), (11.94, 13.64, A, .1, 0, .35, 0, 0),
       (13.64, 17.55, A, .07, .2, .6, .12, 0), (18.08, 24.36, B, .08, .32, .55, .24, 24), (24.36, DUR, A, .05, .12, .5, 0, 12)]
for a, b, chords, gp, ga, gb, gh, octv in SEC:
    sec = np.zeros((2, N)); step = .25 if a != 13.64 else .1955
    for k, t0 in enumerate(np.arange(a, b, step)):
        ch = chords[k//8 % 4]
        if k % 8 == 0:
            for m in ch: put(sec, pad(m, step*8+.5), t0, gp)
        put(sec, pluck(ch[(0, 1, 2, 1, 2, 0, 1, 2)[k % 8]]+octv), t0, ga, .35+.3*(k % 2))
        if k % 2 == 0: put(sec, pluck(ch[0]-12+7*(k % 4 == 2), .5), t0, gb)
        else: put(sec, noise(.05, 7000)*np.exp(-span(.05)*70), t0, gh)
    i, n = round(a*SR), min(N, round(b*SR)); sec[:, n:] = 0; sec[:, max(0, n-900):n] *= np.linspace(1, 0, n-max(0, n-900)); music += sec
def buzz(t0, d=.32, g=.5): s = span(d); put(fx, np.tanh(3*np.sin(TAU*150*s))*(.6+.4*np.sin(TAU*28*s))*np.minimum(1, np.minimum(s*80, (d-s)*80)), t0, g)
put(fx, boom[:SR//2], 0, 1.5); put(fx, noise(.05, 5000)*np.exp(-span(.05)*60), 0, .9)
for t0 in (0, .42, .84, 1.26, 1.95, 2.37, 26.22): buzz(t0)
for t0 in (1.95, 2.87, 4.04, 5.6, 7.58, 8.72, 10.6, 11.94, 13.64, 15.22, 16.6, 19.78, 21.66, 24.36): put(fx, whoosh(.32), t0-.16, .22)
put(fx, noise(.9, 1600)*np.abs(np.sin(TAU*3.8*span(.9))), 3.2, .5); put(fx, glide(.3, 300, 900), 4.04, .3)
for k in range(14): put(fx, noise(.03, 3000), 4.4+.08*k, .12)
for t0 in (5.8, 6.7): put(fx, noise(.85, 500)*np.sin(np.pi*span(.85)/.85), t0, .9)
for k in range(4): put(fx, noise(.12, 5000), 7.68+.17*k, .5)
for k in range(9): buzz(8.72+k*.07, .06, .4); put(fx, pluck(72+k, .3), 8.72+k*.07, .3)
put(fx, boom, 10.6, .8)
for t0 in (12, 12.7): put(fx, pluck(57, .6), t0, .4)
put(fx, noise(1.5, 3500)*np.abs(np.sin(TAU*1.27*span(1.5)))**2, 13.7, .5); put(fx, glide(.4, 500, 300), 15.3, .25)
for k in range(3): put(fx, noise(.03, 6000), 16.7+.25*k, .5)
# riser into the pause, then the hit on the answer
r = span(1.95); u = r/1.95; put(fx, (np.sin(TAU*np.cumsum(180*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.95-r)*200), 15.6, .9)
put(fx, boom, 18.08, 1.5)
for k, m in enumerate((72, 76, 79, 84)): put(fx, bell(m, 1.2), 18.08+.05*k, .22)
for k in range(5): put(fx, pluck(93, .1), 19.9+.33*k, .12)
for t0 in np.arange(21.66, 23.4, .4): put(fx, glide(.2, 620, 640), t0, .3); put(fx, glide(.2, 460, 470), t0+.2, .3)
put(fx, boom, 23.47, 1.3)
for t0 in (24.4, 25.0, 25.6): put(fx, pluck(57, .5), t0, .4)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.70*32767).astype(np.int16))
