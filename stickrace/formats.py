"""Guiones de los formatos nuevos (curiosidades, qué pasaría si, test, psicología)."""
from .story import CARMELO, ENZO, Story


def suenyo():
    return Story(
        "13_que_pasa_si_no_duermes", "CURIOSIDADES", "¿Qué le pasa a tu cuerpo si no duermes?",
        series_color="#3fa7ff", narrator=ENZO, scenes=[
            dict(say="¿Qué le pasa a tu cuerpo si dejas de dormir?",
                 line="¡Bah! Yo aguanto lo que sea.", pose="brag",
                 card=dict(icon="question", big="¿Sin dormir?")),
            dict(say="A las veinticuatro horas, tu cerebro va tan lento como si hubieras bebido alcohol.",
                 pose=("walk", {"speed": 70}),
                 card=dict(icon="clock", big="24 horas", small="Reflejos como si hubieras bebido")),
            dict(say="A las treinta y seis, la memoria empieza a fallar y todo te irrita.",
                 line="¿Dónde he dejado las llaves?", pose="sulk",
                 card=dict(icon="brain", big="36 horas", small="Falla la memoria y todo te molesta")),
            dict(say="A las cuarenta y ocho llegan los microsueños: tu cerebro se apaga unos segundos sin avisar.",
                 pose=("sit", {"sleep": True, "mouth": "o"}),
                 card=dict(icon="bed", big="48 horas", small="Microsueños: te apagas sin darte cuenta")),
            dict(say="Y a las setenta y dos, puedes empezar a ver cosas que no existen.",
                 line="¿Eso es... una jirafa?", pose="tremble",
                 card=dict(icon="eye", big="72 horas", small="Alucinaciones", color="#b07cff")),
            dict(say="El récord lo tiene Randy Gardner: once días sin dormir, en mil novecientos sesenta y cuatro.",
                 pose="lie", sfx=["thud"],
                 card=dict(icon="trophy", big="11 días", small="Randy Gardner, 1964", color="#ff8a3d")),
            dict(say="Mientras duermes, tu cerebro se limpia por dentro. Así que esta noche... a dormir.",
                 pose=("sit", {"sleep": True, "mouth": "smile"}), dark=True,
                 card=dict(icon="moon", big="Dormir limpia", small="Tu cerebro elimina residuos mientras duermes")),
            dict(say="Sígueme para más curiosidades.", pose="celebrate", hold=1.6,
                 card=dict(icon="bulb", big="¡Sígueme!", small="Una curiosidad nueva cada día")),
        ])


def luna():
    return Story(
        "14_que_pasaria_sin_luna", "¿QUÉ PASARÍA SI...?", "¿Qué pasaría si la Luna desapareciera?",
        series_color="#7a5cff", narrator=ENZO, scenes=[
            dict(say="¿Qué pasaría si la Luna desapareciera de repente?",
                 line="¡Eh! ¿Quién ha apagado la Luna?", pose="point", dark=True,
                 card=dict(icon="moon", big="¿Sin Luna?")),
            dict(say="Primero, las noches serían muchísimo más oscuras.",
                 pose="tremble", dark=True,
                 card=dict(icon="eye", big="Noches negras", small="Sin luz de luna, ni para ver el camino",
                           color="#7a5cff")),
            dict(say="Las mareas se quedarían en un tercio, más o menos: solo tiraría del mar el Sol.",
                 pose="stand",
                 card=dict(icon="wave", big="Mareas ÷3", small="Solo quedaría la fuerza del Sol", color="#3f8fe0")),
            dict(say="Muchos corales usan la luz de la Luna para saber cuándo reproducirse. Se quedarían sin reloj.",
                 pose=("sit", {"mouth": "frown"}),
                 card=dict(icon="fish", big="Sin reloj", small="Los corales se guían por la Luna",
                           color="#ff8a3d")),
            dict(say="Y lo más grave: la Luna estabiliza la inclinación de la Tierra. Sin ella, el eje podría "
                     "tambalearse durante millones de años, y el clima con él.",
                 line="¡Que me mareo!", pose="tremble",
                 card=dict(icon="earth", big="Eje loco", small="El clima cambiaría a lo bestia", color="#ff5a5f")),
            dict(say="Así que esta noche, mira a la Luna... y dale las gracias.",
                 line="¡Gracias, Luna!", pose="breathe", dark=True,
                 card=dict(icon="moon", big="Gracias, Luna", color="#e0a800")),
            dict(say="¿Qué hacemos desaparecer en el próximo vídeo? Dímelo en comentarios.",
                 pose="celebrate", hold=1.6,
                 card=dict(icon="question", big="¿Qué quitamos?", small="Dímelo en comentarios")),
        ])


