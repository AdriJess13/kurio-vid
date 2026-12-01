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


ALL = {
    "ego": ego_vs_humildad,
    "motivacion": motivacion_vs_disciplina,
    "envidia": envidia_vs_enfoque,
    "miedo": miedo_vs_valentia,
}
