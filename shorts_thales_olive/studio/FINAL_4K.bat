@echo off
rem ONE double-click does everything: saves and pushes any local work, pulls the latest from GitHub,
rem then renders the finished 4K video into Downloads\Thales_Olive_4K. Nothing else to run.
setlocal
cd /d "%~dp0"
set BR=claude/nice-turing-59la9h
rem The whole job sits in one bracketed block, so a pull that updates this file cannot break the run half-way.
(
  where git >nul 2>nul || (echo Install Git from https://git-scm.com then run this again.& pause & exit /b 1)
  echo == 1 of 4: getting the Thales branch ==
  git fetch origin || (echo Fetch failed - check the internet or the GitHub sign-in.& pause & exit /b 1)
  git checkout %BR% >nul 2>nul || git checkout -b %BR% origin/%BR% || (echo Could not switch to the Thales branch. Send this window to Claude.& pause & exit /b 1)
  echo == 2 of 4: saving local work ==
  set DIRTY=
  for /f "delims=" %%i in ('git status --porcelain -- .') do set DIRTY=1
  if defined DIRTY (git add -A -- . && git commit -q -m "Local changes before the 4K render" || (echo Could not save the local changes. Send this window to Claude.& pause & exit /b 1))
  if not defined DIRTY echo nothing to save
  echo == 3 of 4: pull and push ==
  git pull --no-rebase --no-edit origin %BR% || (echo Pull failed. Send this window to Claude.& pause & exit /b 1)
  git push origin %BR% || echo Push skipped - this computer is not signed in to GitHub. The render carries on.
  git log --oneline -1
  if defined THALES_NO_RENDER (echo Ready - render skipped by THALES_NO_RENDER.& exit /b 0)
  echo == 4 of 4: rendering 4K ==
  if exist out\thales_4k_frames rmdir /s /q out\thales_4k_frames
  call render_4k.bat %*
)
