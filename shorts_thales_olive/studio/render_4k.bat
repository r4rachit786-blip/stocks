@echo off
rem Double-click (Windows): checks -> 4K PNG frames (2160x3840, Full light) -> dissolves, audio, encode -> Downloads\Thales_Olive_4K
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js LTS from https://nodejs.org, then run this again.& pause & exit /b 1)
set PY=python
where python >nul 2>nul || set PY=py
where %PY% >nul 2>nul || (echo Install Python 3 from https://python.org, then run this again.& pause & exit /b 1)
where ffmpeg >nul 2>nul || (echo Install ffmpeg first: winget install ffmpeg, then open a new window.& pause & exit /b 1)
if not exist node_modules\remotion\ (call npm install || (echo npm install failed.& pause & exit /b 1))
%PY% -c "import PIL, numpy, scipy, soundfile" 2>nul || %PY% -m pip install --user pillow numpy scipy soundfile
set VIDEO=02_thales
set REMOTION_LOOK=full
echo == checks ==
call npx tsx --tsconfig src\videos\%VIDEO%\tsconfig.json src\engine\check\gates.ts || (echo CHECKS FAILED - send this window to Claude.& pause & exit /b 1)
echo == rendering 1924 frames at 4K (this is the long part) ==
call npx remotion render src\index.ts Video out\thales_4k_frames --sequence --image-format=png --scale=2 --concurrency=1 --timeout=300000 || (echo Render failed.& pause & exit /b 1)
echo == finishing ==
%PY% post_4k.py out\thales_4k_frames --sfx audio\cues.txt %* || (echo Finishing failed.& pause & exit /b 1)
start "" "%USERPROFILE%\Downloads\Thales_Olive_4K"
echo Done.
pause
