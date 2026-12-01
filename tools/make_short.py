#!/usr/bin/env python3
"""Monta un YouTube Short vertical (1080x1920) a partir de un proyecto JSON.

Uso:  python3 tools/make_short.py videos/<slug>/project.json

El JSON indica la voz en off, las escenas (imagen + tiempo de inicio + recorte),
el título superior y los subtítulos (palabras con tiempos). El resultado se guarda
en videos/<slug>/<slug>.mp4.
"""
import json
import os
import subprocess
import sys
import tempfile

W, H, FPS = 1080, 1920, 30
FG = 1080  # lado del recuadro principal (cuadrado)
FONT = "DejaVu Sans"


def run(cmd):
    subprocess.run(cmd, check=True)


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "csv=p=0", path], capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


def ass_time(t):
    t = max(t, 0)
    return f"{int(t // 3600)}:{int(t % 3600 // 60):02d}:{t % 60:05.2f}"


def esc(s):
    return s.replace("{", "(").replace("}", ")")


def build_ass(p, total, path):
    title = p.get("title", "")
    tag = p.get("tag", "")
    words = p["words"]
    chunk = p.get("words_per_caption", 3)
    hl = p.get("highlight_color", "&H0000E5FF")  # amarillo (BGR)
    lines = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Cap,{FONT},86,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,7,3,2,60,60,250,1",
        f"Style: Title,{FONT},78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,2,0,1,6,2,8,60,60,150,1",
        f"Style: Tag,{FONT},40,&H0000E5FF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,6,0,1,4,0,8,60,60,100,1",
        f"Style: Big,{FONT},230,&H0000E5FF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,4,0,1,12,6,5,40,40,0,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    if tag:
        lines.append(f"Dialogue: 1,{ass_time(0)},{ass_time(total)},Tag,,0,0,0,,{esc(tag.upper())}")
    if title:
        lines.append(f"Dialogue: 1,{ass_time(0)},{ass_time(total)},Title,,0,0,0,,{esc(title.upper())}")

    # Agrupar palabras en subtítulos cortos; cortar también tras puntuación fuerte.
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= chunk or w[2][-1:] in ".?!,":
            groups.append(cur)
            cur = []
    if cur:
        groups.append(cur)

    for gi, g in enumerate(groups):
        g_end = groups[gi + 1][0][0] if gi + 1 < len(groups) else total
        g_end = min(g_end, g[-1][1] + 0.6)
        for wi, w in enumerate(g):
            start = w[0]
            end = g[wi + 1][0] if wi + 1 < len(g) else g_end
            parts = []
            for wj, other in enumerate(g):
                txt = esc(other[2].upper())
                parts.append(f"{{\\c{hl}}}{txt}{{\\c&H00FFFFFF&}}" if wj == wi else txt)
            pop = "{\\fscx108\\fscy108\\t(0,90,\\fscx100\\fscy100)}" if wi == 0 else ""
            lines.append(f"Dialogue: 0,{ass_time(start)},{ass_time(end)},Cap,,0,0,0,,{pop}{' '.join(parts)}")

    for b in p.get("big_words", []):
        lines.append(
            f"Dialogue: 2,{ass_time(b['start'])},{ass_time(b['end'])},Big,,0,0,0,,"
            f"{{\\fscx40\\fscy40\\t(0,150,\\fscx115\\fscy115)\\t(150,260,\\fscx100\\fscy100)}}{esc(b['text'])}")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")


def render_scene(img, dur, crop_x, zoom_dir, out):
    """Fondo desenfocado a pantalla completa y recuadro cuadrado con zoom lento (Ken Burns)."""
    frames = max(int(round(dur * FPS)), 1)
    zexpr = (f"1.0+0.12*on/{frames}" if zoom_dir == "in" else f"1.12-0.12*on/{frames}")
    fg = (f"[0:v]crop=ih:ih:{crop_x}:0,scale=2160:2160,"
          f"zoompan=z='{zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={FG}x{FG}:fps={FPS}[fg]")
    bg = (f"[0:v]scale=-2:{H},crop={W}:{H},gblur=sigma=40,eq=brightness=-0.22:saturation=1.2,"
          f"loop=loop={frames - 1}:size=1:start=0,fps={FPS},setpts=N/{FPS}/TB[bg]")
    comp = (f"[bg][fg]overlay=(W-w)/2:(H-h)/2-60:shortest=1,"
            f"drawbox=x=0:y=(ih-{FG})/2-60:w=iw:h=6:color=white@0.85:t=fill,"
            f"drawbox=x=0:y=(ih+{FG})/2-66:w=iw:h=6:color=white@0.85:t=fill,format=yuv420p[v]")
    run(["ffmpeg", "-v", "error", "-y", "-i", img, "-filter_complex", f"{fg};{bg};{comp}",
         "-map", "[v]", "-frames:v", str(frames), "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-r", str(FPS), out])


