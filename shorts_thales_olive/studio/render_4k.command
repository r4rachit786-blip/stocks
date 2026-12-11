#!/bin/bash
# Double-click (Mac): checks -> 4K PNG frames (2160x3840, Full light) -> dissolves, audio, encode -> ~/Downloads/Thales_Olive_4K
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
command -v node >/dev/null || { echo "Install Node.js (LTS) from https://nodejs.org, then run this again."; read -p "Press Enter"; exit 1; }
command -v python3 >/dev/null || { echo "Install Python 3 from https://python.org, then run this again."; read -p "Press Enter"; exit 1; }
command -v ffmpeg >/dev/null || { echo "Install ffmpeg first: brew install ffmpeg"; read -p "Press Enter"; exit 1; }
[ -d node_modules/remotion ] || npm install || { read -p "npm install failed. Press Enter"; exit 1; }
python3 -c "import PIL, numpy, scipy, soundfile" 2>/dev/null || python3 -m pip install --user pillow numpy scipy soundfile
export VIDEO=02_thales REMOTION_LOOK=full
echo "== checks =="; npx tsx --tsconfig src/videos/$VIDEO/tsconfig.json src/engine/check/gates.ts || { echo "CHECKS FAILED - send this window to Claude."; read -p "Press Enter"; exit 1; }
echo "== rendering 1924 frames at 4K (this is the long part) =="
npx remotion render src/index.ts Video out/thales_4k_frames --sequence --image-format=png --scale=2 --concurrency=2 || { read -p "Render failed. Press Enter"; exit 1; }
echo "== finishing =="
python3 post_4k.py out/thales_4k_frames --sfx audio/cues.txt "$@" || { read -p "Finishing failed. Press Enter"; exit 1; }
open ~/Downloads/Thales_Olive_4K 2>/dev/null
read -p "Done. Press Enter to close."
