@echo off
rem Double-click: pulls the latest Thales commit from GitHub, then runs the full 4K render (render_4k.bat).
cd /d "%~dp0"
where git >nul 2>nul || (echo Install Git from https://git-scm.com, then run this again.& pause & exit /b 1)
echo == pulling latest ==
git fetch origin || (echo Fetch failed - check your internet / GitHub sign-in.& pause & exit /b 1)
git checkout claude/nice-turing-59la9h || (echo Checkout failed - you may have local changes. Send this window to Claude.& pause & exit /b 1)
git pull origin claude/nice-turing-59la9h || (echo Pull failed. Send this window to Claude.& pause & exit /b 1)
git log --oneline -1
if exist out\thales_4k_frames rmdir /s /q out\thales_4k_frames
call render_4k.bat
