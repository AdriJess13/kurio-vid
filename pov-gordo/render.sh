#!/usr/bin/env bash
# POV "El Gordo": bash render.sh largo (1920x1080) | corto (1080x1920). Salida: out/<nombre>.mp4
set -euo pipefail
cd "$(dirname "$0")" && b=build/$1 && mkdir -p out "$b"
python3 audio.py "$1"
pids=(); for k in 0 1 2 3; do node capture.cjs "$1" "$b/$k.mp4" $k & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
printf "file '%s.mp4'\n" 0 1 2 3 > "$b/list.txt"
ffmpeg -v error -y -f concat -i "$b/list.txt" -i "$b/audio.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart "out/$1.mp4"
rm -r "$b"
