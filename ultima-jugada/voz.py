# Voces gratuitas (edge-tts): deja <video>.wav y <video>.json con el tiempo de cada palabra
import asyncio, json, os, subprocess, sys, certifi, numpy as np
if os.path.exists('/root/.ccr/ca-bundle.crt'): certifi.where = lambda: '/root/.ccr/ca-bundle.crt'  # entorno en la nube
import edge_tts
SR = 44100
from guiones import F
async def di(t):
    mp3, ws = b'', []
    async for c in edge_tts.Communicate(t, voice='es-ES-AlvaroNeural', rate='+14%', boundary='WordBoundary', proxy=os.environ.get('HTTPS_PROXY')).stream():
        if c['type'] == 'audio': mp3 += c['data']
        elif c['type'] == 'WordBoundary': ws.append([c['offset']/1e7, (c['offset']+c['duration'])/1e7])
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=mp3, capture_output=True, check=True).stdout, np.float32)
    toks = t.split(); assert len(toks) == len(ws), (t, len(toks), len(ws))
    for i in range(len(ws)-1, 0, -1):  # pausas entre frases, a 0,2 s
        q = ws[i][0]-ws[i-1][1]-.2
        if q > .04:
            m = (ws[i][0]+ws[i-1][1])/2; x = np.r_[x[:round((m-q/2)*SR)], x[round((m+q/2)*SR):]]
            for w in ws[i:]: w[0] -= q; w[1] -= q
    a = max(0, ws[0][0]-.03); x = x[round(a*SR):round((ws[-1][1]+.08)*SR)].copy(); f = np.linspace(0, 1, 300); x[:300] *= f; x[-300:] *= f[::-1]
    return x, [[k, p-a, q-a] for k, (p, q) in zip(toks, ws)]
async def main():
    async def uno(n, fr):
        X, W, L, t = [], [], [], 0
        for s, p in fr:
            x, ws = await di(s); L.append(round(t, 2)); W += [[k, round(a+t, 2), round(b+t, 2), len(L)-1] for k, a, b in ws]
            X += [x, np.zeros(round(p*SR), np.float32)]; t = sum(map(len, X))/SR
        d = np.ceil(t*30)/30; X = np.concatenate(X)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', n+'.wav'], input=X.tobytes(), check=True)
        json.dump({'dur': round(d, 4), 'lines': L, 'words': W}, open(n+'.json', 'w', encoding='utf8'), ensure_ascii=False)
        print(n, round(d, 2))
    await asyncio.gather(*(uno(n, f) for n, f in F.items() if n in (sys.argv[1:] or F)))
asyncio.run(main())
