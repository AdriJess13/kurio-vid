import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 44.2; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 36.0-36.5 (the only pause)
SEC = [(0, 2.78, D, .15, .12, .5, .1, 0), (2.78, 7.18, D, .16, .16, .6, .14, 12), (7.18, 9.12, A, .1, .3, .65, .26, 12), (9.12, 14.08, D, .12, .2, .6, .18, 12), (14.08, 16.74, D, .1, .34, .8, .32, 0), (16.74, 20.47, B, .12, .28, .5, .22, 12),
       (20.47, 22.92, B, .14, .2, .5, .14, 0), (22.92, 26.22, A, .1, .34, .75, .3, 12), (26.22, 29.97, D, .15, .18, .65, .16, 12), (29.97, 33.82, B, .12, .3, .6, .26, 12), (33.82, 36, D, .15, .08, .6, 0, 0), (36.5, 38.85, D, .17, .06, .3, 0, 24),
       (38.85, 40.67, D, .17, 0, .75, 0, 0), (40.67, 42.86, A, .1, .36, .75, .32, 12), (42.86, DUR, D, .15, .12, .5, .1, 0)]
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
def fire(t0, d, g=.4):
    x = noise(d, 500)*1.6; n = int(d*26); q = rng.integers(0, max(1, len(x)-400), n)
    for p in q: x[p:p+300] += rng.standard_normal(300)*np.exp(-np.arange(300)/60)*rng.random()*.9
    t = span(d)[:len(x)]; put(fx, x*np.minimum(1, np.minimum(t, d-t)*8), t0, g)
def beep(t0, g=.5):
    t = span(.17); put(fx, np.sin(TAU*2900*t)*np.minimum(1, np.minimum(t, .17-t)*200), t0, g)
gasp = span(.42); put(fx, (noise(.42, 4200)-noise(.42, 900))*np.sin(np.pi*(gasp/.42)**1.8), 0, 1.6); put(fx, boom[:SR//2], 0, 1.5); fire(.1, 2.6, .25)
for t0 in (2.78, 4.85, 9.12, 11.92, 16.74, 20.47, 22.92, 24.42, 26.22, 29.97, 31.67, 33.82, 38.85): put(fx, whoosh(.32), t0-.16, .22)
buzz(2.0); buzz(2.16, .22); put(fx, boom[:SR//2], 2.95, 1.2); put(fx, glide(1.2, 420, 180), 2.95, .3)
put(fx, glide(.7, 1200, 420), 4.85, .3); put(fx, bell(88, .7), 5.6, .35)
put(fx, boom[:SR//2], 7.55, 1.1); put(fx, noise(.2, 900)*np.exp(-span(.2)*18), 7.5, 1.2)
for k in range(4): put(fx, noise(.1, 1300)*np.exp(-span(.1)*35), 7.85+.33*k, .9)
put(fx, noise(.09, 3000)*np.exp(-span(.09)*50), 9.9, .9); buzz(10.42); buzz(10.58, .22)
knock(12.5, .8); put(fx, bell(84, .7), 12.65, .3)
sz = span(.7); put(fx, noise(.7, 9000)*np.exp(-sz*5), 14.1, .7); put(fx, boom[:SR//2], 14.3, 1.1); fire(14.7, 2.05, .8); buzz(15.8, .4)
for k, m in enumerate((91, 95, 98)): put(fx, bell(m, .8), 16.9+.09*k, .3)
put(fx, glide(.4, 700, 1300), 17.35, .3); put(fx, whoosh(.45), 18.25, .5)
fire(19.07, .65, .7); put(fx, whoosh(.5), 19.25, .6); put(fx, boom, 19.69, 1.9); knock(19.69, 1.5)
fire(20.5, 2.4, .35); put(fx, bell(86, 1), 20.75, .4)
for k in range(4): put(fx, boom[:SR//4], 21+.45*k, .6)
fire(22.95, 1.5, .8); buzz(23.7); buzz(23.86, .22); put(fx, bell(83, .5), 24.45, .5); put(fx, bell(79, .7), 24.65, .5); buzz(25.15); buzz(25.31, .22)
for t0 in (26.3, 26.85, 27.35): put(fx, boom[:SR//3], t0, 1.2); put(fx, boom[:SR//3], t0+.15, .8)
put(fx, noise(.9, 2200)*np.sin(np.pi*span(.9)/.9), 28.0, .6); blub(28.9, 9, .3, .1)
for k in range(4): put(fx, pluck(81, .3), 30.05+.4*k, .5); put(fx, pluck(88, .3), 30.17+.4*k, .4)
for k in range(5): tick(31.75+.483*k, .9)
sr = span(2); put(fx, np.sin(TAU*np.cumsum(620+180*np.sign(np.sin(TAU*1.1*sr)))/SR)*np.sin(np.pi*sr/2), 31.75, .16)
for k in range(4): put(fx, pluck(84+2*k, .3), 33.95+.12*k, .5)
buzz(35.1, .5, .45)
# riser into the pause, then the hit on the answer
r = span(1.6); u = r/1.6; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.6-r)*200), 34.38, .8)
put(fx, boom, 36.5, 1.8); br = span(1.5); put(fx, noise(1.5, 700)*np.sin(np.pi*br/1.5)**2, 36.8, .7)
fire(38.9, 1.75, .6); put(fx, glide(1.7, 110, 55), 38.9, .5)
for t0 in np.arange(40.67, 43.8, 1/2.6): beep(t0, .5)
put(fx, boom[:SR//2], 40.67, 1.3); put(fx, (noise(.42, 4200)-noise(.42, 900))*np.sin(np.pi*(gasp/.42)**1.8), 43.1, 1.2)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.5); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.76*32767).astype(np.int16))
