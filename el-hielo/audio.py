import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 38.8; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 27.5-27.98 (the only pause)
SEC = [(0, 3.48, D, .15, .12, .6, .1, 0), (3.48, 6.88, D, .12, .3, .75, .26, 12), (6.88, 9.95, B, .16, .14, .3, 0, 12), (9.95, 13.95, D, .13, .2, .6, .16, 12), (13.95, 17.8, A, .12, .28, .65, .22, 12), (17.8, 19.77, B, .14, .24, .6, .2, 0),
       (19.77, 23.58, A, .1, .36, .75, .3, 12), (23.58, 26.05, D, .12, .26, .7, .24, 0), (26.05, 27.5, D, .16, .1, .7, 0, 0), (27.98, 31.7, B, .15, .22, .6, .2, 12), (31.7, 34.75, B, .16, .26, .4, .1, 24), (34.75, 37.12, A, .13, .3, .7, .26, 12), (37.12, DUR, D, .15, .12, .6, .1, 0)]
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
def crack(t0, g=1, n=5):
    for i in range(n):
        d = .16; t = span(d); f = 900+1500*rng.random(); put(fx, (np.sin(TAU*f*t*(1-.8*t))*np.exp(-t*45)+filt(rng.standard_normal(len(t)), 2500, 'high')*np.exp(-t*90))*.8, t0+(i*.055+.03*rng.random())*(n > 1), g*(.5+.5*rng.random()), .2+.6*rng.random())
def gasp(t0, d=.32, g=.5): t = span(d); x = rng.standard_normal(len(t)); put(fx, (filt(x, 2600)-filt(x, 700))*np.sin(np.pi*t/d)**1.5*1.6, t0, g)
wt = span(DUR); wind = (noise(DUR, 900)-noise(DUR, 250))*(.6+.4*np.sin(TAU*.23*wt)); put(fx, wind*np.interp(wt, [0, 27.45, 27.5, 27.97, 28, DUR], [.4, .4, 0, 0, .4, .4]), 0, 1)
crack(0, .5, 3); crack(.62, .7, 4); crack(1.12, 1, 6); splash(2.1, 1.3, 1.3); blub(2.6, 8, .25, .08)
for t0 in (1.48, 3.48, 5.28, 6.88, 8.25, 9.95, 11.62, 13.97, 15.88, 17.8, 19.77, 21.08, 22.55, 23.58, 26.05, 29.2, 31.7, 33.42, 34.75, 37.12): put(fx, whoosh(.32), t0-.16, .2)
for k in range(4): gasp(3.52+.42*k)
for k in range(3): splash(5.4+.3*k, .3, .4)
buzz(5.88); buzz(6.04, .22)
for k in range(9): tick(6.95+.145*k, .5)
put(fx, bell(88, .9), 8.23, .4); gasp(8.3, .8, .4); put(fx, glide(.8, 330, 520), 8.3, .3); gasp(9.1, .8, .3); put(fx, glide(.8, 520, 330), 9.1, .3)
z = span(.35); put(fx, noise(.35, 6000)*np.sign(np.sin(TAU*70*z))*np.sin(np.pi*z/.35), 10.2, .6); buzz(10.8); buzz(10.96, .22)
blub(11.7, 16, .3, .13); put(fx, glide(.7, 400, 1100), 11.9, .3); put(fx, bell(91, .8), 12.5, .28)
put(fx, whoosh(.9), 14.25, .5); put(fx, glide(.9, 500, 1000), 14.27, .25)
for k in range(8): knock(15.94+.068*k, .3)
for k in range(3): buzz(16.45+.14*k, .1, .25)
crack(17.85, .25, 1); put(fx, bell(84, .8), 18.15, .33); put(fx, bell(91, .8), 18.27, .33)
knock(20.12, 1.5); put(fx, boom[:SR//2], 20.12, 1.1)
for k in range(5): splash(21.1+.27*k, .55, .4)
put(fx, glide(.9, 350, 900), 21.4, .3); put(fx, noise(.25, 1100)*np.exp(-span(.25)*12), 22.6, .9)
for k, m in enumerate((84, 88, 91)): put(fx, bell(m, .7), 22.9+.07*k, .3)
put(fx, whoosh(.3), 23.6, .3); crack(23.9, 1, 7); buzz(24.2); buzz(24.36, .22)
for k in range(3): put(fx, noise(.22, 800)*np.sin(np.pi*span(.22)/.22), 25.15+.3*k, 1.2)
# riser into the pause, then the last hope
r = span(1.35); u = r/1.35; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.35-r)*200), 26.12, .8)
put(fx, boom[:SR//2], 27.98, 1.5)
for k, m in enumerate((72, 76, 79, 84)): put(fx, bell(m, 1.1), 27.98+.05*k, .32)
knock(29.3, 1.1); knock(29.42, .8); put(fx, bell(79, .8), 29.92, .25)
for k in range(14): put(fx, bell(88+(0, 3, 7, 12)[k % 4], .5), 31.85+.1*k, .13, .2+.6*(k % 2))
crack(32.2, .5, 5); crack(32.9, .4, 4); knock(33.5, 1.2); put(fx, bell(95, .9), 33.55, .3)
for k in range(24): put(fx, noise(.07, 500)*np.exp(-span(.07)*30), 34.8+.095*k, .8)
for k in range(8): tick(34.95+.2*k, .4)
put(fx, bell(91, .9), 36.55, .35); crack(37.75, .5, 4); crack(38.3, .6, 4)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.5); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.67*32767).astype(np.int16))
