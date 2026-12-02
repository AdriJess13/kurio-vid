"""Voces con ElevenLabs (TTS) con caché en disco para no gastar créditos dos veces."""
import hashlib
import json
import os
import subprocess
import urllib.request

import numpy as np

from .audio import SR

CACHE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "voices")
MODEL = "eleven_multilingual_v2"
API = "https://api.elevenlabs.io/v1/text-to-speech/{}?output_format=mp3_44100_128"

# Reparto de voces (ids de ElevenLabs)
NARRADOR = "5egO01tkUjEzu7xSSE8M"  # Carmelo - grave y reflexivo
VOCES = {
    "EGO": "HMCmDsbKeaSZp5LMOYKR",  # Johnny - burlón
    "HUMILDAD": "JArSt77V5Tbp93A7a5fO",  # Diego León - calmado
    "MOTIVACIÓN": "YKrm0N1EAM9Bw27j8kuD",  # Leónidas - épico
    "DISCIPLINA": "z3kTTwYbQrmL7ckdGcJi",  # Martin Osborne - intenso
    "ENVIDIA": "YDDaC9XKjODs7hY78qEW",  # MariCarmen - quejica
    "ENFOQUE": "ByH5CbhcFFMB34boGJdW",  # Omar - sereno
    "MIEDO": "1MxuWc12WPRxDkgfT3kj",  # Efrayn - susurrante
    "VALENTÍA": "Xf1lzg1ngc3CJAUFvDYd",  # Kaito Renji - protagonista
    "EXCUSAS": "XjH5RKDOGNZertWZPiTJ",  # Loren - paródico
    "ACCIÓN": "30jLfQdV8RTduXvosh02",  # Juanjo - enérgico
    "QUEJA": "nMvZRihyU408YNgNXHuX",  # Gaspar - gruñón
    "GRATITUD": "1eHrpOW5l98cxiSRjbzJ",  # Raquel - alegre
    "OPINIÓN AJENA": "ydIBVeX28ds98K6P5F8E",  # Denilson - ansioso
    "AUTOESTIMA": "Wi5NZQRxyOb3Jx4r0hrI",  # Gala - fresca
    "PRISA": "tJNYzithcM5IvpNI2MIK",  # Hank - acelerado
    "PACIENCIA": "EGuq18jUC3ilTnuBn2wj",  # Ezequiel - sabio
    "PEREZA": "D7I2HwFziMijSEmGmxxN",  # Damián - ronco
    "CONSTANCIA": "XcWPJPVzbTFL09D9rQkl",  # Marco - sólido
    "RENCOR": "5IDdqnXnlsZ1FCxoOFYg",  # Jesús - firme y grave
    "PERDÓN": "FM3ChNOHGKKULNhmx5m2",  # Lola Jaén - serena
    "COMODIDAD": "851ejYcv2BoNPjrkw93G",  # Tony - espontáneo
    "CRECIMIENTO": "RwzBDEn5f6FIgpAjH9YN",  # Gabriel Blanco - enérgico
    "ANSIEDAD": "7QQzpAyzlKTVrRzQJmTE",  # Dani - acelerado
    "CALMA": "gD1IexrzCvsXPHUuT0s3",  # Sara Martín - reflexiva
}
SETTINGS_NARRADOR = dict(stability=0.5, similarity_boost=0.8, style=0.25, use_speaker_boost=True, speed=1.1)
SETTINGS_PERSONAJE = dict(stability=0.35, similarity_boost=0.8, style=0.55, use_speaker_boost=True, speed=1.1)


def _key(voice_id, text, settings):
    raw = json.dumps([voice_id, text, settings, MODEL], ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(raw.encode()).hexdigest()[:16]


def tts(voice_id, text, settings):
    """Devuelve la ruta del mp3 (lo genera sólo si no está en caché)."""
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, _key(voice_id, text, settings) + ".mp3")
    if not os.path.exists(path):
        body = json.dumps(dict(text=text, model_id=MODEL, voice_settings=settings)).encode()
        req = urllib.request.Request(API.format(voice_id), data=body, method="POST", headers={
            "Content-Type": "application/json",
            "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "proxy"),
        })
        with urllib.request.urlopen(req, timeout=120) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    return path


def load(path):
    """mp3 -> array mono float a SR, recortando silencios del principio/final."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    env = np.abs(x) > 0.01
    if env.any():
        i0 = max(0, np.argmax(env) - int(0.02 * SR))
        i1 = min(len(x), len(x) - np.argmax(env[::-1]) + int(0.08 * SR))
        x = x[i0:i1]
    return x


def speak_id(voice_id, text, narrator=True):
    """Como speak, pero con un id de voz concreto."""
    x = load(tts(voice_id, text, SETTINGS_NARRADOR if narrator else SETTINGS_PERSONAJE))
    return x, len(x) / SR


def speak(who, text):
    """who: nombre del personaje o 'narrador'. Devuelve (array, duración)."""
    if who == "narrador":
        x = load(tts(NARRADOR, text, SETTINGS_NARRADOR))
    else:
        x = load(tts(VOCES[who], text, SETTINGS_PERSONAJE))
    return x, len(x) / SR
