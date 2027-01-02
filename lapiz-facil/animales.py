# Los animales de la serie «¿qué animal sale de un N?» (los anima numeros.py). Unidades: píxeles del Short con zoom 1, origen en el centro del dibujo.
import numpy as np
def C(*P, n=14):
    """curva que pasa por todos los puntos"""
    P = np.array(P, float); Q = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); u = np.linspace(0, 1, n, endpoint=False)[:, None]; o = []
    for a, b, c, d in zip(Q, Q[1:], Q[2:], Q[3:]): o.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u**2+(3*b-a-3*c+d)*u**3))
    return np.vstack(o+[P[-1:]])
def K(*P):
    """polígono con las esquinas redondeadas"""
    P = np.array(P, float)
    for _ in range(3): B = np.roll(P, -1, 0); P = np.stack([.75*P+.25*B, .25*P+.75*B], 1).reshape(-1, 2)
    return np.vstack([P, P[:1]])
def E(x, y, a, b=None, a0=-90, a1=270):
    q = np.radians(np.linspace(a0, a1, 60)); return np.stack([x+a*np.cos(q), y+(b or a)*np.sin(q)], 1)
esp = lambda P: P*[-1, 1]
def T(P, *tapan, w=11): return dict(P=P, tapan=tapan, w=w)       # trazo; no se dibuja donde lo tapan esas formas
def S(P): return dict(P=P, solido=True)                           # zona rellena de negro
def O(x, y, r): return dict(ojo=(x, y, r))
# seg: (texto de la voz, segundos mínimos, título, tira (sale en la última palabra; con «!» desde el principio), cámara x y zoom, trazos)
A = {}
# ---------- 0: pingüino ----------
cuerpo = E(0, 20, 235, 290); cara = C((-120,250),(-178,120),(-150,0),(-168,-90),(-110,-165),(-40,-150),(0,-95),(40,-150),(110,-165),(168,-90),(150,0),(178,120),(120,250))
barr = np.vstack([cara, C((120,250),(0,292),(-120,250))]); pico = K((-52,-58),(0,-74),(52,-58),(0,14))
ala = C((-214,-70),(-300,20),(-345,140),(-318,178),(-262,140),(-222,95)); pie = K((-150,292),(-160,350),(-165,372),(-40,372),(-35,350),(-50,300))
buf = K((-196,38),(0,100),(196,38),(206,92),(0,160),(-206,92)); cab = K((60,130),(130,112),(150,250),(82,262))
A["0"] = dict(nom="cero", animal="PINGÜINO", art="UN", num=E(0,0,150,255), fin=cuerpo, dudas=("BÚHO","POLLITO","PINGÜINO"), otros="¿PINGÜINO O POLLITO?", cam=(0,20,1.1), seg=[
 ("Aplástalo un poco, y ya tienes la barriga.", 2.6, "APLÁSTALO", "= BARRIGA", (0,0,1), []),
 ("Una curva por dentro, y sale la cara.", 2.6, "UNA CURVA", "= CARA", (0,30,1.2), [T(cara)]),
 ("Dos círculos con un puntito blanco. Los ojos.", 2.9, "DOS CÍRCULOS", "= OJOS", (0,-60,1.9), [O(-88,-58,31), O(88,-58,31)]),
 ("Un triángulo pequeño. El pico.", 1.9, "UN TRIÁNGULO", "= PICO", (0,-30,1.7), [T(pico)]),
 ("Pero todavía puede ser un búho, un pollito, o un pingüino.", 3.6, "¿QUÉ ES?", None, (0,0,.95), []),
 ("La respuesta está a los dos lados.", 2.0, "ESTÁ A LOS", "DOS LADOS", (0,0,1.05), []),
 ("¡Las aletas!", 1.6, None, "!¡LAS ALETAS!", (0,20,1.05), [T(ala, cuerpo), T(esp(ala), cuerpo)]),
 ("Dos patas,", 1.5, None, "!DOS PATAS", (0,60,1.05), [T(pie, cuerpo), T(esp(pie), cuerpo)]),
 ("una bufanda,", 2.0, None, "!UNA BUFANDA", (0,40,1.15), [T(buf), T(cab, buf)]),
 ], pistas=[[C((-150,-200),(-190,-330),(-60,-262)), C((150,-200),(190,-330),(60,-262))], [C((-10,-268),(-60,-350),(-10,-335)), C((0,-268),(0,-380),(26,-330)), C((10,-268),(70,-345),(40,-300))]],
 halo=[(-280,60,150),(280,60,150)], color=[("#f59a2c",[pie,esp(pie)]),("#40609c",[ala,esp(ala),cuerpo]),("#f4f7fa",[barr]),("#f59a2c",[pico]),("#e5483f",[cab,buf]),("#f19ab0",[E(-128,6,27,19),E(128,6,27,19)])])
