#!/usr/bin/env bash
# bash render.sh <video>: vertical 1080x1920 a 30 fps. Antes: python voz.py <video>. Necesita three + playwright-core (NODE_PATH), numpy + scipy + edge-tts, ffmpeg y la fuente Inter
set -euo pipefail
cd "$(dirname "$0")"; F=$1; PY=${PY:-python}; T=${TRAMOS:-4}; B=build/$F; mkdir -p out $B
$PY -X utf8 audio.py $F & a=$!
N=$($PY -c "import json,sys;print(round(30*json.load(open(sys.argv[1]+'.json',encoding='utf8'))['dur']))" $F); ps=(); : > $B/l.txt
for ((i=0;i<T;i++)); do TRAMO=$((N*i/T))-$((N*(i+1)/T)) node capture.cjs $F $B/t$i.mp4 & ps+=($!); echo "file 't$i.mp4'" >> $B/l.txt; done
for p in "${ps[@]}" $a; do wait $p; done
ffmpeg -v error -y -f concat -i $B/l.txt -c copy $B/v.mp4
ffmpeg -v error -y -i $B/v.mp4 -i build/$F.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/$F.mp4
rm $B/* build/$F.wav; rmdir $B
