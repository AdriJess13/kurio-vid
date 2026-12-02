"""Síntesis de música y efectos de sonido (sin samples externos)."""
import wave

import numpy as np

SR = 44100
_rng = np.random.default_rng(7)


def _t(dur):
    return np.arange(int(dur * SR)) / SR


def _noise(n):
    return _rng.uniform(-1, 1, n)


def _hp(x):
    return np.concatenate([[0.0], np.diff(x)])


def _lp(x, k=8):
    return np.convolve(x, np.ones(k) / k, mode="same")


def mfreq(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------------------------------------------------------------- instrumentos
def kick():
    t = _t(0.35)
    f = 45 + 120 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9)


def snare():
    t = _t(0.22)
    return _hp(_noise(len(t))) * np.exp(-t * 20) * 0.6 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.3


def hat():
    t = _t(0.05)
    return _hp(_hp(_noise(len(t)))) * np.exp(-t * 70) * 0.25


def saw(f, dur, harm=7, decay=6.0):
    t = _t(dur)
    s = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, harm + 1))
    return s * np.exp(-t * decay) * np.minimum(1, t * 200)


def pluck(f, dur=0.25):
    t = _t(dur)
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.exp(-t * 14) * np.minimum(1, t * 300)


def music(dur, bpm=122):
    n = int(dur * SR) + SR
    out = np.zeros(n)
    beat = 60 / bpm
    prog = [(57, [69, 72, 76]), (53, [65, 69, 72]), (48, [67, 72, 76]), (55, [67, 71, 74])]
    K, S, Hh = kick(), snare(), hat()

    def add(sig, at, g):
        i = int(at * SR)
        if i >= n:
            return
        j = min(n, i + len(sig))
        out[i:j] += sig[: j - i] * g

    b = 0
    while b * beat < dur + 1:
        t0 = b * beat
        bar = (b // 4) % 4
        root, chord = prog[bar]
        add(K, t0, 0.55)
        if b % 2 == 1:
            add(S, t0, 0.35)
        add(Hh, t0 + beat / 2, 0.5)
        add(Hh, t0, 0.25)
        for e in range(2):
            add(saw(mfreq(root - 12), beat / 2, harm=5, decay=7), t0 + e * beat / 2, 0.16)
        for s in range(4):
            note = chord[(b * 4 + s) % 3] + (12 if s == 3 else 0)
            add(pluck(mfreq(note)), t0 + s * beat / 4, 0.06)
        b += 1
    return out[: int(dur * SR)]


# ---------------------------------------------------------------------- efectos
def sfx_beep(high=False):
    t = _t(0.38 if high else 0.14)
    f = 1320 if high else 880
    return np.sin(2 * np.pi * f * t) * np.exp(-t * (5 if high else 12)) * 0.5


def sfx_pop():
    t = _t(0.08)
    f = 350 + 900 * t / 0.08
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35) * 0.45


def sfx_whoosh():
    t = _t(0.45)
    env = np.sin(np.pi * t / 0.45) ** 2
    return _lp(_noise(len(t)), 6) * env * 0.55


def sfx_thud():
    t = _t(0.4)
    f = 40 + 80 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 8)
    return body * 0.9 + _lp(_noise(len(t)), 4) * np.exp(-t * 25) * 0.4


def sfx_crash():
    t = _t(0.7)
    return sfx_thud_long(t) + _hp(_noise(len(t))) * np.exp(-t * 7) * 0.35


def sfx_thud_long(t):
    f = 35 + 90 * np.exp(-t * 14)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5)


def sfx_fail():
    """'Womp womp womp wooomp' de trombón triste."""
    parts = []
    for i, (n, d) in enumerate([(58, 0.32), (57, 0.32), (56, 0.32), (55, 0.95)]):
        t = _t(d)
        vib = 1 + (0.012 * np.sin(2 * np.pi * 6 * t) if i == 3 else 0)
        f = mfreq(n) * vib
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = sum(np.sin(k * ph) / k for k in range(1, 6))
        env = np.minimum(1, t * 25) * np.minimum(1, (d - t) * 10)
        parts.append(_lp(s * env, 3) * 0.32)
    return np.concatenate(parts)


