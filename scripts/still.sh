#!/bin/bash
# usage: scripts/still.sh <CompId> <frame...>   -> out/stills/<CompId>-<frame>.png
B=${CHROME:-/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell}
id=$1; shift
for f in "$@"; do
  npx remotion still src/index.ts "$id" "out/stills/$id-$f.png" --frame="$f" --browser-executable="$B" --gl=swangle --scale=0.5 --log=error
done
