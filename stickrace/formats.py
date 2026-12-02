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


FORMATS = {
    "suenyo": suenyo,
    "luna": luna,
    "test": test,
    "dunning": dunning_kruger,
}