# ---------- 2: cisne ----------
n2 = C((-135,-190),(-100,-285),(0,-320),(105,-255),(85,-120),(-30,30),(-140,175),(-138,200),(0,200),(160,200)); f2 = C((-168,-228),(-118,-306),(-10,-318),(66,-240),(56,-120),(0,-20),(6,72),(110,110),(245,60),(330,-40))
bajo = C((-168,-222),(-150,-182),(-85,-172),(-36,-196),(-52,-110),(-140,0),(-190,130),(-140,262),(20,318),(180,290),(300,170),(330,-40))
sil = np.vstack([f2, bajo[::-1]]); picoC = K((-150,-262),(-164,-196),(-268,-160),(-262,-182)); mas = K((-166,-240),(-104,-244),(-150,-192),(-168,-196))
al1 = C((-20,110),(40,30),(150,-60),(300,-130),(262,-50),(292,-46),(236,30),(262,40),(190,110),(206,126),(120,190),(30,190),(-20,110)); ol = lambda y, x0, x1: C(*[(x, y+(16 if i%2 else -8)) for i, x in enumerate(range(x0, x1, 45))])
agua = K((-360,268),(0,250),(390,268),(370,350),(200,392),(-180,392),(-350,350))
A["2"] = dict(nom="dos", animal="CISNE", art="UN", num=n2, fin=f2, dudas=("PATO","DINOSAURIO","CISNE"), otros="¿CISNE O DINOSAURIO?", cam=(20,30,1.1), seg=[
 ("Súbele la punta, y ya tienes el cuello.", 2.6, "SÚBELE LA PUNTA", "= CUELLO", (40,-40,1), []),
 ("Una curva muy larga por debajo. El cuerpo.", 3.2, "CURVA LARGA", "= CUERPO", (40,0,1), [T(bajo)]),
 ("Un círculo con un puntito blanco. El ojo.", 2.7, "UN CÍRCULO", "= OJO", (-60,-220,2.3), [O(-62,-246,24)]),
 ("Un triángulo. El pico.", 1.9, "UN TRIÁNGULO", "= PICO", (-110,-210,2), [T(picoC, sil)]),
 ("Pero todavía puede ser un pato, un dinosaurio, o un cisne.", 3.7, "¿QUÉ ES?", None, (30,0,.95), []),
 ("La respuesta está en su espalda.", 1.9, "ESTÁ EN", "SU ESPALDA", (50,0,1.05), []),
 ("¡Las alas!", 2.0, None, "!¡LAS ALAS!", (70,20,1.05), [T(al1), T(C((60,120),(130,60),(210,10))), T(C((80,155),(140,115),(200,80)))]),
 ("Un antifaz negro,", 1.6, None, "!UN ANTIFAZ", (-90,-200,1.7), [S(mas)]),
 ("unas olas,", 1.7, None, "!UNAS OLAS", (20,30,1), [T(ol(300,-370,-170)), T(ol(300,250,410)), T(ol(356,-230,290))]),
 ], pistas=[[C((-168,-215),(-262,-228),(-300,-190),(-250,-160),(-160,-190)), C((330,-40),(372,-90),(300,-80))], [K((40,110),(100,-40),(150,110)), K((150,105),(215,-50),(245,70)), K((245,70),(320,-90),(318,0)), K((58,-260),(170,-215),(60,-150))]],
 halo=[(170,20,190)], color=[("#7cc4ea",[agua]),("#dfe7f3",[sil]),("#ffffff",[al1]),("#f58a2c",[picoC]),("#f19ab0",[E(-92,-200,19,12)])])
