#!/usr/bin/env python3
"""Monta el vídeo vertical: imágenes con Ken Burns + voz + subtítulos palabra a palabra."""
import json, subprocess, re, os
W, H, FPS = 1080, 1920, 30
esc = json.load(open('escenas.json'))
a = json.load(open('alignment.json'))
dur_audio = a['character_end_times_seconds'][-1]
FIN = dur_audio + 1.2
os.makedirs('build', exist_ok=True)

# --- 1. Clips por escena ---
clips = []
for i, (s, e, _) in enumerate(esc):
    start = 0 if i == 0 else s - 0.2
    end = FIN if i == len(esc) - 1 else esc[i + 1][0] - 0.2
    d = end - start
    n = int(round(d * FPS))
    zin = i % 2 == 0
    z = f"min(1+0.12*on/{n},1.12)" if zin else f"max(1.12-0.12*on/{n},1)"
    out = f'build/clip{i:02d}.mp4'
    S = 1080  # imagen principal cuadrada centrada sobre fondo desenfocado
    vf = (f"split[a][b];"
          f"[a]scale=-2:{H},crop={W}:{H},boxblur=30:3,eq=brightness=-0.18:saturation=1.1[bg];"
          f"[b]crop=ih:ih,scale={S*2}:{S*2},"
          f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={S}x{S}:fps={FPS},"
          f"eq=saturation=1.08:contrast=1.04[fg];"
          f"[bg]loop=-1:1,fps={FPS}[bgl];[bgl][fg]overlay=0:{(H-S)//2-90}:shortest=1,vignette=PI/6,format=yuv420p")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'img/{i+1:02d}.png',
                    '-filter_complex', vf, '-frames:v', str(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', out], check=True)
    clips.append(out)
open('build/lista.txt', 'w').write(''.join(f"file '{os.path.basename(c)}'\n" for c in clips))

# --- 2. Subtítulos ASS (2-3 palabras, palabra actual en amarillo) ---
chars, st, en = a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']
words, cur = [], None
for c, s, e in zip(chars, st, en):
    if c.isspace():
        if cur: words.append(cur); cur = None
    else:
        if cur is None: cur = [c, s, e]
        else: cur[0] += c; cur[2] = e
if cur: words.append(cur)
grupos, g = [], []
for w in words:
    g.append(w)
    if len(g) == 3 or re.search(r'[.,:?!…]$', w[0]):
        grupos.append(g); g = []
if g: grupos.append(g)
def t(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f"{h}:{m:02d}:{s:05.2f}"
ev = []
for gi, g in enumerate(grupos):
    gend = min(g[-1][2] + 0.35, grupos[gi + 1][0][1]) if gi + 1 < len(grupos) else g[-1][2] + 0.6
    for wi, w in enumerate(g):
        ws = w[1]; we = g[wi + 1][1] if wi + 1 < len(g) else gend
        txt = ' '.join((r'{\c&H00E5FF&\fscx112\fscy112}' + x[0].upper() + r'{\r}') if k == wi else x[0].upper()
                       for k, x in enumerate(g))
        ev.append(f"Dialogue: 0,{t(ws)},{t(we)},Sub,,0,0,0,,{txt}")
ass = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,DejaVu Sans,84,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,7,3,2,70,70,300,1
Style: Titulo,DejaVu Sans,70,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,6,2,8,60,60,200,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 1,{t(0)},{t(7.4)},Titulo,,0,0,0,,{{\\fad(300,400)\\3c&H000000&}}¿Y SI TU IQ FUERA {{\\c&H00E5FF&}}INFINITO{{\\c&HFFFFFF&}}?
""" + '\n'.join(ev) + '\n'
open('build/subs.ass', 'w').write(ass)

# --- 3. Ambiente de olas + mezcla final ---
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'build/lista.txt',
                '-i', 'voz.mp3',
                '-f', 'lavfi', '-i', f'anoisesrc=color=brown:amplitude=0.6:d={FIN}',
                '-filter_complex',
                f"[0:v]ass=build/subs.ass,fade=t=in:st=0:d=0.4,fade=t=out:st={FIN-0.8}:d=0.8[v];"
                f"[2:a]lowpass=f=500,volume='0.10+0.07*sin(2*PI*t/7)':eval=frame,afade=t=out:st={FIN-1.2}:d=1.2[amb];"
                f"[1:a]volume=1.15,apad[vo];[vo][amb]amix=inputs=2:duration=shortest:normalize=0,alimiter=limit=0.95[a]",
                '-map', '[v]', '-map', '[a]', '-t', f'{FIN}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19',
                '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
                'isla_iq_infinito.mp4'], check=True)
print('OK', FIN)