def main():
    proj_path = sys.argv[1]
    base = os.path.dirname(os.path.abspath(proj_path))
    p = json.load(open(proj_path, encoding="utf-8"))
    voice = os.path.join(base, p["voice"])
    scenes = p["scenes"]
    out = os.path.join(base, p.get("output", os.path.basename(base) + ".mp4"))

    with tempfile.TemporaryDirectory() as tmp:
        # "speed" (> 1) acelera la voz sin cambiar el tono y reescala todos los tiempos
        speed = float(p.get("speed", 1.0))
        if speed != 1.0:
            fast = os.path.join(tmp, "voz_rapida.wav")
            run(["ffmpeg", "-v", "error", "-y", "-i", voice, "-af", f"atempo={speed}", fast])
            voice = fast
            p["words"] = [[w[0] / speed, w[1] / speed, w[2]] for w in p["words"]]
            scenes = [dict(s, start=s["start"] / speed) for s in scenes]
            p["big_words"] = [dict(b, start=b["start"] / speed, end=b["end"] / speed)
                              for b in p.get("big_words", [])]
            p["beeps"] = [t / speed for t in p.get("beeps", [])]
        total = duration(voice) + p.get("tail", 0.6)

        clips, xf = [], 0.35
        for i, s in enumerate(scenes):
            end = scenes[i + 1]["start"] + xf if i + 1 < len(scenes) else total
            clip = os.path.join(tmp, f"s{i}.mp4")
            render_scene(os.path.join(base, s["image"]), end - s["start"], s.get("crop_x", 280),
                         "in" if i % 2 == 0 else "out", clip)
            clips.append(clip)
            print(f"escena {i + 1}/{len(scenes)} lista")

        # Concatenar con fundidos cruzados cortos
        # (cada clip salvo el último dura xf de más, así el fundido empieza justo en scenes[i].start)
        inputs, filt, last = [], [], "[0:v]"
        for c in clips:
            inputs += ["-i", c]
        for i in range(1, len(clips)):
            tag = f"[x{i}]"
            filt.append(f"{last}[{i}:v]xfade=transition=fade:duration={xf}:"
                        f"offset={scenes[i]['start']:.3f}{tag}")
            last = tag
        ass = os.path.join(tmp, "subs.ass")
        build_ass(p, total, ass)
        filt.append(f"{last}ass={ass}:fontsdir=/usr/share/fonts/truetype/dejavu[v]")

        # Música de fondo: dron grave sintetizado + pitidos de radio, bajo la voz
        n = len(clips)
        audio_in = ["-i", voice,
                    "-f", "lavfi", "-t", f"{total}", "-i",
                    "sine=f=55:sample_rate=44100,volume=0.5",
                    "-f", "lavfi", "-t", f"{total}", "-i",
                    "sine=f=82.4:sample_rate=44100,volume=0.35",
                    "-f", "lavfi", "-t", f"{total}", "-i", "anoisesrc=c=brown:a=0.08:r=44100"]
        a0 = n
        filt.append(
            f"[{a0 + 1}:a][{a0 + 2}:a][{a0 + 3}:a]amix=inputs=3:normalize=0,lowpass=f=400,"
            f"tremolo=f=0.15:d=0.6,afade=t=in:d=1.5,afade=t=out:st={total - 1.5}:d=1.5,volume=0.22[bgm]")
        beeps = p.get("beeps", [])
        beep_labels = []
        for bi, t in enumerate(beeps):
            filt.append(f"sine=f=1420:sample_rate=44100:duration=0.12,volume=0.18,"
                        f"adelay={int(t * 1000)}:all=1,apad=whole_dur={total}[bp{bi}]")
            beep_labels.append(f"[bp{bi}]")
        filt.append(f"[{a0}:a]apad=whole_dur={total},volume=1.0[vo]")
        mix_in = "[vo][bgm]" + "".join(beep_labels)
        filt.append(f"{mix_in}amix=inputs={2 + len(beeps)}:normalize=0:duration=first,"
                    f"alimiter=limit=0.95[a]")

        run(["ffmpeg", "-v", "error", "-y", *inputs, *audio_in,
             "-filter_complex", ";".join(filt), "-map", "[v]", "-map", "[a]",
             "-t", f"{total}", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
             "-pix_fmt", "yuv420p", "-r", str(FPS), "-c:a", "aac", "-b:a", "192k",
             "-movflags", "+faststart", out])
    print("OK ->", out)


if __name__ == "__main__":
    main()