def _quiz(num, k, q, options, answer, pick, ask, wrong, reveal, end_pose="sit"):
    base = dict(k=k, q=q, options=options, answer=answer, pick=pick, num=(num, 3))
    return [
        dict(say=ask, pose="stand", countdown=5, card=dict(base, state="ask")),
        dict(line=wrong, pose="brag", card=dict(base, state="pick")),
        dict(say=reveal, pose=end_pose, card=dict(base, state="reveal")),
    ]


def test():
    return Story(
        "15_test_3_preguntas", "TEST", "3 preguntas que casi todo el mundo falla",
        series_color="#ff5a5f", narrator=ENZO, scenes=[
            dict(say="Tres preguntas que casi todo el mundo falla. Tienes cinco segundos para cada una.",
                 line="¡Fácil! Las acierto todas.", pose="brag",
                 card=dict(icon="test", big="¿Te atreves?", small="5 segundos por pregunta", color="#ff5a5f")),
            *_quiz(1, "q1", "5 máquinas hacen 5 piezas en 5 minutos. ¿Cuánto tardan 100 máquinas en hacer 100 piezas?",
                   ["100 minutos", "5 minutos", "20 minutos"], 1, 0,
                   "Si cinco máquinas hacen cinco piezas en cinco minutos, ¿cuánto tardan cien máquinas en hacer "
                   "cien piezas?",
                   "¡Cien minutos, obvio!",
                   "Cinco minutos. Cada máquina tarda cinco minutos en hacer su pieza, da igual cuántas haya.",
                   end_pose="sulk"),
            *_quiz(2, "q2", "Un bate y una pelota cuestan 1,10 €. El bate cuesta 1 € más que la pelota. "
                            "¿Cuánto cuesta la pelota?",
                   ["10 céntimos", "5 céntimos", "1 euro"], 1, 0,
                   "Un bate y una pelota cuestan un euro con diez. El bate cuesta un euro más que la pelota. "
                   "¿Cuánto cuesta la pelota?",
                   "¡Diez céntimos!",
                   "Cinco céntimos. Si la pelota costara diez, el bate costaría uno con diez, y el total sería "
                   "uno con veinte.",
                   end_pose=("sit", {"mouth": "frown", "sweat": True})),
            *_quiz(3, "q3", "Unos nenúfares doblan su tamaño cada día. Tardan 48 días en cubrir el lago. "
                            "¿Cuántos tardan en cubrir la mitad?",
                   ["24 días", "47 días", "12 días"], 1, 0,
                   "Unos nenúfares doblan su tamaño cada día. Si tardan cuarenta y ocho días en cubrir el lago, "
                   "¿cuántos tardan en cubrir la mitad?",
                   "¡Veinticuatro!",
                   "Cuarenta y siete. Si se doblan cada día, el día antes de llenarlo estaban justo a la mitad.",
                   end_pose="lie"),
            dict(say="¿Cuántas has acertado tú? Dímelo en comentarios.",
                 line="Yo... ninguna.", pose="sulk", hold=1.6,
                 card=dict(icon="trophy", big="¿Cuántas?", small="Comenta: 0, 1, 2 o 3", color="#ff8a3d")),
        ])


