# Musica y efectos con codigo, a partir de los tiempos de voz.py: python audio.py <video>
import json, re, subprocess, sys, numpy as np
from scipy.signal import butter, lfilter
F = sys.argv[1]; J = json.load(open(F+'.json', encoding='utf8')); L = J['lines']; DUR = J['dur']
SR = 44100; TAU = 2*np.pi; N = round(DUR*SR); rng = np.random.default_rng(7)
def W(w, n=0): return [q[1] for q in J['words'] if re.sub('[¿?¡!.,:]', '', q[0].lower()) == w][n]
span = lambda d: np.arange(round(d*SR))/SR
hz = lambda m: 440*2**((m-69)/12)
def filt(x, fc, b='low'): return lfilter(*butter(2, fc/(SR/2), btype=b), x)
music, fx = np.zeros((2, 2, N))
def put(bus, x, t0, g=1, pan=.5):
    i = max(0, round(t0*SR)); n = max(0, min(len(x), N-i)); bus[0, i:i+n] += x[:n]*g*(1-pan)*2; bus[1, i:i+n] += x[:n]*g*pan*2
ruido = lambda d, fc, b='low': filt(rng.standard_normal(round(d*SR)), fc, b)
def bell(m, d=1.2): t = span(d); return (np.sin(TAU*hz(m)*t)+.3*np.sin(TAU*3*hz(m)*t)*np.exp(-6*t)+.2*np.sin(TAU*2*hz(m)*t))*np.exp(-4*t)*np.minimum(1, t*300)
def pad(m, d): t = span(d); return sum(np.sin(TAU*hz(m)*k*t)+.3*np.sin(TAU*2*hz(m)*k*t) for k in (.996, 1, 1.004))*np.sin(np.pi*t/d)**.5
def bajo(m, d=.4): t = span(d); return np.tanh(2*np.sin(TAU*hz(m)*t))*np.exp(-6*t)*np.minimum(1, t*200)
def glide(d, a, b): t = span(d); return np.sin(TAU*np.cumsum(a*(b/a)**(t/d))/SR)*np.sin(np.pi*t/d)**.5
b1 = span(1); boom = np.sin(TAU*(40*b1+14*(1-np.exp(-9*b1))))*np.exp(-5*b1)+.4*ruido(1, 420)*np.exp(-9*b1)
bombo = np.sin(TAU*(46*span(.3)+8*(1-np.exp(-30*span(.3)))))*np.exp(-13*span(.3))
def golpe(t, g=1): put(fx, boom[:SR//2], t, 1.3*g)
def ding(t, m=88, g=.35): put(fx, bell(m), t, g); put(fx, bell(m+7), t+.09, g*.8)
def monedas(t, d, n=12, g=.2):
    for k in range(n): x = rng.random(); put(fx, bell(93+int(rng.integers(0, 9)), .3), t+d*k/n+.03*x, g, .2+.6*x)
def zas(t, d=.32, g=.3): u = span(d)/d; x = rng.standard_normal(len(u)); put(fx, (filt(x, 800)*(1-u)+filt(x, 5000, 'high')*.5*u)*np.sin(np.pi*u**1.6)**2, t-d/2, g)
def plop(t, g=.4): put(fx, glide(.12, 320, 900), t, g)
def sube(t, d=.9, g=.7): u = span(d)/d; put(fx, (np.sin(TAU*np.cumsum(180*6**u)/SR)*.5+ruido(d, 6000, 'high')[:len(u)]*.3)*u**1.6*np.minimum(1, (1-u)*30), t-d, g)
def sello(t): golpe(t, .9); put(fx, ruido(.08, 2500)*np.exp(-span(.08)*40), t, 1.2)
def mal(t): put(fx, np.tanh(3*np.sin(TAU*140*span(.32)))*np.exp(-5*span(.32)), t, .35); put(fx, np.tanh(3*np.sin(TAU*105*span(.4)))*np.exp(-5*span(.4)), t+.13, .35)
def apaga(t, d=1): put(fx, glide(d, 420, 45), t, .5); [put(fx, ruido(.03, 5000)*np.exp(-span(.03)*120), t+d*k/14, .7, rng.random()) for k in range(14)]
def bip(t, g=.35): put(fx, np.sin(TAU*1760*span(.13))*np.minimum(1, span(.13)*200)*np.minimum(1, (.13-span(.13))*200), t, g)
def zumba(t, d, g=.18): x = span(d); put(fx, np.tanh(2*np.sin(TAU*100*x))*(.7+.3*np.sin(TAU*9*x))*np.sin(np.pi*x/d)**.4, t, g)
def aire(t, d, g=.5): u = span(d)/d; put(fx, ruido(d, 1500)[:len(u)]*np.sin(np.pi*u)**.6, t, g)
def eslabones(t, d, n=12, g=.5): [put(fx, (bell(62+int(rng.integers(0, 6)), .16)*.5+ruido(.16, 3000)*.5)*np.exp(-span(.16)*30), t+d*k/n, g, .35+.3*rng.random()) for k in range(n)]
def burbujas(t, d, n=8): [plop(t+d*rng.random(), .16) for k in range(n)]
def fuego(t, d, g=.6): put(fx, ruido(d, 700)*np.minimum(1, span(d)*6)*np.minimum(1, (d-span(d))*6), t, g); [put(fx, ruido(.02, 6000)*np.exp(-span(.02)*150), t+d*rng.random(), .7, rng.random()) for k in range(round(d*12))]
def broca(t, d, g=.3): x = span(d); f = 150+260*np.minimum(1, x*5)-70*np.sin(np.pi*x/d); y = np.cumsum(f)/SR; put(fx, filt(np.tanh(3*(y % 1-.5)+1.2*np.sin(TAU*3.01*y)), 3200)*np.minimum(1, x*20)*np.minimum(1, (d-x)*14), t, g)
def publico(t, d, g=.5): x = span(d); put(fx, filt(ruido(d, 1500), 350, 'high')[:len(x)]*np.minimum(1, x*5)*np.minimum(1, (d-x)*1.6)*(.8+.2*np.sin(TAU*3.1*x)), t, g)
def chut(t, g=1.2): u = span(.18); put(fx, np.sin(TAU*np.cumsum(170*np.exp(-u*14)+48)/SR)*np.exp(-u*16)+ruido(.18, 3200)*np.exp(-u*60)*.7, t, g)
def silbato(t, d=.35, g=.16): u = span(d); put(fx, np.sin(TAU*np.cumsum(2750+130*np.sin(TAU*38*u))/SR)*np.minimum(1, u*60)*np.minimum(1, (d-u)*30), t, g)
def pasos(a, b, d=.3, g=.4): [chut(t, g) for t in np.arange(a, b, d)]
def llanto(t): [ding(t+.3*k, m, .14) for k, m in enumerate((76, 74, 71))]
TEMA = {}
def tele(t, n=2): [put(fx, (bell(86, .5)+bell(90, .5))*np.sign(np.sin(TAU*22*span(.5))).clip(0), t+.75*k, .3) for k in range(n)]
TEMA['alidia'] = (.21, [(52, 55, 59), (48, 52, 55), (55, 59, 62), (50, 54, 57)], 12, 14, lambda: (publico(0, L[1], .4), golpe(0), sello(.1), ding(W('premier'), 84), tele(W('llamada')-.1, 1), sello(W('falsa')), mal(W('falsa')+.1), golpe(L[1]), ding(W('noventa'), 81), tele(W('suena')-.1, 3), plop(L[2]), sello(W('weah')), ding(W('balón'), 86), ding(W('oro'), 91),
   plop(W('primo')), sube(W('ali'), .5, .4), sello(W('ali')), golpe(W('ali')), zas(W('contrato'), .4, .5), ding(W('mes'), 84), mal(W('verlo')), aire(L[5], 4, .7), plop(W('reservas')), sube(W('inunda')+.3, .6, .4), sello(W('suspende')), mal(W('suspende')+.1), silbato(L[6], .4), publico(L[6], 3.4, .5), ding(W('él'), 84), plop(W('banquillo')),
   ding(W('treinta'), 86), publico(L[7], 1.6, .4), mal(W('lesiona')), sube(W('entra'), .7, .5), golpe(W('entra'), 1.4), publico(W('entra'), 1.8, .9), zas(W('bambi')-.1, .6, .6), put(fx, glide(.7, 1100, 300), W('bambi'), .18), put(fx, glide(.6, 300, 1000), W('hielo'), .14), silbato(W('ochenta'), .3), sello(W('quita')), mal(W('pierden')), chut(W('cero')), chut(W('dos', 1)), golpe(W('dos', 1)),
   golpe(L[10]), ding(W('verdadero'), 88), sello(W('jamás')), tele(L[11], 2), plop(W('broma')), ding(W('broma'), 79), sello(W('semanas')), mal(W('echaron')), aire(L[12], 2, .6), golpe(W('mintió'), .8), publico(L[14], 4.4, .8), [bip(W('esos')+.1*k, .08) for k in range(11)], golpe(W('tres')+.3, 1.3), [ding(W('nadie')+.2*k, m, .25) for k, m in enumerate((76, 79, 83, 88))]))
TEMA['barbosa'] = (.24, [(50, 53, 57), (46, 50, 53), (53, 57, 60), (48, 52, 55)], 12, 7, lambda: (publico(0, L[1], .4), golpe(0), sello(.1), mal(W('no')), sello(W('perdonó')), llanto(W('gol')), golpe(L[1]), publico(L[1], 4.6, .6), ding(W('cincuenta'), 86), sello(W('maracaná')), silbato(L[2], .4), ding(W('empate'), 84), golpe(W('barbosa')), sello(W('barbosa')),
   chut(L[3]), publico(L[3], 2.9, 1.2), golpe(W('brasil', 2), 1.4), ding(W('fiesta'), 91), chut(W('empata')-.1), mal(W('empata')), ding(W('once'), 79), pasos(W('ghiggia'), L[5]-.1, .17, .4), publico(W('ghiggia'), 1.6, .6), [put(fx, bombo, t, .9) for t in np.arange(L[5], W('tira')-.1, .42)], sube(W('tira'), .8, .5), chut(W('tira'), 2), golpe(W('tira'), 1.2), zas(W('tira')+.4, .6, .5), golpe(W('hueco')+.13, 1.7), mal(W('hueco')+.2),
   apaga(W('maracaná', 1), 1.2), aire(W('queda'), 1.8, .8), plop(W('once', 1)), sello(W('culpa')), golpe(W('culpa'), 1.3), plop(L[9]), zas(W('señala'), .3, .4), mal(W('ese')), llanto(W('llorar')), golpe(W('postes'), .9), pasos(W('llevó', 1), W('casa')+.3, .3), fuego(W('quemó')-.2, L[11]-W('quemó')+.2, .8), sube(W('quemó'), .5, .5), golpe(W('quemó'), 1.5),
   ding(W('noventa'), 81), pasos(L[11], W('selección'), .4, .3), sello(W('dejaron')), mal(W('dejaron')+.1), eslabones(L[12], 1, 6, .5), sello(W('pena')), golpe(W('toda')), aire(L[13]-.1, 1.5, .8), ding(W('hoy'), 79), publico(W('hoy'), DUR-W('hoy')-.1, .7), sube(L[14]+.45, .6, .5), golpe(L[14]+.45, 1.5), [ding(W('portero', 1)+.2*k, m, .28) for k, m in enumerate((77, 81, 84, 89))]))
cuenta = lambda t, d=.8: ([bip(t+d*k/9, .07) for k in range(9)], ding(t+d, 86, .28))
TEMA['comocr'] = (.2, [(50, 53, 57), (46, 50, 53), (53, 57, 60), (48, 52, 55)], 12, 9, lambda: (publico(0, L[1], .5), golpe(0), sello(.1), cuenta(W('novecientos'), .7), golpe(W('novecientos')), plop(W('goles')),
   chut(L[1]+.55, 2), publico(L[1]+.9, 2.2, .8), cuenta(W('seiscientos')), ding(W('casi'), 84), chut(L[2]+.7, 2), publico(L[2]+1.1, 2.2, .8), cuenta(W('ciento')), plop(W('mala')), chut(L[3]+.5, 1.6), publico(L[3]+.9, 1.6, .7), cuenta(W('ciento', 1), .6),
   sube(W('saltó')+.1, .6, .6), zas(W('saltó')+.1, .6, .6), aire(W('saltó')+.2, 2.4, .6), golpe(W('cincuenta')), ding(W('cincuenta'), 88), ding(W('larguero'), 91), [plop(W('tres', 2)+.35*k+.3, .6) for k in range(3)], mal(W('otra')),
   golpe(W('mejor')), [put(fx, bombo, t, .8) for t in np.arange(L[7]+.4, W('vuela')-.2, .5)], sello(W('turín')), zas(W('balón'), .9, .5), sube(W('vuela')+.1, 1, .7), aire(W('vuela'), .6, .8), chut(W('chilena'), 2.4), golpe(W('chilena'), 1.6), golpe(W('golazo'), 1.5), publico(W('chilena')+.45, L[10]-W('chilena')-.1, 1.4), sello(W('golazo')),
   ding(W('campo'), 79), publico(W('gente'), L[11]-W('gente')+.3, 1.2), [put(fx, ruido(.03, 4500)*np.exp(-span(.03)*110), W('gente')+2.3*rng.random(), .35, rng.random()) for k in range(70)], ding(W('mejor', 1), 86), zas(W('fichó'), .4, .6), golpe(W('fichó')), sello(W('mismo')),
   plop(W('derecha', 1)), plop(W('izquierda', 1)), plop(W('cabeza', 1)), sube(W('aquella'), .4, .5), publico(W('aquella'), DUR-W('aquella')-.1, .8), golpe(W('volando'), 1.4), [ding(W('volando')+.2*k, m, .28) for k, m in enumerate((77, 81, 84, 89))]))
TEMA['dondecr'] = (.21, [(52, 55, 59), (48, 52, 55), (55, 59, 62), (50, 54, 57)], 12, 8, lambda: (publico(0, W('casi'), .4), golpe(0), sello(.1), cuenta(W('novecientos'), .7), golpe(W('novecientos')), burbujas(W('casi')-.1, 1.2, 22), zas(W('casi')-.2, .5, .5),
   sello(W('área')), cuenta(W('seiscientos'), 1.2), burbujas(W('seiscientos'), 1.3, 24), plop(W('contar')), ding(W('penalti'), 84), silbato(W('once'), .35), chut(W('ciento'), 2), publico(W('ciento')+.4, 1.4, .9), cuenta(W('ciento'), .6),
   [plop(W('ocho')-.1+.06*k, .3) for k in range(10)], ding(W('diez'), 88), cuenta(W('ciento', 1), .7), burbujas(W('ciento', 1), .8, 12), cuenta(W('sesenta', 1), .5), plop(W('abre')), aire(W('respira')-.1, .7, .8), chut(W('dispara'), 2.2), publico(W('dispara')+.5, .5, .9),
   sube(W('lejos'), .9, .5), ding(W('lejos'), 91), sello(W('oporto')), pasos(W('está'), L[8]-.2, .17, .4), [put(fx, bombo, t, .9) for t in np.arange(W('nadie'), W('tira')-.1, .42)], chut(W('tira'), 2.6), golpe(W('tira'), 1.5), zas(W('entra'), .8, .8), golpe(W('escuadra')-.1, 1.6), publico(W('escuadra')-.1, L[10]-W('escuadra')-.2, 1.1),
   [ding(W('puskás')+.13*k, m, .28) for k, m in enumerate((79, 83, 86, 91))], zas(L[10], .4, .5), [(zas(t, .3, .4), cuenta(t, .5), golpe(t, .7)) for t in (W('cuatrocientos'), W('ciento', 2), W('ciento', 3), W('mismos'), W('ciento', 4), W('cinco', 1))],
   pasos(L[13], W('dentro', 1)-1.1, .17, .35), chut(W('dentro', 1)-1.1, 2), golpe(W('dentro', 1), 1.5), publico(W('dentro', 1)-.05, DUR-W('dentro', 1), 1.2), [ding(W('dentro', 1)+.2*k, m, .28) for k, m in enumerate((76, 79, 83, 88))]))
P, AC, OCT, K, FX = TEMA[F]; corte = L[K]-.5
for k, t0 in enumerate(np.arange(0, DUR, P)):
    a = AC[k//8 % 4]; viva = t0 > L[1]; fin = t0 > L[K]
    if k % 8 == 0: [put(music, pad(m, P*8+.4), t0, .07) for m in a]
    put(music, bell(a[(0, 1, 2, 1, 2, 0, 1, 2)[k % 8]]+OCT, .4)*np.exp(-span(.4)*7), t0, .3 if viva else .2, .3+.4*(k % 2))
    if k % 4 in (0, 3): put(music, bajo(a[0]-12), t0, .4)
    if viva and k % 4 == 0: put(music, bombo, t0, .9)
    if viva and k % 2: put(music, ruido(.05, 7000, 'high')*np.exp(-span(.05)*70), t0, .22 if k//32 % 2 or fin else .12)
g = np.ones(N); i, j = round(corte*SR), round(L[K]*SR); g[i:j] = 0; g[i-1500:i] = np.linspace(1, 0, 1500); g[-round(.35*SR):] *= np.linspace(1, 0, round(.35*SR)); music *= g; FX()
for t0 in L[1:]: zas(t0, .3, .16)
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', F+'.wav', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32)
v = np.r_[v, np.zeros(N)][:N]; v = np.tanh(v/np.abs(v).max()*2.4)*.8
env = np.abs(lfilter([1/6000], [1, 1/6000-1], np.abs(v))); bed = (music*.25+fx*.3)*(1-.55*np.clip(env*9, 0, 1)); on = env > .02
db = lambda x: 20*np.log10(np.sqrt((x**2).mean())); mix = v+bed
def lufs(x): r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
k = 1
for _ in range(4): out = .84*np.tanh(mix*k/.84); k *= 10**((-14-lufs(out))/20)
out = .84*np.tanh(mix*k/.84); assert np.isfinite(out).all() and out.shape == (2, N)
print(f'{F}: voz sobre el resto {db(v[on])-db(bed.mean(0)[on]):.1f} dB, {lufs(out):.1f} LUFS, pico {20*np.log10(np.abs(out).max()):.1f} dB, {DUR} s')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', f'build/{F}.wav'], input=out.T.astype(np.float32).tobytes(), check=True)
