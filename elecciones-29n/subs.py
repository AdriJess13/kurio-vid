# Each chunk: (spoken text, subtitle text). "|" after a chunk = punctuation pause expected.
C = """Elecciones del veintinueve de noviembre:#Elecciones del 29 de noviembre:|
gana el PP...#gana el PP…|
pero no puede gobernar solo.#pero no puede gobernar solo.|
¿Qué pasa ahora?#¿Qué pasa ahora?|
El PP de Feijóo saca#El PP de Feijóo saca
ciento treinta y dos escaños,#132 escaños,|
cinco menos que en 2023.#cinco menos que en 2023.|
El PSOE se queda en ciento dieciséis.#El PSOE se queda en 116.|
Y Vox se dispara:#Y Vox se dispara:|
de treinta y tres a cincuenta y dos diputados.#de 33 a 52 diputados.|
La mayoría absoluta está en ciento setenta y seis.#La mayoría absoluta está en 176.|
PP y Vox juntos,#PP y Vox juntos,|
con los dos diputados de UPN,#con los 2 diputados de UPN,|
suman ciento ochenta y seis.#suman 186.|
La llave, por tanto,#La llave, por tanto,|
la tiene Abascal.#la tiene Abascal.|
Ahora toca negociar#Ahora toca negociar
lo que sería la primera coalición#lo que sería la primera coalición
de PP y Vox en el Gobierno de España.#de PP y Vox en el Gobierno de España.|
Y hay fricciones:#Y hay fricciones:|
el programa,#el programa,|
y el reparto de ministerios.#y el reparto de ministerios.|
El PP ya ha fijado sus líneas rojas:#El PP ya ha fijado sus líneas rojas:|
nada que contradiga su programa;#nada que contradiga su programa;|
el pacto de Estado#el pacto de Estado
contra la violencia de género no se toca;#contra la violencia de género no se toca;|
y los cargos,#y los cargos,|
según los votos de cada partido.#según los votos de cada partido.|
El calendario:#El calendario:|
las nuevas Cortes se constituyen#las nuevas Cortes se constituyen
el veintitrés de diciembre.#el 23 de diciembre.|
Después,#Después,|
ronda de consultas con el Rey,#ronda de consultas con el Rey,|
y la investidura de Feijóo,#y la investidura de Feijóo,|
que podría irse a final de año.#que podría irse a final de año.|
Si la investidura fracasa,#Si la investidura fracasa,|
empieza una cuenta atrás de dos meses...#empieza una cuenta atrás de 2 meses…|
antes de una posible repetición electoral.#antes de una posible repetición electoral.|
Síguenos#Síguenos
para no perderte nada.#para no perderte nada.|"""
chunks=[]
for line in C.split("\n"):
    pause=line.endswith("|"); line=line.rstrip("|")
    s,d=line.split("#"); chunks.append([s,d,pause])
sil=[tuple(map(float,l.split())) for l in open("sil.txt")]
# speech segments
segs=[];t=0.0
for a,b in sil:
    if a>t+0.05: segs.append((t,a))
    t=b
# group chunks into phrases ending at pause; assign phrases to speech segments by DP on char-length vs duration
phrases=[];cur=[]
for c in chunks:
    cur.append(c)
    if c[2]: phrases.append(cur);cur=[]
L=[sum(len(c[0]) for c in p) for p in phrases]
D=[b-a for a,b in segs]
rate=sum(L)/sum(D)
import functools,math
n,m=len(phrases),len(segs)
INF=1e18
# dp[i][j]: best cost assigning first i phrases to first j segments; each phrase gets a contiguous group of >=1 segments
dp=[[INF]*(m+1) for _ in range(n+1)];bk=[[0]*(m+1) for _ in range(n+1)];dp[0][0]=0
for i in range(1,n+1):
    for j in range(1,m+1):
        for k in range(i-1,j):
            if dp[i-1][k]>=INF: continue
            dur=sum(D[k:j]); c=dp[i-1][k]+(math.log((L[i-1]/rate+0.05)/(dur+0.05)))**2
            if c<dp[i][j]: dp[i][j]=c;bk[i][j]=k
j=m;asg=[None]*n
for i in range(n,0,-1):
    k=bk[i][j];asg[i-1]=(k,j);j=k
def fmt(t):
    h=int(t//3600);mi=int(t%3600//60);s=t%60;return f"{h}:{mi:02d}:{s:05.2f}"
ev=[]
for p,(k,j) in zip(phrases,asg):
    sg=segs[k:j];tot=sum(b-a for a,b in sg);tl=sum(len(c[0]) for c in p)
    def at(x):  # map fraction of speech to time
        x*=tot
        for a,b in sg:
            if x<=b-a: return a+x
            x-=b-a
        return sg[-1][1]
    acc=0
    for c in p:
        st=at(acc/tl); acc+=len(c[0]); en=at(acc/tl)
        ev.append([st,en,c[1]])
for i in range(len(ev)-1):  # keep visible until next, if gap small
    if ev[i+1][0]-ev[i][1]<0.6: ev[i][1]=ev[i+1][0]
head="""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Inter,62,&H00FFFFFF,&H00FFFFFF,&H00000000,&H66000000,1,0,0,0,100,100,0,0,3,18,0,2,110,110,250,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
with open("subtitulos.ass","w") as f:
    f.write(head)
    for s,e,t in ev: f.write(f"Dialogue: 0,{fmt(s)},{fmt(e)},Sub,,0,0,0,,{t}\n")
# also SRT for platforms
def srt(t):
    ms=int(round(t*1000));return f"{ms//3600000:02d}:{ms//60000%60:02d}:{ms//1000%60:02d},{ms%1000:03d}"
with open("subtitulos.srt","w") as f:
    for i,(s,e,t) in enumerate(ev,1): f.write(f"{i}\n{srt(s)} --> {srt(e)}\n{t}\n\n")
for s,e,t in ev: print(f"{s:6.2f}-{e:6.2f} {t}")