def dunning_kruger():
    return Story(
        "16_efecto_dunning_kruger", "PSICOLOGÍA", "El efecto Dunning-Kruger",
        series_color="#38b27a", narrator=CARMELO, scenes=[
            dict(line="¡Esto lo domino, soy un experto!", line_first=True,
                 say="¿Conoces a alguien que no sabe nada... pero cree que lo sabe todo?", pose="brag",
                 card=dict(icon="question", big="¿Te suena?", color="#38b27a")),
            dict(say="En mil novecientos noventa y nueve, Dunning y Kruger pusieron a gente a hacer tests de lógica, "
                     "gramática y humor.",
                 pose=("sit", {"mouth": "flat"}),
                 card=dict(k="1999", icon="test", big="1999", small="Tests de lógica, gramática y humor",
                           color="#38b27a")),
            dict(say="Después, les pidieron que adivinaran su nota.", pose=("sit", {"mouth": "o"}),
                 card=dict(k="1999", icon="test", big="1999", small="...y que adivinaran su nota", color="#38b27a")),
            dict(say="Los que peor lo hicieron creían estar por encima de la media.",
                 line="¡Lo he clavado!", pose="brag",
                 card=dict(big="Los peores", bars=[("Creían", 62, "#ffd23f"), ("Sacaron", 12, "#ff5a5f")],
                           small="percentil: de 100 personas, cuántas superas", color="#ff5a5f")),
            dict(say="¿Por qué? Porque para darte cuenta de que lo haces mal, necesitas saber hacerlo bien.",
                 pose="point",
                 card=dict(icon="bulb", big="La trampa", small="Para ver tus errores, necesitas saber del tema",
                           color="#e0a800")),
            dict(say="Y al revés: los que más saben suelen subestimarse.",
                 line="Seguro que me ha salido fatal...", pose="tremble",
                 card=dict(big="Los mejores", bars=[("Creían", 75, "#ffd23f"), ("Sacaron", 87, "#38c98a")],
                           small="se veían peor de lo que eran", color="#38b27a")),
            dict(say="Así que, si a veces dudas de ti... quizá sabes más de lo que crees.",
                 pose="breathe",
                 card=dict(icon="heart", big="Dudar es buena señal", color="#ff5a7a")),
            dict(say="Sígueme para más psicología.", pose="celebrate", hold=1.6,
                 card=dict(icon="brain", big="¡Sígueme!", small="Psicología que te explica a ti mismo",
                           color="#38b27a")),
        ])


def corazon():
    return Story(
        "17_tu_corazon", "CURIOSIDADES", "Lo que hace tu corazón sin que te enteres",
        series_color="#3fa7ff", narrator=ENZO, scenes=[
            dict(say="Tu corazón está haciendo algo increíble ahora mismo, y ni te enteras.",
                 line="¿El mío? Si solo hace pum, pum.", pose="point",
                 card=dict(icon="heart", big="Pum, pum", color="#ff5a7a")),
            dict(say="Late unas cien mil veces al día. Sin descansos y sin que se lo pidas.",
                 pose=("run", {"speed": 380}),
                 card=dict(icon="clock", big="100.000", small="latidos cada día", color="#ff5a7a")),
            dict(say="Y en ese día mueve unos siete mil litros de sangre. Como para llenar unas treinta y cinco bañeras.",
                 line="¿Treinta y cinco bañeras?", pose="tremble",
                 card=dict(icon="wave", big="7.000 litros", small="al día: unas 35 bañeras", color="#3f8fe0")),
            dict(say="A lo largo de una vida, puede latir unos tres mil millones de veces.",
                 pose="stand",
                 card=dict(icon="trophy", big="3.000 millones", small="de latidos en una vida", color="#ff8a3d")),
            dict(say="Y tiene su propio marcapasos: una zona que genera la chispa eléctrica de cada latido. "
                     "Por eso no tienes que acordarte de hacerlo latir.",
                 pose="breathe",
                 card=dict(icon="bulb", big="Marcapasos", small="Tu corazón fabrica su propia electricidad",
                           color="#e0a800")),
            dict(say="Así que hoy, dale las gracias. Y sígueme para más curiosidades.",
                 line="¡Gracias, corazón!", pose="celebrate", hold=1.6,
                 card=dict(icon="heart", big="¡Sígueme!", small="Una curiosidad nueva cada día", color="#ff5a7a")),
        ])


