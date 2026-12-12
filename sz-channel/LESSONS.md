# Lessons (newest first, one line each)
- 2026-12-12 setup: Chrome would not start in the cloud container (runs as root, no graphics chip) → always render with CHROME_PATH=tools/chrome-cloud.sh (no sandbox, SwiftShader); expect slow final renders and plan them as background jobs.
- 2026-12-12 setup: the GitHub repository is public → never commit engine/, look_pack/, tools/ or the guide; only our own text files are tracked.