# ---------- 5: caballito de mar ----------
n5 = C((135,-275),(20,-275),(-100,-275),(-108,-170),(-116,-70),(0,-115),(130,-50),(160,90),(80,225),(-60,250),(-150,190)); f5 = C((215,-262),(130,-246),(42,-222),(-6,-168),(-4,-110),(84,-52),(134,50),(92,160),(6,246),(6,330),(62,356),(104,322),(76,290))
atras = C((215,-262),(236,-288),(214,-314),(118,-322),(62,-392),(-50,-408),(-140,-334),(-146,-210),(-158,-90),(-146,50),(-106,170),(-92,290),(-58,388),(40,440),(150,404),(178,304),(126,238),(76,290))
sil5 = np.vstack([f5, atras[::-1]]); al5 = K((-120,-110),(-150,-130),(-252,-120),(-222,-66),(-266,-30),(-222,6),(-242,52),(-140,56),(-120,50)); tr5 = [K((-138,-338),(-160,-420),(-86,-396)), K((-82,-396),(-52,-486),(-8,-406)), K((-2,-406),(58,-468),(62,-388))]
ray = [C((-30,-88),(20,-60),(96,-38)), C((-46,-16),(30,14),(128,18)), C((-46,64),(30,92),(128,86)), C((-40,142),(20,164),(88,164))]
bar5 = np.vstack([C((-4,-110),(84,-52),(134,50),(92,160),(6,246)), C((6,246),(-36,170),(-52,60),(-44,-40),(-4,-110))])
A["5"] = dict(nom="cinco", animal="CABALLITO DE MAR", art="UN", num=n5, fin=f5, dudas=("DRAGÓN","PÁJARO","CABALLITO"), otros="¿CABALLITO O DRAGÓN?", cam=(-20,-10,.96), seg=[
 ("Enróscale la punta, y ya tienes la cola.", 2.6, "ENRÓSCALA", "= COLA", (0,20,.95), []),
 ("Una curva muy larga por detrás. El cuerpo.", 3.3, "CURVA LARGA", "= CUERPO", (0,10,.92), [T(atras)]),
 ("Un círculo con un puntito blanco. El ojo.", 2.7, "UN CÍRCULO", "= OJO", (10,-300,2), [O(2,-312,33)]),
 ("Unas rayas. La barriga.", 2.1, "UNAS RAYAS", "= BARRIGA", (0,-70,1.05), [T(r) for r in ray]),
 ("Pero todavía puede ser un dragón, un pájaro, o un caballito de mar.", 4.1, "¿QUÉ ES?", None, (-10,10,.88), []),
 ("La respuesta está en su espalda.", 1.9, "ESTÁ EN", "SU ESPALDA", (-40,10,1), []),
 ("¡La aleta!", 1.9, None, "!¡LA ALETA!", (-60,0,1.1), [T(al5, sil5), T(C((-160,-66),(-196,-66))), T(C((-162,-28),(-206,-28))), T(C((-156,8),(-194,8)))]),
 ("Tres picos en la cabeza,", 2.0, None, "!TRES PICOS", (0,-260,1.35), [T(p, sil5) for p in tr5]),
 ("un moflete,", 1.3, None, "!UN MOFLETE", (30,-260,1.6), [T(E(40,-262,24,16,-60,260), w=8)]),
 ], pistas=[[C((-150,-90),(-330,-200),(-370,-40),(-300,-60),(-260,20),(-215,-20),(-152,40)), C((232,-292),(300,-330),(290,-280),(350,-270),(292,-240),(232,-272))], [C((-20,-10),(-120,-60),(-250,40),(-140,130),(-20,60)), K((205,-318),(300,-280),(205,-255))]],
 halo=[(-215,-30,160)], color=[("#f0923c",[al5,*tr5]),("#ffc94d",[sil5]),("#ffeeb8",[bar5]),("#f19ab0",[E(40,-262,26,18)])])
