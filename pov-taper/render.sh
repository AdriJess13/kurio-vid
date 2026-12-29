#!/usr/bin/env bash
# Historia POV "El Táper" (1920x1080, 30 fps). Requiere node+playwright, ffmpeg y numpy. Salida: out/final.mp4
set -euo pipefail
cd "$(dirname "$0")" && mkdir -p out build
python3 audio.py
pids=(); for k in 0 1 2 3; do node capture.cjs build/$k.mp4 $k & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
printf "file '%s.mp4'\n" 0 1 2 3 > build/list.txt
ffmpeg -v error -y -f concat -i build/list.txt -i build/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart out/final.mp4
rm -r build
