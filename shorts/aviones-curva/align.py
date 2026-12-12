from faster_whisper import WhisperModel
import json,re,difflib,librosa
y,_=librosa.load('voz_final.wav',sr=16000)
m=WhisperModel("small", device="cpu", compute_type="int8")
segs,_=m.transcribe(y, language="es", word_timestamps=True, initial_prompt="Groenlandia, África, 1569.")
raw=[{'w':w.word.strip(),'s':w.start,'e':w.end} for s in segs for w in s.words if w.word.strip()]
print(' '.join(r['w'] for r in raw))
sw=open('guion1.txt').read().replace('mil quinientos sesenta y nueve','1569').replace('...','…').split()
norm=lambda s:re.sub(r'[^a-záéíóúñü0-9]','',s.lower())
sm=difflib.SequenceMatcher(a=[norm(r['w']) for r in raw],b=[norm(w) for w in sw],autojunk=False)
times=[None]*len(sw)
for tag,i1,i2,j1,j2 in sm.get_opcodes():
    if tag=='equal' or (i2-i1)==(j2-j1):
        for k in range(j2-j1): times[j1+k]=(raw[i1+k]['s'],raw[i1+k]['e'])
    elif i2>i1:
        s0,e0=raw[i1]['s'],raw[i2-1]['e'];n=j2-j1
        for k in range(n): times[j1+k]=(s0+(e0-s0)*k/n,s0+(e0-s0)*(k+1)/n)
for i,t in enumerate(times):
    if t is None:
        p=next(times[j] for j in range(i-1,-1,-1) if times[j]); times[i]=(p[1],p[1]+0.2)
out=[{'w':w,'s':round(t[0],3),'e':round(t[1],3)} for w,t in zip(sw,times)]
groups=[];cur=[]
for i,w in enumerate(out):
    cur.append(i)
    if re.search(r'[.,;:?!…]$',w['w']) or (i+1<len(out) and out[i+1]['s']-w['e']>0.25) or len(cur)>=3: groups.append(cur);cur=[]
if cur: groups.append(cur)
json.dump({'words':out,'groups':groups},open('timing.json','w'),ensure_ascii=False)