# ---------- 7: jirafa ----------
n7 = C((-150,-250),(0,-250),(140,-250),(150,-235),(70,-60),(0,100),(-50,270)); f7 = C((-216,-262),(-110,-310),(20,-352),(96,-318),(108,-200),(112,-20),(150,90))
mor = C((-216,-262),(-262,-226),(-256,-172),(-190,-150),(-90,-170),(-4,-150),(8,-60),(4,50),(-20,120))
cue = np.vstack([f7, mor[::-1]]); cuern = [np.vstack([C((8,-344),(-6,-420)), E(-6,-440,22,20,90,450), C((14,-422),(32,-350))]), np.vstack([C((62,-344),(66,-424)), E(76,-444,22,20,120,480), C((88,-426),(88,-326))])]
ore = K((96,-300),(140,-350),(226,-350),(176,-262),(104,-256)); cu7 = K((-20,60),(-30,140),(-42,250),(-46,418),(26,418),(34,300),(120,306),(226,300),(232,418),(304,418),(308,260),(306,120),(210,90),(150,60),(60,40))
man = [K((40,-150),(94,-160),(96,-90),(50,-84)), K((20,-50),(66,-60),(74,0),(24,14)), K((84,-40),(108,-46),(118,30),(86,30)), K((20,80),(96,62),(104,130),(30,150)), K((140,130),(214,120),(224,190),(150,200)), K((236,150),(290,150),(294,220),(246,226)), K((50,180),(120,176),(116,240),(56,244)), K((160,226),(224,214),(222,276),(166,280)), K((-28,200),(14,196),(16,256),(-30,262))]
co7 = C((300,140),(356,170),(364,250)); bor = K((344,236),(384,236),(394,316),(362,340),(338,310))
A["7"] = dict(nom="siete", animal="JIRAFA", art="UNA", num=n7, fin=f7, dudas=("CABALLO","LLAMA","JIRAFA"), otros="¿JIRAFA O CABALLO?", cam=(60,-10,.98), seg=[
 ("Empújalo por abajo, y ya tienes el cuello.", 2.6, "UN EMPUJÓN", "= CUELLO", (0,-60,1), []),
 ("Una curva por debajo. El hocico.", 2.8, "UNA CURVA", "= HOCICO", (-40,-110,1.15), [T(mor)]),
 ("Un círculo con un puntito blanco. El ojo.", 2.7, "UN CÍRCULO", "= OJO", (-50,-250,2.1), [O(-40,-262,31)]),
 ("Una curva pequeña. La sonrisa.", 2.1, "CURVA PEQUEÑA", "= SONRISA", (-120,-220,1.9), [T(C((-240,-196),(-196,-184),(-148,-196),(-126,-222))), T(E(-214,-232,5,7,0,360), w=9)]),
 ("Pero todavía puede ser un caballo, una llama, o una jirafa.", 3.7, "¿QUÉ ES?", None, (0,-110,1), []),
 ("La respuesta está encima de su cabeza.", 2.0, "ESTÁ ENCIMA", "DE SU CABEZA", (0,-170,1.15), []),
 ("¡Los cuernos!", 2.1, None, "!¡LOS CUERNOS!", (0,-210,1.3), [T(c, cue) for c in cuern]+[T(ore, cue)]),
 ("Un cuerpo con patas,", 2.6, None, "!CUERPO Y PATAS", (60,0,.92), [T(cu7, cue), T(co7), T(bor)]),
 ("muchas manchas,", 2.6, None, "!MUCHAS MANCHAS", (60,-10,1), [T(m, w=8) for m in man]),
 ], pistas=[[C((110,-330),(190,-250),(150,-190),(196,-120),(150,-70),(180,10),(130,40)), K((60,-350),(80,-440),(108,-320))], [K((10,-350),(0,-470),(48,-440),(50,-352)), C((0,-350),(-50,-380),(-20,-330)), C((110,-220),(150,-180),(112,-150),(152,-110),(114,-80),(152,-40),(118,0))]],
 halo=[(40,-430,140)], color=[("#ffd05a",[ore,cu7,cue,*cuern]),("#b8713a",[*man,bor,E(-6,-440,22,20),E(76,-444,22,20)]),("#f19ab0",[E(-88,-200,24,16)])])
