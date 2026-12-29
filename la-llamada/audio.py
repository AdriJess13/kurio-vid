import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 27.4; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 16.48-17.03 (the only pause)
SEC = [(0, 4.25, A, .1, .24, .55, .22, 12), (4.25, 6.7, D, .13, .12, .3, 0, 24), (6.7, 9.35, D, .1, .26, .6, .26, 12), (9.35, 11.42, D, .1, .34, .7, .3, 24), (11.42, 13.04, D, .14, 0, .3, 0, 0),
       (13.04, 14.78, B, .08, .3, .5, .2, 24), (14.78, 16.48, D, .12, .2, .6, .2, 12), (17.03, 19.85, A, .1, .32, .7, .28, 0), (19.85, 22.27, A, .08, .3, .6, .26, 12), (22.27, 25.45, B, .08, .36, .5, .28, 24), (25.45, DUR, A, .1, .24, .55, .22, 12)]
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
put(fx, boom[:SR//2], 0, 1.5)
def beat(t0, g=1.2): put(fx, boom[:SR//3], t0, g); put(fx, boom[:SR//3], t0+.16, g*.7)
def tick(t0, g=.5): put(fx, noise(.03, 6000)*np.exp(-span(.03)*150), t0, g*2); put(fx, pluck(96, .05), t0, g*.4)
def buzz(t0, d=.45, g=.35): t = span(d); put(fx, np.sign(np.sin(TAU*92*t))*(.6+.4*np.sin(TAU*27*t))*np.minimum(1, np.minimum(t, d-t)*50)*.5, t0, g)
def ring(t0, g=.3):
    for k, m in enumerate((88, 84, 88, 91)): put(fx, bell(m, .4), t0+.1*k, g)
for t0 in (2.32, 4.25, 5.4, 6.7, 8.55, 9.35, 11.42, 13.04, 14.78, 17.03, 18.28, 19.85, 22.27, 24.15, 25.45): put(fx, whoosh(.32), t0-.16, .22)
for t0 in (0, 25.45, 26.35): buzz(t0); ring(t0, .25)
for t0 in (3.0, 7.4, 15.0, 15.7): buzz(t0, .3, .2)
beat(4.4); beat(5.0, .9); put(fx, boom, 6.95, 1.1); put(fx, bell(95, .8), 7.0, .3); put(fx, bell(100, .8), 7.08, .25)
for k in range(5): beat(8.6+.5*k, .9+.1*k)
for k in range(6): tick(9.5+.26*k, .35+.06*k)
t = span(1.1); creak = np.sign(np.sin(TAU*np.cumsum(70+60*np.sin(TAU*1.1*t)+18*rng.standard_normal(len(t)).cumsum()/200)/SR))
put(fx, filt(filt(creak, 1800), 300, 'high')*np.sin(np.pi*t/1.1), 11.5, .5); tick(11.45, 1); put(fx, boom[:SR//2], 12.55, .8)
for k, m in enumerate((72, 76, 79)): put(fx, bell(m, .9), 13.06+.07*k, .35)
for k in range(3): put(fx, noise(.12, 3500)*np.sin(np.pi*span(.12)/.12), 13.3+.2*k, .4)
# riser into the pause, then the hit on the answer
r = span(1.8); u = r/1.8; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.8-r)*200), 14.68, .8)
put(fx, boom, 17.03, 1.6)
for k in range(22): put(fx, pluck(76+int(rng.integers(0, 5))*3, .07), 17.1+.055*k, .22)
put(fx, glide(.7, 300, 1500), 18.38, .22); put(fx, glide(.7, 1500, 300), 18.4, .12); put(fx, bell(91, .7), 19.08, .3)
for k in range(3): put(fx, pluck(84+4*k, .3), 19.87+.62*k, .6); put(fx, boom[:SR//4], 19.87+.62*k, .6)
for k in range(8): tick(22.3+.111*k, .4)
put(fx, noise(.06, 3000)*np.exp(-span(.06)*60), 23.35, 1.2); put(fx, bell(96, .6), 23.38, .25)
for k, m in enumerate((79, 84, 88)): put(fx, bell(m, .7), 24.2+.07*k, .35)
sizzle = noise(1.1, 9000)-noise(1.1, 3500); put(fx, sizzle*np.sin(np.pi*span(1.1)/1.1), 24.2, .25)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.70*32767).astype(np.int16))
