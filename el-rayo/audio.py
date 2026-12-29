import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 36.9; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 24.86-25.36 (the only pause)
SEC = [(0, 3.33, D, .15, .14, .6, .14, 0), (3.33, 7.12, D, .12, .24, .7, .22, 12), (7.12, 11.4, A, .1, .34, .7, .3, 12), (11.4, 14.35, D, .12, .28, .7, .24, 0), (14.35, 18.23, D, .15, .14, .5, .12, 12), (18.23, 20.06, D, .12, .1, .8, 0, 0),
       (20.06, 23.12, B, .13, .3, .55, .26, 12), (23.12, 24.86, D, .15, .12, .7, 0, 0), (25.36, 26.86, A, .13, .2, .7, .2, 0), (26.86, 30.57, B, .12, .34, .7, .3, 12), (30.57, 32.38, A, .1, .24, .6, .2, 12), (32.38, 35.7, B, .15, .22, .3, 0, 24), (35.7, DUR, D, .15, .14, .6, .14, 0)]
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
def thunder(t0, g=1, d=2.2):
    t = span(d); x = noise(d, 260)*3*np.exp(-t*1.5)*(.7+.3*np.sin(TAU*3.1*t+rng.random()*6)); c = filt(rng.standard_normal(len(t)), 1500, 'high')*np.exp(-t*16)
    put(fx, x+c*.9, t0, g); put(fx, boom[:SR//2], t0, g*1.2)
def zap(t0, d=.35, g=.4): t = span(d); put(fx, np.sign(np.sin(TAU*110*t))*(rng.standard_normal(len(t)).cumsum() % 2 > 1)*np.sin(np.pi*t/d)*.5+filt(rng.standard_normal(len(t)), 5000, 'high')*.3*np.sin(np.pi*t/d), t0, g)
rain = noise(DUR, 5200)-noise(DUR, 900); rt = span(DUR); lvl = np.interp(rt, [0, .7, .8, 1.4, 1.6, 24.8, 24.87, 25.35, 25.37, 32.9, 33.3, 35.6, 35.9, DUR], [.12, .1, .03, .03, .16, .16, 0, 0, .16, .13, .01, .01, .14, .16]); put(fx, rain*lvl, 0, 1)
thunder(0, .35, .5)
for t0 in (1.35, 1.7, 36.2, 36.5): zap(t0, .3, .3)
for t0 in (1.42, 3.33, 7.12, 11.4, 14.35, 15.79, 18.23, 20.06, 21.64, 23.12, 26.86, 30.57, 32.38, 33.8): put(fx, whoosh(.32), t0-.16, .22)
thunder(2.4, 1.2); put(fx, boom[:SR//2], 3.62, .9); buzz(3.85); buzz(4.01, .22)
thunder(4.5, 1.1, 1.4); zap(4.6, .8, .4); thunder(5.77, .9, 1.3); zap(5.85, .8, .35)
for k in range(4): put(fx, noise(.08, 1200)*np.exp(-span(.08)*40), 7.2+.24*k, .8)
buzz(8.0); buzz(8.16, .22); thunder(9.5, 1.1, 1.3); zap(9.62, .45, .6); thunder(10.45, .8, 1.2); zap(10.57, .45, .5)
put(fx, glide(.4, 500, 1100), 12.15, .4); put(fx, whoosh(.45), 12.1, .5)
blub(13.1, 6, .25, .06); thunder(13.4, 1, 1.3); buzz(13.65)
for k in range(3): put(fx, pluck(76+3*k, .3), 14.42+.2*k, .5)
put(fx, glide(.4, 900, 300), 15.82, .4); put(fx, noise(.2, 900)*np.exp(-span(.2)*18), 16.05, 1)
knock(17.36, 1.3); put(fx, bell(88, .7), 17.4, .3); thunder(19.1, .7, 1.2); buzz(18.55, .35)
for t0 in (20.56, 22.2):
    for k, m in enumerate((84, 88, 91)): put(fx, bell(m, .8), t0+.07*k, .33)
motor(21.6, .6, 150, 80, .45); put(fx, noise(.15, 700)*np.exp(-span(.15)*22), 22.15, 1.3)
# riser into the pause, then the strike
r = span(1.7); u = r/1.7; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.7-r)*200), 23.14, .8)
thunder(25.36, 1.7); buzz(25.97); buzz(26.13, .22); put(fx, boom[:SR//2], 26.22, 1)
put(fx, glide(.9, 400, 1600), 26.9, .28); put(fx, bell(95, .9), 27.75, .35)
thunder(28.46, 1.2, 1.2); zap(28.5, .6, .45); thunder(29.48, 1, 1.3); zap(29.5, .6, .4)
zap(30.7, .5, .3); buzz(31.33); buzz(31.49, .22)
put(fx, bell(84, 1), 32.8, .3); put(fx, bell(91, 1), 32.95, .25)
for k in range(12): tick(33.85+.105*k, .55)
put(fx, bell(96, .9), 35.1, .45); thunder(35.85, .9, 1)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.5); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.67*32767).astype(np.int16))