def tierra_parada():
    return Story(
        "18_que_pasaria_si_la_tierra_se_parara", "¿QUÉ PASARÍA SI...?", "¿Qué pasaría si la Tierra dejara de girar?",
        series_color="#7a5cff", narrator=ENZO, scenes=[
            dict(say="¿Qué pasaría si la Tierra dejara de girar de golpe?",
                 line="¡Frena, frena, frena!", pose="tremble",
                 card=dict(icon="earth", big="¿Parada?", color="#7a5cff")),
            dict(say="En el ecuador, el suelo gira a unos mil seiscientos kilómetros por hora. Y tú con él.",
                 pose=("run", {"speed": 700}),
                 card=dict(icon="clock", big="1.600 km/h", small="Tu velocidad ahora mismo, en el ecuador",
                           color="#ff5a5f")),
            dict(say="Si el suelo se para, tú no. Todo lo que no esté bien sujeto saldría volando hacia el este.",
                 line="¡Aaaah!", pose="fall", sfx=["whoosh"],
                 card=dict(icon="wave", big="¡Todos volando!", small="Personas, casas, océanos...", color="#ff5a5f")),
            dict(say="Y aunque se parara poco a poco, un día duraría un año entero: seis meses de sol...",
                 pose="lie",
                 card=dict(k="dia", icon="moon", big="1 día = 1 año", small="6 meses de día...", color="#e0a800")),
            dict(say="...y seis meses de noche.", pose=("sit", {"mouth": "frown"}), dark=True,
                 card=dict(k="dia", icon="moon", big="1 día = 1 año", small="...y 6 meses de noche",
                           color="#e0a800")),
            dict(say="Además, los océanos se irían hacia los polos, y en medio quedaría un enorme continente seco.",
                 pose="point",
                 card=dict(icon="earth", big="Mares en los polos", small="Y un supercontinente en el ecuador",
                           color="#3f8fe0")),
            dict(say="Tranquilo: no va a pasar. ¿Qué hacemos parar en el próximo? Dímelo en comentarios.",
                 line="Menos mal...", pose="celebrate", hold=1.6,
                 card=dict(icon="question", big="¿Qué paramos?", small="Dímelo en comentarios")),
        ])


def test2():
    return Story(
        "19_test_trampa", "TEST", "3 preguntas trampa: ¿caes o no?",
        series_color="#ff5a5f", narrator=ENZO, scenes=[
            dict(say="Tres preguntas trampa. Cinco segundos para cada una. Lee bien.",
                 line="Esta vez no fallo ni una.", pose="brag",
                 card=dict(icon="test", big="¿Caes o no?", small="5 segundos por pregunta", color="#ff5a5f")),
            *_quiz(1, "t1", "En una carrera, adelantas al que va segundo. ¿En qué posición vas?",
                   ["Primero", "Segundo", "Tercero"], 1, 0,
                   "Vas en una carrera y adelantas al que va segundo. ¿En qué posición vas ahora?",
                   "¡Primero, claro!",
                   "Segundo. Has adelantado al segundo, así que ocupas su lugar. El primero sigue delante.",
                   end_pose="sulk"),
            *_quiz(2, "t2", "Un granjero tiene 15 ovejas. Mueren todas menos 9. ¿Cuántas le quedan?",
                   ["6 ovejas", "9 ovejas", "15 ovejas"], 1, 0,
                   "Un granjero tiene quince ovejas. Se mueren todas menos nueve. ¿Cuántas le quedan?",
                   "¡Seis!",
                   "Nueve. Mueren todas menos nueve: las que quedan son esas nueve.",
                   end_pose=("sit", {"mouth": "frown", "sweat": True})),
            *_quiz(3, "t3", "¿Cuántos animales de cada especie metió Moisés en el arca?",
                   ["2", "Ninguno", "7"], 1, 0,
                   "¿Cuántos animales de cada especie metió Moisés en el arca?",
                   "¡Dos! Uno y una.",
                   "Ninguno. El del arca era Noé, no Moisés. Casi nadie se da cuenta.",
                   end_pose="lie"),
            dict(say="¿Cuántas has acertado tú? Dímelo en comentarios.",
                 line="Cero otra vez...", pose="sulk", hold=1.6,
                 card=dict(icon="trophy", big="¿Cuántas?", small="Comenta: 0, 1, 2 o 3", color="#ff8a3d")),
        ])


