import subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
DUR = 26.7; SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, btype='low'): return lfilter(*butter(2, fc/(SR/2), btype=btype), x)
music, fx = np.zeros((2, 2, N))
CUT = [(0, 9.42, 11.3), (1.88, 0, 2.9), (4.78, 11.5, 14.95), (8.23, 17.3, 19.45), (10.38, 21.7, 24.1), (12.78, 24.25, 29.55), (18.08, 31.85, 38.45), (24.68, 38.65, 39.85)]  # (new start, old start, old end): cues below are in the time of the uncut script
def cue(x, t, g=1, pan=.5):
    for n, a, b in CUT:
        if a-.2 <= t < b: put(fx, x, max(0, n+t-a), g, pan); break
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i))
    bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
def bell(m, d=1.4): t = span(d); return (np.sin(TAU*hz(m)*t)+.3*np.sin(TAU*3*hz(m)*t)*np.exp(-6*t)+.2*np.sin(TAU*2*hz(m)*t))*np.exp(-3.6*t)*np.minimum(1, t*300)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t) for k in (.997, 1, 1.004))*np.sin(np.pi*t/d)**.6
def glide(d, f0, f1, k=1): t = span(d); f = f0*(f1/f0)**((t/d)**k); return np.sin(TAU*np.cumsum(f)/SR)*np.sin(np.pi*t/d)**.5
def whoosh(d): t = span(d); u = t/d; x = rng.standard_normal(len(t)); return (filt(x, 700)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**1.6)**2
bt = span(1); boom = np.sin(TAU*(38*bt+14*(1-np.exp(-9*bt))))*np.exp(-4.5*bt)+.5*filt(rng.standard_normal(SR), 420)*np.exp(-8*bt)
noise = lambda d, fc: filt(rng.standard_normal(round(d*SR)), fc)
def horn(d): t = span(d); return np.tanh(3*sum(np.sin(TAU*f*t) for f in (87, 110, 131.5)))*np.minimum(1, np.minimum(t*8, (d-t)*6))
CHORDS = [(57, 60, 64), (53, 57, 60), (50, 57, 62), (52, 56, 59)]
for i, t0 in enumerate(np.arange(0, DUR, 2)):
    ch = CHORDS[i % 4]; low = 29.7 <= t0 < 38
    for j, m in enumerate(ch): put(music, pad(m-(12 if low else 0), 2.8), t0, .1, .25+.25*j)
    put(music, pad(ch[0]-24, 2.6), t0, .16)
    for j in range(4):
        if not 27.6 <= t0+j*.5 < 32: put(music, bell(ch[(j*2+i) % 3]+(12 if low else 24), 1.2), t0+j*.5, .09, .3+.13*j)
for t0 in np.arange(17.2, 26.2, .5): put(music, boom[:SR//3]*np.exp(-span(1/3)*9), t0, .45+.04*(t0-17))
sea = noise(DUR, 500)*(.6+.4*np.sin(TAU*span(DUR)/3.7)); put(music, sea, 0, .5)
for t0 in (1.5, 2.98, 4.3, 5.55, 11.45, 15.05, 17.15, 19.6, 24.2, 29.75, 38.6, 42.1, 44.45): cue(whoosh(.35), t0-.18, .22)
cue(filt(noise(.5, 6000), 2000, 'high')*np.exp(-span(.5)*7), 8.6, .5)
for t0, g in ((12, .1), (19.65, .2), (43.1, .1)): cue(horn(1.3), t0, g, .6)
for t0 in (13.3, 13.7): cue(glide(.14, 500, 900), t0, .1)
cue(boom, 22.78, .9); cue(noise(1.6, 260)*span(1.6)/1.6, 26.1, 1.6)
cue(boom, 27.8, 2.2); cue(noise(1.4, 1800)*np.exp(-span(1.4)*3), 27.82, 1.1); cue(glide(.12, 700, 300), 28.75, .2)
cue(noise(.9, 900)*np.exp(-span(.9)*4), 32.75, .7); cue(glide(2.6, 95, 48), 33.4, .55); cue(boom, 35.4, 1.2)
for k in range(14): cue(glide(.09, 300+40*(k % 5), 800), 33+.38*k, .06, .2+.6*(k % 3)/2)
for m in (45, 51, 57): cue(bell(m+12, 2), 37.6, .16)
cue(glide(1, 60, 110), 40.65, .5); cue(boom, 41, 1)
for t0 in (45, 45.35, 45.7): cue(glide(.05, 900, 500), t0, .12)
cue(bell(40, .2), 46.12, .8); cue(noise(.06, 5000), 46.12, 1); cue(boom[:round(.3*SR)]*(1-span(.3)/.3), 46.18, 1.4)
put(fx, boom[:SR//2], 0, 1.5); put(fx, noise(.05, 5000)*np.exp(-span(.05)*60), 0, .9)
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'voice.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.zeros(N); v[:len(voice)] = voice[:N]; v *= .8/np.abs(v).max()
duck = 1-.5*np.clip(lfilter([1/6000], [1, 1/6000-1], np.abs(v))*9, 0, 1)
bed = (music*.27+fx*.32)*duck; on = np.abs(lfilter([1/4000], [1, 1/4000-1], np.abs(v))) > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean()))
print(f'voice over bed: {db(v[on])-db(bed.mean(0)[on]):.1f} dB')
mix = np.tanh((v+bed)*1.4); peak = np.abs(mix).max(); assert np.isfinite(peak) and peak > 1e-3 and mix.shape == (2, N)
wavfile.write('build/audio.wav', SR, (mix.T/peak*.76*32767).astype(np.int16))