def sfx_fanfare():
    seq = [(72, 0.12), (76, 0.12), (79, 0.12), (84, 0.6)]
    parts = []
    for n, d in seq:
        t = _t(d)
        s = sum(np.sign(np.sin(2 * np.pi * mfreq(n) * t * k)) / (k * 2.5) for k in (1, 2))
        parts.append(_lp(s, 5) * np.minimum(1, (d - t) * 12) * 0.28)
    return np.concatenate(parts)


def sfx_chime():
    t = _t(1.6)
    s = sum(np.sin(2 * np.pi * mfreq(n) * t) * np.exp(-t * (2 + i)) for i, n in enumerate([84, 88, 91, 96]))
    return s * 0.18


def sfx_boing():
    t = _t(0.35)
    f = 220 + 160 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 6)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) * 0.4


def sfx_powerdown():
    t = _t(0.8)
    f = 600 * np.exp(-t * 2.5)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - t / 0.8) * 0.35


def sfx_powerup():
    t = _t(0.5)
    f = 300 + 900 * t / 0.5
    return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 3) * 0.12


def sfx_tick():
    t = _t(0.05)
    return np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90) * 0.5


def sfx_correct():
    parts = []
    for n, d in ((76, 0.1), (83, 0.35)):
        t = _t(d)
        parts.append(np.sin(2 * np.pi * mfreq(n) * t) * np.exp(-t * 6) * 0.35)
    return np.concatenate(parts)


SFX = {
    "tick": sfx_tick,
    "correct": sfx_correct,
    "beep": lambda: sfx_beep(False),
    "go": lambda: sfx_beep(True),
    "pop": sfx_pop,
    "whoosh": sfx_whoosh,
    "thud": sfx_thud,
    "crash": sfx_crash,
    "fail": sfx_fail,
    "fanfare": sfx_fanfare,
    "chime": sfx_chime,
    "boing": sfx_boing,
    "powerdown": sfx_powerdown,
    "powerup": sfx_powerup,
}


def render_audio(path, dur, events, duck_from=None, speech=()):
    """events: lista de (tiempo, nombre_sfx, ganancia)."""
    n = int(dur * SR)
    mus = music(dur) * 0.55
    if duck_from is not None:
        t = np.arange(n) / SR
        mus *= 1 - 0.55 * np.clip((t - duck_from) / 0.6, 0, 1)
    fx = np.zeros(n)
    for at, name, g in events:
        s = SFX[name]()
        i = int(at * SR)
        if i >= n:
            continue
        j = min(n, i + len(s))
        fx[i:j] += s[: j - i] * g
    vo = np.zeros(n)
    for at, x in speech:
        i = int(at * SR)
        if i >= n:
            continue
        j = min(n, i + len(x))
        vo[i:j] += x[: j - i]
    if speech:
        peak = np.max(np.abs(vo)) or 1.0
        vo *= 0.95 / peak
        # la música y los efectos bajan mientras alguien habla
        k = int(0.25 * SR)
        c = np.cumsum(np.concatenate([np.zeros(k), (np.abs(vo) > 0.02).astype(float), np.zeros(k)]))
        env = (c[2 * k:] - c[:-2 * k])[: n] / (2 * k)
        env = np.clip(env * 4, 0, 1)
        mus *= 1 - 0.6 * env
        fx *= 1 - 0.35 * env
    mix = mus + fx + vo
    fade = int(0.8 * SR)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix = np.tanh(mix * 1.1) * 0.9
    pcm = (mix * 32767).astype(np.int16)
    stereo = np.repeat(pcm[:, None], 2, axis=1)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(stereo.tobytes())