def zeigarnik():
    return Story(
        "20_efecto_zeigarnik", "PSICOLOGÍA", "El efecto Zeigarnik",
        series_color="#38b27a", narrator=CARMELO, scenes=[
            dict(line="¿Por qué no paro de pensar en lo que tengo a medias?", line_first=True,
                 say="¿Te pasa que no puedes dejar de pensar en algo que dejaste sin terminar?",
                 pose=("sit", {"mouth": "frown"}),
                 card=dict(icon="brain", big="¿Te pasa?", color="#38b27a")),
            dict(say="La psicóloga Bluma Zeigarnik vio que los camareros recordaban perfectamente los pedidos "
                     "sin pagar...",
                 pose="stand",
                 card=dict(k="cam", icon="test", big="Los camareros", small="Recordaban los pedidos sin pagar",
                           color="#38b27a")),
            dict(say="...pero los olvidaban en cuanto el cliente pagaba.",
                 line="¿Qué me había pedido?", pose=("stand", {"mouth": "o"}),
                 card=dict(k="cam", icon="test", big="Los camareros", small="...y los olvidaban al cobrar",
                           color="#38b27a")),
            dict(say="Lo estudió en sus experimentos: las tareas interrumpidas se recuerdan mejor que las terminadas.",
                 pose="point",
                 card=dict(big="Se recuerdan más", bars=[("A medias", 90, "#ffd23f"), ("Hechas", 50, "#38c98a")],
                           small="Las tareas sin acabar se quedan en tu cabeza", color="#38b27a")),
            dict(say="Tu cerebro deja una pestaña abierta hasta que terminas. Por eso lo pendiente te ronda.",
                 pose="tremble",
                 card=dict(icon="bulb", big="Pestaña abierta", small="Lo pendiente no te deja en paz",
                           color="#e0a800")),
            dict(say="El truco: si te cuesta empezar algo, empieza solo dos minutos. Tu cerebro querrá terminarlo.",
                 line="¡Solo dos minutos!", pose=("run", {"speed": 420}),
                 card=dict(icon="clock", big="2 minutos", small="Empezar es lo difícil. Luego tira solo.",
                           color="#38b27a")),
            dict(say="Sígueme para más psicología.", pose="celebrate", hold=1.6,
                 card=dict(icon="brain", big="¡Sígueme!", small="Psicología que te explica a ti mismo",
                           color="#38b27a")),
        ])


CHICO = "#3fa7ff"
CHICA = "#ff6fae"


def _ronda(n, icon, tema, intro, lines, result, punto, color, score, poses, poses_res, order=None, sfx="correct"):
    k = f"r{n}"
    a = dict(say=intro, card=dict(k=k, icon=icon, big=f"Ronda {n}", small=tema), pose=poses[0], pose2=poses[1],
             score=score[0], **lines)
    if order:
        a["order"] = order
    b = dict(say=result, card=dict(k=k, icon=icon, big=punto, small=tema, color=color), pose=poses_res[0],
             pose2=poses_res[1], score=score[1], sfx=[sfx])
    return [a, b]


