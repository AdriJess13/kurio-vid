"""Guiones de cada vídeo. Tiempos en segundos; velocidades en px/s (100 px = 1 m).

Las frases (bocadillos y subtítulos) están colocadas para que no se pisen al decirlas en voz alta:
el planificador de voz sólo las retrasa si aun así se solapan. `python render.py --report` lo muestra.
Los tiempos de fin de bocadillos/subtítulos se recalculan según la duración real del audio.
"""
from .engine import Race, Runner


def ego_vs_humildad():
    ego = Runner(
        "EGO", "#ff4d5e", accessory="crown", lose_acc_at=12.15,
        script=[
            ("ready", 1.8),
            ("run", 4.4, {"speed": 720, "mouth": "smile"}),
            ("brag", 3.2, {"blend": 0.3}),
            ("run", 2.6, {"speed": 650, "look": "back", "mouth": "smile"}),
            ("fall", 0.6),
            ("lie", 1.4),
            ("sulk", 7.6, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
            ("run", 3.0, {"speed": 640, "blend": 0.4, "mouth": "frown"}),
            ("crash", 0.5),
            ("lie_back", 30),
        ],
        bubbles=[
            (4.1, 5.5, "¡Soy el mejor!"),
            (8.2, 9.6, "¡Miradme todos!"),
            (14.8, 16.5, "¡La culpa es de la valla!"),
            (21.8, 23.5, "¡Nadie me gana a mí!"),
        ],
    )
    hum = Runner(
        "HUMILDAD", "#3fa7ff",
        script=[
            ("ready", 1.8),
            ("run", 14.6, {"speed": 430}),
            ("fall", 0.5),
            ("lie", 0.7),
            ("getup", 0.6, {"blend": 0.5}),
            ("run", 30, {"speed": 480, "blend": 0.3, "mouth": "smile"}),
        ],
        bubbles=[
            (5.0, 6.2, "Paso a paso"),
            (19.6, 21.2, "Me caí... ¿qué aprendo de esto?"),
        ],
    )
    return Race(
        "01_ego_vs_humildad", "EGO", "HUMILDAD", ego, hum, finish=10500,
        hook="¿Quién gana la carrera de la vida?",
        captions=[
            (2.0, 4.0, "El ego sale a toda velocidad..."),
            (6.2, 8.2, "...y necesita que todos lo miren."),
            (12.2, 14.6, "Cuando falla, culpa a los demás."),
            (16.4, 19.4, "La humildad también cae... pero aprende."),
            (24.8, 27.5, "El ego siempre choca con su orgullo."),
        ],
        obstacles=[
            dict(lane=0, kind="hurdle", label="ERROR", at=(0, 12.0, 40), hit_t=12.0),
            dict(lane=1, kind="hurdle", label="ERROR", at=(1, 16.4, 40), hit_t=16.4),
            dict(lane=0, kind="wall", label="ORGULLO", at=(0, 24.6, 50), h=300),
        ],
        moral=[
            ("El ego quiere ganar.", "a"),
            ("La humildad quiere mejorar.", "b"),
            "Por eso, al final, siempre llega más lejos.",
        ],
    )


def motivacion_vs_disciplina():
    mot = Runner(
        "MOTIVACIÓN", "#ff8a1c", accessory="flame",
        energy=[(0, 1), (1.8, 1), (7.5, 0.08), (9.7, 0.0), (20.0, 0.0), (20.6, 0.9), (23.4, 0.05), (23.9, 0)],
        script=[
            ("ready", 1.8),
            ("run", 5.7, {"speed": 700, "mouth": "smile", "acc": 2200}),
            ("walk", 2.2, {"speed": 140, "sfx": "powerdown"}),
            ("sofa", 10.3, {"blend": 0.5}),
            ("stand", 0.6, {"look": "fwd", "mouth": "o", "blend": 0.3}),
            ("run", 2.8, {"speed": 780, "sfx": "powerup", "mouth": "smile", "acc": 2200}),
            ("walk", 1.2, {"speed": 120, "sfx": "powerdown"}),
            ("sit", 30, {"sfx": "fail", "sfx_delay": 0.3}),
        ],
        bubbles=[
            (4.4, 5.8, "¡HOY LO DOY TODO!"),
            (7.6, 9.8, "Uf... qué cansancio"),
            (12.9, 14.4, "Mañana empiezo en serio"),
            (21.9, 23.2, "¡Venga, ahora sí!"),
            (25.4, 27.4, "Necesito otro vídeo motivador..."),
        ],
    )
    dis = Runner(
        "DISCIPLINA", "#38e09b", accessory="headband", dark_text=True,
        script=[("ready", 1.8), ("run", 40, {"speed": 445})],
        bubbles=[
            (5.8, 7.4, "Hoy toca entrenar"),
            (14.6, 17.3, "No tengo ganas... pero voy"),
        ],
    )
    return Race(
        "02_motivacion_vs_disciplina", "MOTIVACIÓN", "DISCIPLINA", mot, dis, finish=11600,
        hook="¿Qué te lleva más lejos?",
        captions=[
            (2.0, 4.3, "La motivación arranca con todo..."),
            (9.9, 12.4, "...pero se apaga en cuanto se acaba la emoción."),
            (17.5, 19.8, "La disciplina sigue aunque no tenga ganas."),
            (19.9, 21.7, "La motivación vuelve a ratos..."),
            (23.3, 25.3, "...la disciplina no se detiene nunca."),
        ],
        obstacles=[dict(lane=0, kind="sofa", label="ZONA DE CONFORT", at=(0, 9.7, 10))],
        moral=[
            ("La motivación te hace empezar.", "a"),
            ("La disciplina te hace terminar.", "b"),
        ],
    )


def envidia_vs_enfoque():
    env = Runner(
        "ENVIDIA", "#9be15d", dark_text=True,
        script=[
            ("ready", 1.8),
            ("run", 2.5, {"speed": 620}),
            ("run", 6.2, {"speed": 430, "look": "cam", "mouth": "frown"}),
            ("point", 2.0, {"look": "cam", "blend": 0.3}),
            ("run", 2.0, {"speed": 520, "look": "cam", "mouth": "frown"}),
            ("fall", 0.6),
            ("lie", 1.4),
            ("sulk", 5.0, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
            ("run", 30, {"speed": 430, "look": "cam", "mouth": "frown", "blend": 0.4}),
        ],
        bubbles=[
            (4.4, 5.7, "A ver cómo va él..."),
            (10.6, 11.9, "¿Por qué a él le va mejor?"),
            (12.0, 13.3, "¡Seguro que tiene suerte!"),
            (17.8, 19.1, "Él lo tiene más fácil..."),
            (24.8, 26.0, "¿Y si me copio de él?"),
        ],
    )
    foc = Runner(
        "ENFOQUE", "#b07cff", accessory="glasses",
        script=[("ready", 1.8), ("run", 40, {"speed": 455})],
        bubbles=[
            (8.3, 10.5, "Mi única competencia: yo de ayer"),
            (21.5, 22.6, "Ojos en MI carril"),
        ],
    )
    return Race(
        "03_envidia_vs_enfoque", "ENVIDIA", "ENFOQUE", env, foc, finish=11200,
        hook="¿En qué carril tienes los ojos?",
        captions=[
            (2.0, 4.2, "La envidia empieza rápido..."),
            (5.8, 8.1, "...pero no deja de mirar el carril de al lado."),
            (14.6, 17.6, "Por mirar a otros, no ve sus propias piedras."),
            (19.2, 21.4, "El enfoque solo mira su camino."),
            (22.7, 24.7, "Por eso avanza sin distraerse."),
        ],
        obstacles=[dict(lane=0, kind="rock", label="COMPARACIÓN", at=(0, 14.5, 45))],
        moral=[
            ("Mientras miras la carrera de otro,", "a"),
            "la tuya se queda parada.",
            ("Enfócate en tu carril.", "b"),
        ],
    )


def miedo_vs_valentia():
    mie = Runner(
        "MIEDO", "#a5adbd", dark_text=True,
        script=[
            ("ready", 1.8),
            ("tremble", 6.4, {"blend": 0.3}),
            ("walk", 1.0, {"speed": 90, "look": "fwd"}),
            ("tremble", 3.0),
            ("sit", 40, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
        ],
        bubbles=[
            (3.45, 4.3, "¿Y si fallo?"),
            (7.0, 8.1, "¿Y si se ríen de mí?"),
            (10.1, 11.5, "Mejor espero al momento perfecto"),
            (18.3, 19.2, "Algún día empezaré..."),
            (20.7, 21.8, "Aún no estoy preparado"),
        ],
    )
    val = Runner(
        "VALENTÍA", "#ffc22e", accessory="cape", dark_text=True,
        script=[
            ("ready", 1.8),
            ("tremble", 3.8, {"blend": 0.3}),
            ("run", 7.4, {"speed": 470, "blend": 0.3}),
            ("fall", 0.5),
            ("lie", 0.8),
            ("getup", 0.6, {"blend": 0.5}),
            ("run", 40, {"speed": 510, "blend": 0.3, "mouth": "smile"}),
        ],
        bubbles=[
            (4.35, 5.4, "Tengo miedo..."),
            (5.55, 6.9, "Pero lo hago igual"),
            (14.9, 15.7, "¡Otra vez!"),
            (19.3, 20.6, "¡Cada paso cuenta!"),
        ],
    )
    return Race(
        "04_miedo_vs_valentia", "MIEDO", "VALENTÍA", mie, val, finish=8900,
        hook="¿Qué te frena de verdad?",
        captions=[
            (2.0, 3.3, "Los dos tienen miedo."),
            (8.2, 10.0, "Uno espera el momento perfecto..."),
            (11.7, 13.4, "...el otro se lanza, aunque caiga."),
            (15.8, 18.2, "El fracaso no frena a la valentía."),
            (21.9, 23.8, "El miedo sigue en la salida."),
        ],
        obstacles=[dict(lane=1, kind="hurdle", label="FRACASO", at=(1, 13.0, 40), hit_t=13.0)],
        moral=[
            ("El miedo no te hace perder.", "a"),
            "Te hace no empezar.",
            ("Valiente no es quien no tiene miedo,", "b"),
            ("es quien corre con él.", "b"),
        ],
    )


def excusas_vs_accion():
    exc = Runner(
        "EXCUSAS", "#ff6b9a",
        script=[
            ("ready", 1.8),
            ("run", 2.0, {"speed": 500}),
            ("stand", 3.2, {"look": "cam", "mouth": "frown", "blend": 0.3}),
            ("run", 1.6, {"speed": 450, "blend": 0.3}),
            ("stand", 4.0, {"look": "cam", "mouth": "frown", "blend": 0.3}),
            ("walk", 1.2, {"speed": 120}),
            ("sofa", 40, {"blend": 0.5, "sfx": "fail", "sfx_delay": 3.0}),
        ],
        bubbles=[
            (4.2, 5.6, "Uy... hace mucho frío"),
            (9.7, 11.3, "No tengo tiempo, de verdad"),
            (16.6, 18.1, "El lunes empiezo. Seguro."),
        ],
    )
    acc = Runner(
        "ACCIÓN", "#2ee6c8", accessory="headband", dark_text=True,
        script=[("ready", 1.8), ("run", 40, {"speed": 460})],
        bubbles=[
            (5.8, 7.3, "Hace frío. Corro igual."),
            (11.5, 13.0, "Saco tiempo de donde sea"),
            (20.3, 21.8, "¡Hecho es mejor que perfecto!"),
        ],
    )
    return Race(
        "05_excusas_vs_accion", "EXCUSAS", "ACCIÓN", exc, acc, finish=10200,
        hook="¿Cuántas veces te has dicho esto?",
        captions=[
            (2.0, 4.0, "Las excusas también empiezan..."),
            (7.5, 9.5, "...pero cada excusa es una parada más."),
            (13.2, 16.4, "La acción no espera a tener ganas."),
            (18.3, 20.1, "Mientras unos buscan excusas..."),
            (22.0, 23.6, "...otros buscan resultados."),
        ],
        obstacles=[
            dict(lane=0, kind="sign", label="HACE FRÍO", at=(0, 3.8, 210), color="#3a6ea5"),
            dict(lane=0, kind="sign", label="SIN TIEMPO", at=(0, 8.6, 210), color="#7a4fa0"),
            dict(lane=0, kind="sofa", label="EL LUNES", at=(0, 13.8, 10)),
        ],
        moral=[
            ("Las excusas te hacen sentir mejor hoy.", "a"),
            ("La acción te hace estar mejor mañana.", "b"),
        ],
    )


def queja_vs_gratitud():
    que = Runner(
        "QUEJA", "#8a9bb0", accessory="raincloud", dark_text=True,
        script=[
            ("ready", 1.8),
            ("run", 6.2, {"speed": 470, "mouth": "frown"}),
            ("fall", 0.6),
            ("lie", 1.0),
            ("sulk", 11.0, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.4}),
            ("run", 40, {"speed": 360, "mouth": "frown", "blend": 0.4}),
        ],
        bubbles=[
            (4.1, 5.5, "Esta pista está fatal..."),
            (8.1, 9.5, "¡¿Por qué siempre a mí?!"),
            (20.5, 21.7, "Nadie me valora..."),
        ],
    )
    gra = Runner(
        "GRATITUD", "#ff7eb6", accessory="sparkles",
        script=[
            ("ready", 1.8),
            ("run", 11.0, {"speed": 460, "mouth": "smile"}),
            ("fall", 0.5),
            ("lie", 0.6),
            ("getup", 0.6, {"blend": 0.5}),
            ("run", 40, {"speed": 490, "blend": 0.3, "mouth": "smile"}),
        ],
        bubbles=[
            (5.7, 7.2, "¡Qué buen día para correr!"),
            (14.6, 16.9, "¡Gracias, piedra! Ahora sé dónde pisar."),
        ],
    )
    return Race(
        "06_queja_vs_gratitud", "QUEJA", "GRATITUD", que, gra, finish=10500,
        hook="¿Cómo miras tus problemas?",
        captions=[
            (2.0, 3.9, "Los dos corren la misma carrera."),
            (9.7, 12.6, "La queja convierte cada piedra en una tragedia."),
            (17.1, 20.3, "La gratitud también cae... pero encuentra la lección."),
            (21.9, 24.9, "Quien se queja, se queda. Quien agradece, avanza."),
        ],
        obstacles=[
            dict(lane=0, kind="rock", label="PROBLEMA", at=(0, 8.0, 45)),
            dict(lane=1, kind="rock", label="PROBLEMA", at=(1, 12.8, 45)),
        ],
        moral=[
            ("La queja ve lo que falta.", "a"),
            ("La gratitud ve lo que tiene.", "b"),
            "Y eso cambia toda la carrera.",
        ],
    )


def opinion_vs_autoestima():
    opi = Runner(
        "OPINIÓN AJENA", "#7ec8e3", dark_text=True,
        script=[
            ("ready", 1.8),
            ("run", 3.2, {"speed": 480}),
            ("stand", 3.8, {"look": "cam", "mouth": "o", "blend": 0.3}),
            ("walk", 3.2, {"speed": 200, "look": "cam"}),
            ("tremble", 5.3, {"blend": 0.3}),
            ("sit", 40, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.3}),
        ],
        bubbles=[
            (5.2, 6.2, "¿Me están mirando?"),
            (9.0, 10.8, "¿Corro raro? ¿Qué pensarán?"),
            (16.0, 17.3, "Mejor no me arriesgo..."),
        ],
    )
    aut = Runner(
        "AUTOESTIMA", "#ff5fa2",
        script=[("ready", 1.8), ("run", 40, {"speed": 470, "mouth": "smile"})],
        bubbles=[
            (11.0, 12.6, "Gracias por opinar. Sigo."),
            (17.5, 18.8, "Mi carrera, mis reglas."),
        ],
    )
    return Race(
        "07_opinion_ajena_vs_autoestima", "OPINIÓN AJENA", "AUTOESTIMA", opi, aut, finish=9900,
        hook="¿Para quién corres?",
        captions=[
            (2.0, 3.7, "Los dos empiezan con ganas."),
            (6.4, 8.8, "Pero uno empieza a escuchar a la grada..."),
            (12.8, 15.8, "La opinión ajena pesa más que cualquier obstáculo."),
            (19.0, 21.8, "La autoestima no necesita aplausos para avanzar."),
        ],
        obstacles=[
            dict(lane=0, kind="crowd", at=(0, 5.0, 120), chatter=["¡jajaja!", "¿y ese?", "qué ridículo"]),
            dict(lane=1, kind="crowd", at=(1, 10.8, 160), chatter=["bla bla", "¡no podrás!", "¿y esa?"]),
            dict(lane=0, kind="sign", label="¿QUÉ DIRÁN?", at=(0, 12.0, 190), color="#5b6272"),
        ],
        moral=[
            ("Si vives pendiente de lo que dirán,", "a"),
            "nunca sabrás hasta dónde llegas.",
            ("Corre tu carrera.", "b"),
        ],
    )


def prisa_vs_paciencia():
    pri = Runner(
        "PRISA", "#ff5e3a",
        script=[
            ("ready", 1.8),
            ("run", 4.7, {"speed": 900, "acc": 2600}),
            ("walk", 2.5, {"speed": 150}),
            ("run", 2.5, {"speed": 950, "acc": 2600, "mouth": "frown", "sfx": "boing", "sfx_gain": 0.6}),
            ("crash", 0.5),
            ("lie_back", 1.8),
            ("sit", 40, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.5}),
        ],
        bubbles=[
            (4.4, 5.4, "¡Quiero llegar YA!"),
            (7.4, 9.1, "Uf... ¿todavía no he llegado?"),
            (14.2, 15.9, "Esto no funciona. ¡Lo dejo!"),
        ],
    )
    pac = Runner(
        "PACIENCIA", "#4fc3f7",
        script=[("ready", 1.8), ("run", 40, {"speed": 390, "mouth": "smile"})],
        bubbles=[
            (5.6, 7.2, "Despacio, pero sin parar."),
            (19.1, 20.5, "Las cosas buenas tardan."),
        ],
    )
    return Race(
        "08_prisa_vs_paciencia", "PRISA", "PACIENCIA", pri, pac, finish=8600,
        hook="¿Por qué abandonas tan pronto?",
        captions=[
            (2.0, 4.2, "La prisa quiere resultados... ya."),
            (9.3, 11.8, "La prisa se agota antes de ver resultados."),
            (16.1, 18.9, "La paciencia no corre más rápido... corre más tiempo."),
            (20.7, 21.7, "Y por eso llega."),
        ],
        obstacles=[dict(lane=0, kind="wall", label="ATAJO", at=(0, 11.5, 50), h=280)],
        moral=[
            ("La prisa quiere llegar rápido.", "a"),
            ("La paciencia quiere llegar.", "b"),
        ],
    )


ALL = {
    "ego": ego_vs_humildad,
    "motivacion": motivacion_vs_disciplina,
    "envidia": envidia_vs_enfoque,
    "miedo": miedo_vs_valentia,
    "excusas": excusas_vs_accion,
    "queja": queja_vs_gratitud,
    "opinion": opinion_vs_autoestima,
    "prisa": prisa_vs_paciencia,
}
