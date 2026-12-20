"""Generate the voiceover for a video with ElevenLabs and build its timeline.

Usage: python3 tools/tts.py videos/<slug>

Writes into videos/<slug>/build/:
  seg_XX.mp3        one take per segment (cached: delete to regenerate)
  voice.wav         all segments joined with short pauses
  timeline.json     segment + word timings and a per-frame loudness envelope
The ElevenLabs key is injected by the session proxy; the header value is a dummy.
"""
import base64, json, os, re, subprocess, sys, urllib.request

FPS = 30
GAP = 0.18      # pause between segments (s); script.json "gap" overrides it
LEAD_IN = 0.15  # silence before the first word (s)

vdir = sys.argv[1]
cfg = json.load(open(os.path.join(vdir, "script.json")))
GAP = cfg.get("gap", GAP)
bdir = os.path.join(vdir, "build")
os.makedirs(bdir, exist_ok=True)


def tts(text, out_mp3, out_json):
    if os.path.exists(out_mp3) and os.path.exists(out_json):
        return json.load(open(out_json))
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice_id']}/with-timestamps",
        data=json.dumps({
            "text": text,
            "model_id": cfg["model_id"],
            "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "speed": 1.08},
        }).encode(),
        headers={"xi-api-key": "dummy", "Content-Type": "application/json"},
    )
    d = json.load(urllib.request.urlopen(req, timeout=120))
    open(out_mp3, "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump(d["alignment"], open(out_json, "w"))
    return d["alignment"]


def duration(path):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).strip())


def words_from_alignment(al):
    chars, st, en = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
    words, cur = [], None
    for c, s, e in zip(chars, st, en):
        if c.isspace():
            if cur: words.append(cur); cur = None
            continue
        if cur is None:
            cur = {"w": "", "s": s, "e": e}
        cur["w"] += c
        cur["e"] = e
    if cur: words.append(cur)
    return words


MAX_PAUSE = 0.32  # longest pause kept inside a segment (s)


def tighten(mp3, words):
    """Cut long silences between words so the pace stays snappy."""
    cuts = []  # (start, end) of audio to remove
    for a, b in zip(words, words[1:]):
        gap = b["s"] - a["e"]
        if gap > MAX_PAUSE:
            mid = a["e"] + 0.12
            cuts.append((mid, mid + gap - MAX_PAUSE))
    out = re.sub(r"\.(mp3|wav)$", "", mp3) + ".tight.wav"
    if cuts:
        keep, last = [], 0.0
        for cs, ce in cuts:
            keep.append((last, cs)); last = ce
        keep.append((last, None))
        expr = "+".join(f"between(t,{ks:.3f},{ke:.3f})" if ke else f"gte(t,{ks:.3f})" for ks, ke in keep)
        subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-i", mp3, "-af",
                               f"aselect='{expr}',asetpts=N/SR/TB", out])
    else:
        subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", "-i", mp3, out])
    for w in words:
        shift = sum(ce - cs for cs, ce in cuts if ce <= w["s"] + 1e-6)
        w["s"] -= shift; w["e"] -= shift
    return out, words


def norm(s):
    return re.sub(r"[^\wáéíóúñü+/]", "", s.lower())


def _say(word):
    """Spoken form of a caption word, from script.json "pron" (keeps punctuation)."""
    m = re.match(r"^([¿¡(«]*)(.*?)([.,:;?!)»]*)$", word)
    pre, core, post = m.groups()
    rep = {k.lower(): v for k, v in cfg.get("pron", {}).items()}.get(core.lower())
    if not rep: return [word]
    toks = rep.split()
    toks[0] = pre + toks[0]; toks[-1] = toks[-1] + post
    return toks


# ---------- free local voice: Piper + Whisper word timings ----------
_whisper = None


