#!/usr/bin/env bash
# "Esta llamada cuesta 2.000 €" (madre e hijo inventados, estafa de la voz clonada) - 1080x1920, 30 fps, 27.4 s
# Needs three + playwright-core (NODE_PATH), numpy + scipy, ffmpeg and the Inter font
set -euo pipefail
cd "$(dirname "$0")" && mkdir -p out build
python3 audio.py
node capture.cjs build/silent.mp4
ffmpeg -v error -y -i build/silent.mp4 -i build/audio.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -movflags +faststart out/final.mp4
rm -r build
