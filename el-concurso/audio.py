import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 26.6; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 19.46-20.02 (the only pause)
D = [(57, 60, 64), (56, 59, 65), (53, 56, 60), (52, 55, 58)]
SEC = [(0, 5.62, B, .06, .34, .5, .3, 24), (5.62, 10.36, A, .08, .26, .6, .2, 12), (10.36, 14.75, B, .06, .24, .5, .2, 12), (14.75, 16.05, D, .12, 0, 0, 0, 0),
       (16.05, 17.3, D, .1, .26, .6, .2, 12), (17.3, 18.16, B, .08, .4, .5, .3, 24), (18.16, 19.46, D, .1, .2, .5, 0, 0), (20.02, 24.55, A, .08, .32, .6, .26, 12), (24.55, DUR, B, .06, .34, .5, .3, 24)]
for a, b, chords, gp, ga, gb, gh, octv in SEC:
    sec = np.zeros((2, N)); step = .25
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
def tick(t0, g=.5): put(fx, noise(.03, 6000)*np.exp(-span(.03)*150), t0, g*2); put(fx, pluck(96, .05), t0, g*.4)
def buzzer(t0, d=.35, g=.3): t = span(d); put(fx, np.sign(np.sin(TAU*110*t))*np.minimum(1, np.minimum(t, d-t)*60)*.5, t0, g)
for t0 in (1.9, 3.64, 5.62, 7.24, 8.89, 10.36, 11.8, 12.7, 14.75, 16.05, 17.3, 18.16, 20.02, 21.45, 22.69, 24.55): put(fx, whoosh(.32), t0-.16, .22)
ding(.05, 88, .3)
for k in range(3): tick(.4+.5*k)
for k in range(10): put(fx, pluck(72+k, .12), 1.95+.05*k, .25)
for k in range(14): put(fx, noise(.05, 1800)*np.exp(-span(.05)*50), 3.76+.08*k, .8)
buzzer(3.8); buzzer(4.6, .3, .22); beat(5.65, 1)
sizzle = noise(1.4, 9000)-noise(1.4, 3000); put(fx, sizzle*np.sin(np.pi*span(1.4)/1.4), 7.35, .3)
for t0 in (7.3, 8.1): beat(t0, .9)
put(fx, glide(.5, 300, 250), 9.0, .2); put(fx, noise(1.2, 1500)*np.sin(np.pi*span(1.2)/1.2), 10.6, .4)
put(fx, glide(.35, 260, 130), 11.88, .5)
t = span(.8); put(fx, np.sign(np.sin(TAU*np.cumsum(205+25*np.sin(TAU*5*t))/SR))*.25*np.sin(np.pi*t/.8)**.5, 12.68, .55, .7)
for k in range(5): tick(13.6+.21*k, .25)
put(fx, glide(.35, 260, 130), 13.8, .5)
for k in range(10): tick(14.8+.12*k, .55)
buzzer(16.2, .6, .35); put(fx, boom, 16.17, .8)
for k, m in enumerate((72, 76, 79, 84)): put(fx, bell(m, .8), 17.3+.09*k, .4)
clap = noise(.85, 6000)*np.abs(np.sin(TAU*11*span(.85)))*np.sin(np.pi*span(.85)/.85); put(fx, clap, 17.35, .35)
for k in range(5): put(fx, whoosh(.18), 18.25+.26*k, .22)
# riser into the pause, then the hit on the answer
r = span(1.8); u = r/1.8; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.8-r)*200), 17.66, .8)
put(fx, boom, 20.02, 1.6); put(fx, pluck(88, .2), 20.4, .3); put(fx, pluck(91, .2), 20.6, .3)
for k in range(4): put(fx, noise(.16, 2600)*np.sin(np.pi*span(.16)/.16), 21.55+.2*k, .7)
snore = lambda: noise(1, 500)*(.5+.5*np.sign(np.sin(TAU*28*span(1))))*np.sin(np.pi*span(1))**1.5
for t0 in (22.75, 24.0): put(fx, snore(), t0, 1.1); put(fx, glide(.4, 700, 1100), t0+.95, .12)
put(fx, boom, 22.69, .8); ding(24.45, 88, .15)
put(fx, snore()[:SR*4//5], 25.75, .8)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.70*32767).astype(np.int16))