def piper_tts(text, out_wav, out_json):
    """Synthesize with Piper; time each script word with Whisper (Piper gives no timings)."""
    if os.path.exists(out_wav) and os.path.exists(out_json):
        return json.load(open(out_json))
    voice = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "voices", cfg["piper_voice"] + ".onnx")
    cmd = ["python3", "-m", "piper", "-m", voice, "--length-scale", str(cfg.get("piper_length_scale", 0.9)), "-f", out_wav]
    if "piper_speaker" in cfg: cmd += ["-s", str(cfg["piper_speaker"])]
    if "piper_sentence_silence" in cfg: cmd += ["--sentence-silence", str(cfg["piper_sentence_silence"])]
    say_text = " ".join(t for w in text.split() for t in _say(w))
    subprocess.run(cmd, input=say_text.encode(), check=True, capture_output=True)
    global _whisper
    if _whisper is None:
        os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
        from faster_whisper import WhisperModel
        _whisper = WhisperModel("small", device="cpu", compute_type="int8")
    import numpy as np, difflib
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", out_wav, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    segs, _ = _whisper.transcribe(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, language="es", word_timestamps=True)
    heard = [w for sg in segs for w in sg.words]
    script = text.split()
    # words Piper reads as spoken (pronunciation dictionary); one caption word may become several tokens
    spoken = [toks for w in script for toks in [_say(w)]]
    flat = [t for toks in spoken for t in toks]
    owner = [i for i, toks in enumerate(spoken) for _ in toks]
    a = [norm(x) for x in flat]; b = [norm(w.word) for w in heard]
    tok_t = [None] * len(flat)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            tok_t[blk.a + k] = (heard[blk.b + k].start, heard[blk.b + k].end)
    times = [None] * len(script)
    for k, tt in enumerate(tok_t):
        if tt is None: continue
        i = owner[k]
        times[i] = tt if times[i] is None else (min(times[i][0], tt[0]), max(times[i][1], tt[1]))
    # fill words Whisper heard differently (numbers etc.) between known neighbours, by length
    end_all = heard[-1].end if heard else duration(out_wav)
    i = 0
    while i < len(script):
        if times[i] is not None: i += 1; continue
        j = i
        while j < len(script) and times[j] is None: j += 1
        lo = times[i - 1][1] if i > 0 else (heard[0].start if heard else 0.0)
        hi = times[j][0] if j < len(script) else end_all
        tot = sum(len(x) for x in script[i:j]) or 1; acc = lo
        for k in range(i, j):
            dur = (hi - lo) * len(script[k]) / tot
            times[k] = (acc, acc + dur); acc += dur
        i = j
    words = [{"w": w, "s": s0, "e": e0} for w, (s0, e0) in zip(script, times)]
    json.dump(words, open(out_json, "w"), ensure_ascii=False)
    return words


segments, parts, t = [], [], LEAD_IN
for i, seg in enumerate(cfg["segments"]):
    if cfg.get("engine") == "piper":
        mp3 = os.path.join(bdir, f"seg_{i:02d}.piper.wav")
        words = piper_tts(seg["text"], mp3, os.path.join(bdir, f"seg_{i:02d}.words.json"))
        words = [dict(w) for w in words]
    else:
        mp3 = os.path.join(bdir, f"seg_{i:02d}.mp3")
        words = words_from_alignment(tts(seg["text"], mp3, os.path.join(bdir, f"seg_{i:02d}.align.json")))
    if cfg.get("engine") != "piper":  # Piper barely pauses, and its word times are partly estimated
        mp3, words = tighten(mp3, words)
    d = duration(mp3)
    # mark keyword words (keywords may be multi-word phrases)
    kw = [[norm(x) for x in k.split()] for k in seg.get("keywords", [])]
    nw = [norm(w["w"]) for w in words]
    hot = set()
    for k in kw:
        for j in range(len(nw) - len(k) + 1):
            if nw[j:j + len(k)] == k:
                hot.update(range(j, j + len(k)))
    for j, w in enumerate(words):
        w["s"] += t; w["e"] += t; w["k"] = j in hot
    speech_end = t + (words[-1]["e"] - t if words else d)
    segments.append({**seg, "start": t, "end": t + d, "speech_end": speech_end, "words": words})
    parts.append((mp3, t))
    t += d + GAP

total = t + 0.6

# join: place each take at its start time over silence
inputs, filters = [], []
for k, (mp3, start) in enumerate(parts):
    inputs += ["-i", mp3]
    filters.append(f"[{k}:a]aresample=44100,adelay={int(start*1000)}|{int(start*1000)}[a{k}]")
mix = "".join(f"[a{k}]" for k in range(len(parts)))
filters.append(f"{mix}amix=inputs={len(parts)}:normalize=0,apad,atrim=0:{total:.3f}[out]")
voice = os.path.join(bdir, "voice.wav")
subprocess.check_call(["ffmpeg", "-loglevel", "error", "-y", *inputs, "-filter_complex", ";".join(filters),
                       "-map", "[out]", "-ac", "1", "-ar", "44100", voice])

# loudness envelope per frame (drives the character's mouth)
raw = subprocess.check_output(["ffmpeg", "-loglevel", "error", "-i", voice, "-f", "s16le", "-ac", "1", "-ar", "12000", "-"])
import array, math
a = array.array("h", raw)
step = 12000 // FPS
env = []
for f in range(int(total * FPS) + 1):
    chunk = a[f * step:(f + 1) * step]
    rms = math.sqrt(sum(x * x for x in chunk) / len(chunk)) / 32768 if chunk else 0
    env.append(round(min(1.0, rms * 7), 3))

json.dump({"fps": FPS, "duration": total, "title": cfg["title"], "handle": cfg["handle"],
           "character": cfg.get("character", "kurio"),
           "segments": segments, "env": env}, open(os.path.join(bdir, "timeline.json"), "w"), ensure_ascii=False)
print(f"voice ready: {total:.1f}s, {len(segments)} segments")