# ---------- 9: elefante ----------
c9 = E(20,-130,165,165,0,-360); n9 = np.vstack([E(0,-110,135,135,0,-360), C((135,-110),(130,20),(100,150),(20,270))]); f9 = np.vstack([c9, C((185,-130),(200,20),(196,130),(236,186),(286,164),(296,104))])
tro = C((66,29),(84,130),(112,226),(210,290),(320,256),(362,116),(330,92),(296,104)); trp = np.vstack([C((185,-130),(200,20),(196,130),(236,186),(286,164),(296,104)), tro[::-1]])
ore9 = C((-40,-284),(-150,-336),(-290,-290),(-330,-150),(-280,-10),(-180,40),(-90,-10)); in9 = C((-124,-262),(-210,-262),(-274,-200),(-272,-110),(-220,-40),(-140,-60)); cie9 = np.vstack([ore9, ore9[:1]])
cu9 = K((60,-20),(-120,-60),(-290,0),(-350,110),(-352,260),(-346,372),(-226,372),(-222,290),(-150,276),(-86,290),(-82,372),(38,372),(44,250),(100,150),(110,40)); un = [E(x,366,17,20,180,360) for x in (-318,-280,-244,-56,-20,16)]
A["9"] = dict(nom="nueve", animal="ELEFANTE", art="UN", num=n9, fin=f9, dudas=("PÁJARO","HORMIGUERO","ELEFANTE"), otros="¿ELEFANTE O PÁJARO?", cam=(-20,20,1.12), seg=[
 ("Estírale la punta, y ya tienes la nariz.", 2.6, "UN TIRÓN", "= NARIZ", (60,0,1), []),
 ("Otra curva al lado, y la nariz engorda.", 2.8, "OTRA CURVA", "= NARIZ GORDA", (100,40,1.15), [T(tro)]),
 ("Un círculo con un puntito blanco. El ojo.", 2.7, "UN CÍRCULO", "= OJO", (60,-120,2), [O(92,-140,33)]),
 ("Una curva pequeña. La sonrisa.", 2.0, "CURVA PEQUEÑA", "= SONRISA", (30,-70,1.8), [T(C((66,29),(20,10),(-26,-34))), T(C((-44,-26),(-28,-38),(-14,-52)))]),
 ("Pero todavía puede ser un pájaro, un oso hormiguero, o un elefante.", 4.2, "¿QUÉ ES?", None, (40,0,1), []),
 ("La respuesta está detrás de su cabeza.", 2.0, "ESTÁ DETRÁS", "DE SU CABEZA", (-20,-20,1.05), []),
 ("¡La oreja!", 1.9, None, "!¡LA OREJA!", (-40,-40,1.1), [T(ore9, c9), T(in9, c9, w=8)]),
 ("Un cuerpo con patas,", 2.6, None, "!CUERPO Y PATAS", (0,20,1), [T(cu9, c9, trp, cie9)]),
 ("una cola,", 1.8, None, "!UNA COLA", (-20,30,1), [T(C((-338,150),(-392,150),(-410,230))), T(C((-410,226),(-430,266),(-408,286),(-388,262),(-410,226)))]+[T(u, w=8) for u in un]),
 ], pistas=[[C((-140,-90),(-280,-190),(-330,-60),(-230,30),(-110,-20)), K((-20,-288),(-40,-380),(20,-330),(60,-400),(66,-288))], [K((-135,-70),(-230,-110),(-360,0),(-400,180),(-280,120),(-130,-10)), K((-60,-270),(-110,-350),(-30,-330),(-10,-290))]],
 halo=[(-215,-140,170)], color=[("#93aecb",[cu9]),("#7f9cbd",[cie9]),("#f2a9bb",[in9]),("#a3bdd8",[c9,trp]),("#f19ab0",[E(20,-62,28,19)])])
