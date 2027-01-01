#!/usr/bin/env bash
# bash render.sh <video>: vertical 1080x1920 a 30 fps. Antes: python voz11.py <video> (ElevenLabs) o voz.py (gratis). Necesita three + playwright-core (NODE_PATH), numpy + scipy, ffmpeg y la fuente Inter
# Tramos de 300 fotogramas, TRAMOS a la vez, con un reintento: el navegador puede quedarse sin memoria en tramos largos
set -euo pipefail
cd "$(dirname "$0")"; export F=$1 B=build/$1; PY=${PY:-python}; mkdir -p out $B
$PY -X utf8 audio.py $F
N=$($PY -c "import json,sys;print(round(30*json.load(open(sys.argv[1]+'.json',encoding='utf8'))['dur']))" $F); K=$(((N+299)/300)); : > $B/l.txt
for ((i=0;i<K;i++)); do printf "file 't%02d.mp4'\n" $i >> $B/l.txt; done
tramo(){ n=$(printf %02d $1); r=$(($2*$1/$3))-$(($2*($1+1)/$3)); TRAMO=$r node capture.cjs $F $B/t$n.mp4 || TRAMO=$r node capture.cjs $F $B/t$n.mp4; }; export -f tramo
seq 0 $((K-1)) | xargs -P ${TRAMOS:-4} -I{} bash -c "tramo {} $N $K"
ffmpeg -v error -y -f concat -i $B/l.txt -c copy $B/v.mp4
[ "$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 $B/v.mp4)" = "$N" ]
ffmpeg -v error -y -i $B/v.mp4 -i build/$F.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/$F.mp4
rm $B/* build/$F.wav; rmdir $B
