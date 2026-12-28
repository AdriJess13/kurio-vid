#!/usr/bin/env bash
# Instala lo necesario para volver a hacer los videos de este repositorio (Linux / Claude Code en la nube).
# Uso: bash herramientas/instalar.sh [carpeta]   ->   source <carpeta>/env.sh   ->   bash ya-se-como-nevera/render.sh
set -euo pipefail
T="$(realpath -m "${1:-$HOME/code2video-tools}")"; mkdir -p "$T/bin"; cd "$T"
command -v ffmpeg >/dev/null && fc-list | grep -q 'Inter-Black' || { apt-get update -qq; apt-get install -y -qq ffmpeg fonts-inter; }
python3 -m venv venv; venv/bin/pip install -q numpy==2.5.5 scipy==1.18.1 pillow==13.0.0
[ -f package.json ] || echo '{"private":true}' > package.json
npm install --silent --no-fund --no-audit three@0.188.0 playwright-core@1.63.0
ln -sfn "${CHROMIUM:-/opt/pw-browsers/chromium}" bin/msedge
cat > env.sh <<EOF
export PATH="$T/venv/bin:$T/bin:\$PATH" NODE_PATH="$T/node_modules"
EOF
# nanolize (NVIDIA): herramienta aparte para reducir codigo; no hace falta para renderizar
if command -v uv >/dev/null; then uv tool install -q git+https://github.com/NVlabs/nanolize@6d45b185aeb4d3417d129741882842042037fa01 || echo 'aviso: nanolize no se ha instalado'; fi
echo "Listo. Ahora: source $T/env.sh"
