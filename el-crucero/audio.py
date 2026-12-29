import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 27.6; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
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
A = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]; B = [(53, 57, 60), (55, 59, 62), (52, 55, 59), (57, 60, 64)]
D = [(57, 60, 64), (53, 57, 60), (50, 53, 57), (52, 56, 59)]
pluck = lambda m, d=.35: bell(m, d)*np.exp(-span(d)*9)
# sections: (start, end, chords, pad, arpeggio, bass, hats, octave); no music 16.8-17.3 (the only pause)
SEC = [(0, 2.99, A, .12, .26, .6, .2, 0), (2.99, 5.98, D, .14, .16, .75, .1, 0), (5.98, 8.51, B, .12, .28, .7, .26, 12), (8.51, 11.35, A, .14, .3, .5, .2, 12), (11.35, 13.12, A, .1, .36, .7, .3, 12), (13.12, 15.45, D, .16, .14, .5, .06, 0),
       (15.45, 16.8, D, .13, .24, .75, .26, 0), (17.3, 19.42, B, .15, .24, .6, .2, 12), (19.42, 20.93, B, .13, .34, .75, .3, 12), (20.93, 22.1, A, .16, .36, .7, .3, 12), (22.1, 24.05, D, .1, .32, .7, .3, 12), (24.05, 26.0, A, .17, .26, .6, .22, 0), (26.0, DUR, A, .12, .24, .6, .16, 0)]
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
def tick(t0, g=.5): put(fx, noise(.03, 6000)*np.exp(-span(.03)*150), t0, g*2); put(fx, pluck(96, .05), t0, g*.4)
def splash(t0, g=1, d=1.2): t = span(d); put(fx, (noise(d, 2600)+.5*noise(d, 7000))*np.exp(-t*4.2)*np.minimum(1, t*80), t0, g); put(fx, boom[:SR//2], t0, g)
def blub(t0, n, g=.3, d=.09):
    for k in range(n): f = 260+420*rng.random(); put(fx, glide(.09, f, f*1.9), t0+d*k+.03*rng.random(), g, .3+.4*rng.random())
def knock(t0, g=1): t = span(.18); put(fx, (np.sin(TAU*210*t)+.6*np.sin(TAU*1370*t)*np.exp(-30*t)+noise(.18, 5000)*np.exp(-60*t))*np.exp(-24*t), t0, g)
def motor(t0, d, f0, f1, g=.4): t = span(d); ph = TAU*np.cumsum(f0+(f1-f0)*t/d)/SR; put(fx, filt(np.sign(np.sin(ph))+.6*np.sign(np.sin(ph*1.5)), 700)*np.minimum(1, np.minimum(t, d-t)*12), t0, g)
def clank(t0, g=1): t = span(.9); put(fx, sum(np.sin(TAU*f*t)*np.exp(-k*t) for f, k in ((182, 6), (467, 9), (911, 14), (1630, 22)))*.45+noise(.9, 3000)*np.exp(-40*t), t0, g); put(fx, boom[:SR//2], t0, g*.8)
def spark(t0, d, g=.5): t = span(d); x = filt(rng.standard_normal(len(t)), 3500, 'high')*(rng.random(len(t)//400+1).repeat(400)[:len(t)] > .35)*(.6+.4*np.sign(np.sin(TAU*100*t))); put(fx, x*np.minimum(1, np.minimum(t, d-t)*30), t0, g)
wt = span(DUR); wind = noise(DUR, 700)-noise(DUR, 200); put(fx, wind*np.interp(wt, [0, 16.75, 16.8, 17.28, 17.32, DUR], [.3, .3, 0, 0, .3, .3]), 0, 1)
clank(.72, .5)
for t0 in (1.27, 2.99, 4.39, 5.98, 7.25, 8.51, 10, 11.35, 13.12, 15.45, 18.24, 19.42, 20.93, 22.1, 24.05, 26): put(fx, whoosh(.32), t0-.16, .2)
for k in range(10): knock(1.32+.065*k, .45)
clank(2.12, 1); motor(3, 1.35, 58, 64, .35); put(fx, bell(79, .8), 3.32, .3)
for k in range(24): put(fx, noise(.09, 480)*np.exp(-span(.09)*26), 4.41+.05*k, .9)
clank(5.42, .7); motor(6.0, .92, 96, 62, .4); clank(6.9, 1.2); spark(7.27, 1.2, .5)
put(fx, bell(84, .9), 8.55, .35); put(fx, bell(91, .9), 8.88, .28)
motor(10.02, 1.3, 80, 80, .22)
for k in range(4): knock(10.12+.39*k, .5)
for k in range(12): knock(11.7+.11*k, .75); put(fx, pluck(76+(0, 2, 4, 7, 9, 12)[k % 6]+12*(k > 5), .2), 11.7+.11*k, .22)
put(fx, glide(.6, 420, 150), 13.85, .4); knock(13.9, .7)
for k in range(5): put(fx, noise(.2, 700)*np.sin(np.pi*span(.2)/.2), 15.5+.25*k, 1)
# riser into the pause, then the reveal
r = span(1.3); u = r/1.3; put(fx, (np.sin(TAU*np.cumsum(170*7**u)/SR)*.5+filt(rng.standard_normal(len(r)), 6000, 'high')*.35)*u**1.7*np.minimum(1, (1.3-r)*200), 15.48, .8)
put(fx, boom[:SR//2], 17.3, 1.3)
for k in range(6): tick(17.36+.14*k, .7)
motor(18.24, .8, 50, 70, .4); splash(18.3, 1.2, 1.1); splash(19.42, .7, 1.4); blub(19.6, 12, .26, .1); put(fx, glide(1.3, 220, 880), 19.55, .28)
splash(20.95, 1.4, 1.1)
for k, m in enumerate((72, 76, 79, 84, 88)): put(fx, bell(m, 1.2), 21.25+.05*k, .34)
for k in range(21): tick(22.12+.091*k, .55)
put(fx, boom[:SR//2], 24.1, 1.2)
for k, m in enumerate((72, 79, 84)): put(fx, bell(m, 1.2), 24.12+.05*k, .32)
put(fx, bell(91, .9), 25.1, .3); splash(25.2, .25, .7)
for k in range(8): knock(26.5+.1*k, .35)
fx *= .75; music *= .85
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.5); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.67*32767).astype(np.int16))