# ---------- 10: avestruz (dos trazos: el 1 y el 0) ----------
n10 = [C((-215,-165),(-165,-212),(-122,-262),(-117,-255),(-116,-120),(-116,60),(-116,262)), E(85,3,120,258,-90,270)]; cu10 = E(90,60,215,135,0,360)
f10 = [C((-268,-318),(-222,-372),(-152,-386),(-106,-330),(-104,-220),(-92,-110),(-52,-44)), cu10]
fr10 = C((-268,-318),(-312,-292),(-334,-262),(-292,-244),(-215,-250),(-176,-226),(-172,-140),(-162,-40),(-122,32)); cue10 = np.vstack([f10[0], fr10[::-1]])
pat = K((8,170),(0,290),(10,378),(-64,392),(-60,420),(62,420),(60,388),(46,378),(38,290),(52,170)); pa10 = [pat, pat+[120,0]]
plu10 = [K((235,-60),(345,-150),(420,-95),(290,30)), K((280,0),(440,-45),(460,35),(300,80)), K((280,60),(410,75),(400,145),(240,140))]
al10 = C((-34,30),(50,-20),(160,-8),(262,58),(186,66),(208,100),(118,92),(116,128),(30,100),(-34,30)); pel = [C((-202,-379),(-214,-418),(-246,-440)), C((-180,-385),(-184,-428),(-178,-458)), C((-158,-385),(-146,-424),(-116,-440))]
A["10"] = dict(nom="diez", animal="AVESTRUZ", art="UN", num=n10, fin=f10, dudas=("PATO","DINOSAURIO","AVESTRUZ"), otros="¿AVESTRUZ O DINOSAURIO?", cam=(50,0,.98), seg=[
 ("Tumba el cero, y ya tienes la barriga.", 2.6, "TUMBA EL CERO", "= BARRIGA", (30,-40,1), []),
 ("Una curva muy larga junto al uno. El cuello.", 3.0, "CURVA LARGA", "= CUELLO", (-20,-110,1.15), [T(fr10)]),
 ("Un círculo con un puntito blanco. El ojo.", 2.7, "UN CÍRCULO", "= OJO", (-170,-270,2.1), [O(-204,-316,27)]),
 ("Una curva pequeña. La sonrisa.", 2.0, "CURVA PEQUEÑA", "= SONRISA", (-180,-260,2), [T(C((-328,-266),(-290,-264),(-252,-272),(-230,-294)), w=9)]),
 ("Pero todavía puede ser un pato, un dinosaurio, o un avestruz.", 3.8, "¿QUÉ ES?", None, (40,-60,1), []),
 ("La respuesta está debajo de su barriga.", 2.0, "ESTÁ DEBAJO", "DE SU BARRIGA", (50,-10,1), []),
 ("¡Unas patas larguísimas!", 2.2, None, "!¡PATAS LARGAS!", (70,40,1.05), [T(p, cu10) for p in pa10]),
 ("Un ala y muchas plumas,", 2.6, None, "!ALA Y PLUMAS", (100,20,1.05), [T(al10)]+[T(p, cu10) for p in plu10]),
 ("tres pelos en la cabeza,", 2.0, None, "!TRES PELOS", (-120,-250,1.6), [T(p) for p in pel]),
 ], pistas=[[K((-262,-304),(-400,-300),(-420,-250),(-280,-246)), K((280,10),(390,-70),(370,60),(290,90)), C(*[(x, 150+(16 if i%2 else -12)) for i, x in enumerate(range(-280,440,50))])], [C((296,20),(390,70),(480,0),(440,120),(340,160),(262,140)), K((-90,-230),(-20,-200),(-86,-150)), K((40,-72),(80,-160),(130,-74)), K((150,-64),(205,-140),(240,-36)), K((-30,160),(-36,270),(50,270),(50,190)), K((140,190),(140,270),(226,270),(220,160))]],
 halo=[(90,290,190)], color=[("#f6b48f",pa10),("#f7f1ea",plu10),("#f9bd9f",[cue10]),("#8a7fa3",[cu10]),("#f7f1ea",[al10]),("#f5912f",[np.array([(-270,-317),(-312,-292),(-334,-262),(-292,-244),(-246,-248),(-250,-284)])]),("#f0849c",[E(-170,-280,18,12)])])
for n, d in A.items():
    una = d["art"] == "UNA"; a, b = d["otros"].strip("¿?").lower().split(" o ")
    d["seg"] = [(f"Con este {d['nom']} vas a dibujar un animal. ¿Cuál?", 2.9, "¿QUÉ ANIMAL", f"!SALE DE UN {n}?", (0,0,1.2), []), *d["seg"],
        (f"¡y es un{'a'*una} {d['animal'].lower()}!", 2.6, None, f"!¡ES {d['art']} {d['animal']}!", d["cam"], []),
        (f"¿{'La tuya' if una else 'El tuyo'} será {a} o {b}?", 2.2, "¿Y LA TUYA?" if una else "¿Y EL TUYO?", d["otros"], d["cam"], [])]
