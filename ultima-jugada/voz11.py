# Voz de ElevenLabs: python voz11.py <video>  ->  <video>.wav y <video>.json. Gasta creditos: guarda la respuesta en voz11/ y la reutiliza si el texto no cambia
import base64, hashlib, json, os, ssl, subprocess, sys, urllib.request, numpy as np
from guiones import F
SR, VOZ, MODELO, AJ = 44100, 'x4k8KkOawpk27IjyuQUf', 'eleven_flash_v2_5', {'stability': .42, 'similarity_boost': .8, 'style': .25, 'use_speaker_boost': True, 'speed': 1.1}
for n in sys.argv[1:]:
    fr = F[n]; T = ' '.join(a for a, _ in fr); os.makedirs('voz11', exist_ok=True); c = f'voz11/{n}-{hashlib.md5((T+VOZ+MODELO+str(AJ)).encode()).hexdigest()[:8]}.json'
    if not os.path.exists(c):
        r = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOZ}/with-timestamps?output_format=mp3_44100_128', json.dumps({'text': T, 'model_id': MODELO, 'language_code': 'es', 'voice_settings': AJ}).encode(), {'Content-Type': 'application/json', 'xi-api-key': os.environ.get('ELEVENLABS_API_KEY', 'proxy')})
        try: q = urllib.request.urlopen(r, timeout=110, context=ssl.create_default_context(cafile=next((p for p in ['/root/.ccr/ca-bundle.crt'] if os.path.exists(p)), None)))
        except urllib.error.HTTPError as e: sys.exit(e.read().decode()[:500])
        open(c, 'wb').write(q.read()); print(n, 'creditos:', q.headers.get('character-cost'))
    J = json.load(open(c, encoding='utf8')); A = J['alignment']; assert ''.join(A['characters']) == T
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], input=base64.b64decode(J['audio_base64']), capture_output=True, check=True).stdout, np.float32)
    ini, fin = A['character_start_times_seconds'], A['character_end_times_seconds']; ws, i = [], 0
    for l, (a, _) in enumerate(fr):
        for w in a.split(): k = len(w.rstrip('.,:?!')); ws.append([w, ini[i], fin[i+k-1], l]); i += len(w)+1
    e = np.sqrt(np.convolve(x**2, np.ones(882)/882, 'same')); mudo = lambda a, b: a+np.argmin(e[round(a*SR):max(round(b*SR), round(a*SR)+1)])/SR  # punto mas callado entre dos palabras
    X, W, L, t = [], [], [], 0
    for l, (_, p) in enumerate(fr):
        q = [w for w in ws if w[3] == l]; i = ws.index(q[0]); j = i+len(q)
        a = mudo(ws[i-1][2], q[0][1]) if i else 0; b = mudo(q[-1][2], ws[j][1]) if j < len(ws) else len(x)/SR
        y = x[round(a*SR):round(b*SR)]; v = np.where(e[round(a*SR):round(b*SR)] > .012)[0]; s0 = max(0, v[0]/SR-.04); s1 = min(len(y)/SR, v[-1]/SR+.08); y = y[round(s0*SR):round(s1*SR)].copy()
        q = [[w, max(0, f-a-s0), g-a-s0] for w, f, g, _ in q]
        for k in range(len(q)-1, 0, -1):  # pausas internas, a 0,24 s
            d = q[k][1]-q[k-1][2]-.24
            if d > .06:
                m = (q[k][1]+q[k-1][2])/2; y = np.r_[y[:round((m-d/2)*SR)], y[round((m+d/2)*SR):]]
                for w in q[k:]: w[1] -= d; w[2] -= d
        f = np.linspace(0, 1, 300); y[:300] *= f; y[-300:] *= f[::-1]
        L.append(round(t, 2)); W += [[w, round(a+t, 2), round(b+t, 2), l] for w, a, b in q]; X += [y, np.zeros(round(p*SR), np.float32)]; t = sum(map(len, X))/SR
    d = np.ceil(t*30)/30
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', n+'.wav'], input=np.concatenate(X).astype(np.float32).tobytes(), check=True)
    json.dump({'dur': round(d, 4), 'lines': L, 'words': W}, open(n+'.json', 'w', encoding='utf8'), ensure_ascii=False)
    print(n, round(d, 2), 's', L)
