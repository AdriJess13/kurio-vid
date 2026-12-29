import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 46; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
D = [(57, 60, 64), (56, 59, 65), (53, 56, 60), (52, 55, 58)]
pluck = lambda m, d=.35: bell(m, d)*np.exp(-span(d)*9)
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 34.2-34.7 (the only pause)
SEC = [(0, 4.06, A, .12, .2, .6, .2, 0), (4.06, 9.23, D, .14, .16, .6, .16, 12), (9.23, 13.07, D, .1, .28, .7, .26, 12), (13.07, 16.39, B, .13, .14, .3, 0, 24), (16.39, 21.1, A, .1, .3, .6, .26, 12), (21.1, 24.9, D, .1, .34, .75, .32, 12),
       (24.9, 28.99, A, .14, .14, .5, .12, 0), (28.99, 32.25, B, .1, .32, .6, .26, 12), (32.25, 34.2, D, .15, .1, .7, 0, 0), (34.7, 36.75, D, .15, 0, .7, 0, 0), (36.75, 39.83, D, .16, .1, .4, 0, 24), (39.83, 41.48, B, .14, .26, .4, 0, 24), (41.48, 44.63, B, .1, .36, .7, .32, 12), (44.63, DUR, A, .12, .2, .6, .2, 0)]
for a, b, chords, gp, ga, gb, gh, octv in SEC:
    sec = np.zeros((2, N)); step = .24
    for k, t0 in enumerate(np.arange(a, b, step)):
        ch = chords[k//8 % 4]
        if k % 8 == 0:
            for m in ch: put(sec, pad(m, step*8+.5), t0, gp)
        put(sec, pluck(ch[(0, 1, 2, 1, 2, 0, 1, 2)[k % 8]]+octv), t0, ga, .35+.3*(k % 2))
        if k % 2 == 0: put(sec, pluck(ch[0]-12+7*(k % 4 == 2), .5), t0, gb)
        else: put(sec, noise(.05, 7000)*np.exp(-span(.05)*70), t0, gh)
    i, n = round(a*SR), min(N, round(b*SR)); sec[:, n:] = 0; sec[:, max(0, n-900):n] *= np.linspace(1, 0, n-max(0, n-900)); music += sec
def beat(t0, g=1.2): put(fx, boom[:SR//3], t0, g); put(fx, boom[:SR//3], t0+.16, g*.7)
def tick(t0, g=.5): put(fx, noise(.03, 6000)*np.exp(-span(.03)*150), t0, g*2); put(fx, pluck(96, .05), t0, g*.4)
def buzz(t0, d=.3, g=.35): t = span(d); put(fx, np.sign(np.sin(TAU*92*t))*np.minimum(1, np.minimum(t, d-t)*50)*.5, t0, g)
def splash(t0, g=1, d=1.2): t = span(d); put(fx, (noise(d, 2600)+.5*noise(d, 7000))*np.exp(-t*4.2)*np.minimum(1, t*80), t0, g); put(fx, boom[:SR//2], t0, g)
def blub(t0, n, g=.3, d=.09):
    for k in range(n): f = 260+420*rng.random(); put(fx, glide(.09, f, f*1.9), t0+d*k+.03*rng.random(), g, .3+.4*rng.random())
def knock(t0, g=1): t = span(.18); put(fx, (np.sin(TAU*210*t)+.6*np.sin(TAU*1370*t)*np.exp(-30*t)+noise(.18, 5000)*np.exp(-60*t))*np.exp(-24*t), t0, g)
def crash(t0, g=1):
    d = .9; t = span(d); put(fx, filt(rng.standard_normal(len(t)), 3800, 'high')*np.exp(-6*t), t0, g*.6)
    for k in range(26): put(fx, bell(98+int(rng.integers(0, 14)), .25), t0+.55*rng.random()**1.6, g*.13, rng.random())
def motor(t0, d, f0, f1, g=.4): t = span(d); ph = TAU*np.cumsum(f0+(f1-f0)*t/d)/SR; put(fx, filt(np.sign(np.sin(ph))+.6*np.sign(np.sin(ph*1.5)), 700)*np.minimum(1, np.minimum(t, d-t)*12), t0, g)
put(fx, boom[:SR//2], 0, 1.4); motor(0, .95, 150, 215, .6); splash(1.02, 1.6)
for t0 in (1.92, 6.38, 10.9, 13.07, 15.23, 18.73, 26.7, 30.24, 36.75, 38.16, 41.48): put(fx, whoosh(.32), t0-.16, .22)
for k in range(8): tick(1.95+.26*k, .45)
for t0 in (5.08, 10.18): buzz(t0); buzz(t0+.16, .22)
put(fx, noise(.12, 1800)*np.exp(-span(.12)*30), 4.75, .9); put(fx, boom, 7.08, 1.1); put(fx, glide(1.6, 60, 95), 6.5, .5)
for k in range(3): put(fx, pluck(76, .3), 9.3+.3*k, .5); put(fx, pluck(83, .3), 9.42+.3*k, .4)
for k in range(3): tick(11.2+.5*k, .9); put(fx, glide(.25, 900, 420), 11.2+.5*k, .25)
blub(13.1, 16, .3, .11); put(fx, bell(88, .7), 13.57, .3); put(fx, glide(.6, 500, 1500), 15.3, .2)
motor(16.74, 1.75, 95, 130, .22)
for t0 in (18.8, 19.5, 20.2): put(fx, noise(.05, 2600)*np.exp(-span(.05)*70), t0, 1); put(fx, pluck(91, .15), t0, .3)
for k in range(4): tick(21.12+.26*k, .8)
buzz(21.5, .4)
knock(22.7, 1.2); knock(23.22, 1.4); knock(23.74, 1.8); crash(23.75, 1.2)
for k in range(3): knock(24.9+.175+.698*k, 1.2)
for k in range(3): put(fx, bell(86+3*k, .6), 26.75+.2*k, .3)
put(fx, noise(.06, 3000)*np.exp(-span(.06)*60), 29.45, 1.4); put(fx, whoosh(.5), 29.5, .5)
splash(30.3, .5, .8); put(fx, glide(.8, 300, 900), 30.4, .25); put(fx, bell(91, .8), 31.0, .3)
blub(32.3, 18, .35, .1)
# riser into the pause, then the hit on the answer
r = span(1.8); u = r/1.8; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.8-r)*200), 32.4, .8)
put(fx, boom, 34.7, 1.8); put(fx, boom[:SR//2], 34.95, 1.3); buzz(34.95, .4)
blub(36.9, 12, .3, .1); put(fx, glide(1.4, 700, 300), 38.2, .2); blub(39.85, 20, .4, .08); put(fx, glide(1.4, 300, 1200), 39.9, .25)
for k, t0 in enumerate((41.5, 42.25, 42.95)): put(fx, bell(79+4*k, .6), t0, .5); put(fx, boom[:SR//4], t0, .5)
splash(43.6, 1, .9)
for k, m in enumerate((79, 84, 88)): put(fx, bell(m, .8), 43.75+.07*k, .35)
motor(44.7, 1.3, 90, 150, .5)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.70*32767).astype(np.int16))
