#!/usr/bin/env bash
# Short 1080x1920 "El jefe secreto". Needs ffmpeg, the Inter font and python3 with numpy, scipy, pycairo.
set -euo pipefail
cd "$(dirname "$0")" && mkdir -p out build
python3 render.py | ffmpeg -v error -y -f rawvideo -pix_fmt bgr0 -s 1080x1920 -r 30 -i - -i build/audio.wav \
  -af loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100 -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/final.mp4
rm -r build
