@echo off
rem Double-click: rebuilds the soundtrack (voice + real effects + ambience + music) and puts it on the finished 4K film.
rem The picture is not rendered again. Takes about a minute.
cd /d "%~dp0"
set PY=python
where python >nul 2>nul || set PY=py
where ffmpeg >nul 2>nul || (echo Install ffmpeg first: winget install ffmpeg, then open a new window.& pause & exit /b 1)
%PY% -c "import numpy, scipy, soundfile" 2>nul || %PY% -m pip install --user numpy scipy soundfile
if not exist "%USERPROFILE%\Downloads\Thales_Olive_4K\Thales_Olive_4K.mp4" (echo No finished film found in Downloads\Thales_Olive_4K. Run FINAL_4K.bat first.& pause & exit /b 1)
%PY% sound.py --mux "%USERPROFILE%\Downloads\Thales_Olive_4K\Thales_Olive_4K.mp4" || (echo Sound build failed - send this window to Claude.& pause & exit /b 1)
start "" "%USERPROFILE%\Downloads\Thales_Olive_4K"
echo Done.
pause