def chicos_chicas():
    return Story(
        "21_chicos_vs_chicas", "CHICOS VS CHICAS", "¿Quién gana? Chicos contra chicas",
        series_color="#b07cff", narrator=ENZO, hero_name="CHICO", hero_color=CHICO,
        rival=dict(name="CHICA", color=CHICA, voice="Wi5NZQRxyOb3Jx4r0hrI"), scenes=[
            dict(say="Chicos contra chicas. Cinco rondas. ¿Quién gana?",
                 line="¡Esto lo gano yo!", line2="Ya veremos...", pose="brag", pose2=("stand", {"mouth": "smile"}),
                 score=(0, 0), card=dict(icon="vs", big="5 rondas", small="Chicos contra chicas")),
            *_ronda(1, "fridge", "Encontrar algo en la nevera", "Ronda uno: encontrar algo en la nevera.",
                    dict(line="¡Mamá, no hay ketchup!", line2="Está delante de tus narices."),
                    "Punto para las chicas.", "Punto: CHICAS", CHICA, ((0, 0), (0, 1)),
                    ("point", ("stand", {"mouth": "flat"})), ("sulk", "celebrate")),
            *_ronda(2, "tv", "Dormirse viendo una peli", "Ronda dos: dormirse en el sofá viendo una peli.",
                    dict(line2="¿Ponemos otra peli?"),
                    "Punto para los chicos: dormido en dos minutos.", "Punto: CHICOS", CHICO, ((0, 1), (1, 1)),
                    (("sofa", {"sleep": True, "mouth": "o"}), "point"),
                    (("sofa", {"sleep": True, "mouth": "smile"}), ("stand", {"mouth": "frown"}))),
            *_ronda(3, "clock", "Elegir qué ver en Netflix", "Ronda tres: elegir qué ver en Netflix.",
                    dict(line="¿Y esta?", line2="Esa ya la vimos."),
                    "Cuarenta minutos después... nadie ha elegido nada. Empate.", "Empate", "#e0a800",
                    ((1, 1), (1, 1)), ("point", "stand"),
                    (("sit", {"mouth": "frown"}), ("sit", {"mouth": "frown"})), sfx="fail"),
            *_ronda(4, "sneeze", "El estornudo más fuerte", "Ronda cuatro: el estornudo más fuerte.",
                    dict(line2="Achís.", line="¡AAAACHÍÍÍS!"),
                    "Punto para los chicos. Se ha oído en todo el barrio.", "Punto: CHICOS", CHICO, ((1, 1), (2, 1)),
                    ("stand", ("stand", {"mouth": "smile"})), ("brag", "tremble"), order=["say", "line2", "line"]),
            *_ronda(5, "snow", "Tener frío", "Ronda cinco: tener frío.",
                    dict(line2="¿Tú no tienes frío?", line="Yo voy en manga corta."),
                    "Punto para las chicas: aquí siempre hace frío.", "Punto: CHICAS", CHICA, ((2, 1), (2, 2)),
                    ("brag", "tremble"), ("stand", ("tremble", {"mouth": "smile"})), order=["say", "line2", "line"]),
            dict(say="Empate. Al final no gana un chico ni una chica: gana quien se esfuerza.",
                 pose="celebrate", pose2="celebrate", score=(2, 2), sfx=["fanfare"],
                 card=dict(icon="trophy", big="¡Empate!", small="Gana quien se esfuerza", color="#ff8a3d")),
            dict(say="¿Y tú qué crees? ¿Quién gana de verdad? Comenta.",
                 line="¡Los chicos!", line2="¡Las chicas!", pose="point", pose2="point", hold=1.6,
                 card=dict(icon="question", big="¿Tú qué dices?", small="Comenta: ¿chicos o chicas?")),
        ])


FORMATS = {
    "suenyo": suenyo,
    "luna": luna,
    "test": test,
    "dunning": dunning_kruger,
    "corazon": corazon,
    "girar": tierra_parada,
    "test2": test2,
    "zeigarnik": zeigarnik,
    "chicos": chicos_chicas,
}
