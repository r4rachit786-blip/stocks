#!/bin/bash
# Cloud-container wrapper for Chrome: runs as root here, so the sandbox must be off, and there is no graphics chip,
# so WebGL is drawn on the processor (SwiftShader). Use:  export CHROME_PATH="$PWD/tools/chrome-cloud.sh"
args=()
for a in "$@"; do case "$a" in --use-angle=*) ;; *) args+=("$a");; esac; done
exec /opt/pw-browsers/chromium --no-sandbox --disable-dev-shm-usage --use-angle=swiftshader --enable-unsafe-swiftshader "${args[@]}"
