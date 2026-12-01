"""Guiones de cada vídeo. Tiempos en segundos; velocidades en px/s (100 px = 1 m)."""
from .engine import Race, Runner


def ego_vs_humildad():
    ego = Runner(
        "EGO", "#ff4d5e", accessory="crown", lose_acc_at=10.75,
        script=[
            ("ready", 1.8),
            ("run", 4.2, {"speed": 720, "mouth": "smile"}),
            ("brag", 2.0, {"blend": 0.3}),
            ("run", 2.6, {"speed": 650, "look": "back", "mouth": "smile"}),
            ("fall", 0.6),
            ("lie", 1.3),
            ("sulk", 4.3, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
            ("run", 3.0, {"speed": 640, "blend": 0.4, "mouth": "frown"}),
            ("crash", 0.5),
            ("lie_back", 30),
        ],
        bubbles=[
            (2.6, 4.8, "¡Soy el mejor!"),
            (6.1, 7.9, "¡Miradme todos!"),
            (12.6, 14.6, "¡La culpa es de la valla!"),
            (14.8, 16.7, "Esta carrera está amañada"),
            (17.2, 19.6, "¡Nadie me gana a mí!"),
        ],
    )
    hum = Runner(
        "HUMILDAD", "#3fa7ff",
        script=[
            ("ready", 1.8),
            ("run", 11.8, {"speed": 430}),
            ("fall", 0.5),
            ("lie", 0.6),
            ("getup", 0.6, {"blend": 0.5}),
            ("run", 30, {"speed": 480, "blend": 0.3, "mouth": "smile"}),
        ],
        bubbles=[
            (4.0, 5.8, "Paso a paso"),
            (15.2, 17.4, "Me caí... ¿qué aprendo de esto?"),
            (19.6, 21.6, "Sigo mejorando"),
        ],
    )
    return Race(
        "01_ego_vs_humildad", "EGO", "HUMILDAD", ego, hum, finish=8400,
        hook="¿Quién gana la carrera de la vida?",
        captions=[
            (2.0, 5.6, "El ego sale a toda velocidad..."),
            (5.7, 9.6, "...y necesita que todos lo miren."),
            (10.7, 13.5, "Cuando falla, culpa a los demás."),
            (13.6, 17.6, "La humildad también cae... pero se levanta y aprende."),
            (17.7, 21.8, "El ego siempre choca con el mismo muro: su orgullo."),
        ],
        obstacles=[
            dict(lane=0, kind="hurdle", label="ERROR", at=(0, 10.6, 40), hit_t=10.6),
            dict(lane=1, kind="hurdle", label="ERROR", at=(1, 13.6, 40), hit_t=13.6),
            dict(lane=0, kind="wall", label="ORGULLO", at=(0, 19.8, 50), h=300),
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
        energy=[(0, 1), (1.8, 1), (6.0, 0.08), (8.0, 0.0), (12.6, 0.0), (13.2, 0.9), (15.6, 0.05), (16.2, 0)],
        script=[
            ("ready", 1.8),
            ("run", 4.2, {"speed": 830, "mouth": "smile", "acc": 2200}),
            ("walk", 2.0, {"speed": 140, "sfx": "powerdown"}),
            ("sofa", 4.6, {"blend": 0.5}),
            ("stand", 0.6, {"look": "fwd", "mouth": "o", "blend": 0.3}),
            ("run", 2.6, {"speed": 800, "sfx": "powerup", "mouth": "smile", "acc": 2200}),
            ("walk", 1.2, {"speed": 120, "sfx": "powerdown"}),
            ("sit", 30, {"sfx": "fail", "sfx_delay": 0.3}),
        ],
        bubbles=[
            (2.3, 4.6, "¡HOY LO DOY TODO!"),
            (6.2, 7.9, "Uf... qué cansancio"),
            (8.6, 11.8, "Mañana empiezo en serio"),
            (13.2, 15.2, "¡Venga, ahora sí!"),
            (17.2, 20.2, "Necesito otro vídeo motivador..."),
        ],
    )
    dis = Runner(
        "DISCIPLINA", "#38e09b", accessory="headband", dark_text=True,
        script=[("ready", 1.8), ("run", 40, {"speed": 445})],
        bubbles=[
            (3.4, 5.4, "Hoy toca entrenar"),
            (9.8, 12.3, "No tengo ganas... pero voy"),
            (18.0, 20.0, "Un día más. Como siempre."),
        ],
    )
    return Race(
        "02_motivacion_vs_disciplina", "MOTIVACIÓN", "DISCIPLINA", mot, dis, finish=9000,
        hook="¿Qué te lleva más lejos?",
        captions=[
            (2.0, 5.9, "La motivación arranca con todo..."),
            (6.0, 9.6, "...pero se apaga en cuanto se acaba la emoción."),
            (9.7, 12.9, "La disciplina sigue aunque no tenga ganas."),
            (13.0, 16.6, "La motivación vuelve a ratos..."),
            (16.8, 21.0, "...la disciplina no se detiene nunca."),
        ],
        obstacles=[dict(lane=0, kind="sofa", label="ZONA DE CONFORT", at=(0, 8.0, 10))],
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
            ("run", 3.0, {"speed": 620}),
            ("run", 2.2, {"speed": 430, "look": "cam", "mouth": "frown"}),
            ("point", 2.0, {"look": "cam", "blend": 0.3}),
            ("run", 2.0, {"speed": 520, "look": "cam", "mouth": "frown"}),
            ("fall", 0.6),
            ("lie", 1.4),
            ("sulk", 3.6, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
            ("run", 30, {"speed": 430, "look": "cam", "mouth": "frown", "blend": 0.4}),
        ],
        bubbles=[
            (3.0, 4.7, "A ver cómo va él..."),
            (7.1, 8.9, "¿Por qué a él le va mejor?"),
            (9.2, 10.9, "¡Seguro que tiene suerte!"),
            (13.3, 16.4, "Él lo tiene más fácil..."),
            (18.5, 20.8, "¿Y si me copio de él?"),
        ],
    )
    foc = Runner(
        "ENFOQUE", "#b07cff", accessory="glasses",
        script=[("ready", 1.8), ("run", 40, {"speed": 470})],
        bubbles=[
            (5.0, 7.0, "Mi única competencia: yo de ayer"),
            (13.6, 15.8, "Ojos en MI carril"),
        ],
    )
    return Race(
        "03_envidia_vs_enfoque", "ENVIDIA", "ENFOQUE", env, foc, finish=9300,
        hook="¿En qué carril tienes los ojos?",
        captions=[
            (2.0, 4.7, "La envidia empieza rápido..."),
            (4.8, 8.9, "...pero no deja de mirar el carril de al lado."),
            (9.0, 12.9, "Por mirar a otros, no ve sus propias piedras."),
            (13.0, 17.0, "El enfoque solo mira su camino."),
            (17.1, 21.0, "Por eso avanza sin distraerse."),
        ],
        obstacles=[dict(lane=0, kind="rock", label="COMPARACIÓN", at=(0, 11.0, 45))],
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
            ("tremble", 5.0, {"blend": 0.3}),
            ("walk", 1.0, {"speed": 90, "look": "fwd"}),
            ("tremble", 3.0),
            ("sit", 40, {"blend": 0.5, "sfx": "fail", "sfx_delay": 0.2}),
        ],
        bubbles=[
            (2.6, 4.4, "¿Y si fallo?"),
            (4.6, 6.6, "¿Y si se ríen de mí?"),
            (8.0, 10.6, "Mejor espero al momento perfecto"),
            (12.0, 14.5, "Algún día empezaré..."),
            (18.0, 20.5, "Aún no estoy preparado"),
        ],
    )
    val = Runner(
        "VALENTÍA", "#ffc22e", accessory="cape", dark_text=True,
        script=[
            ("ready", 1.8),
            ("tremble", 1.4, {"blend": 0.3}),
            ("run", 8.3, {"speed": 470, "blend": 0.3}),
            ("fall", 0.5),
            ("lie", 0.8),
            ("getup", 0.6, {"blend": 0.5}),
            ("run", 40, {"speed": 510, "blend": 0.3, "mouth": "smile"}),
        ],
        bubbles=[
            (1.95, 3.2, "Tengo miedo..."),
            (3.4, 5.4, "...pero lo hago igual"),
            (13.3, 15.3, "¡Otra vez!"),
            (17.5, 19.6, "¡Cada paso cuenta!"),
        ],
    )
    return Race(
        "04_miedo_vs_valentia", "MIEDO", "VALENTÍA", mie, val, finish=8600,
        hook="¿Qué te frena de verdad?",
        captions=[
            (2.0, 6.5, "Los dos tienen miedo."),
            (6.6, 10.6, "Uno espera el momento perfecto..."),
            (10.7, 14.0, "...el otro se lanza, aunque caiga."),
            (14.1, 18.0, "El fracaso no frena a la valentía."),
            (18.1, 22.0, "El miedo sigue en la salida."),
        ],
        obstacles=[dict(lane=1, kind="hurdle", label="FRACASO", at=(1, 11.5, 40), hit_t=11.5)],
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
