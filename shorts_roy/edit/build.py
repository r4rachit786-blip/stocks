#!/usr/bin/env python3
"""Roy Short edit: retime Higgsfield multi-shot clips to Liam's voice, add overlays, captions and mix.
Usage: python3 build.py   (expects clips/clipA.mp4, clipB.mp4, clipC.mp4 and cuts.json)"""
import json, subprocess, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = f"{R}/edit"; C = f"{R}/clips"; S = f"{R}/snd"
VOICE = f"{R}/voice/voice_1.3x.wav"
# target interval per shot (seconds on the voice timeline)
T = [0, 2.50, 4.95, 6.62, 9.50, 12.76, 15.30, 18.70, 20.98, 24.34, 27.80, 30.55, 33.48, 35.10, 36.88, 39.90]
cuts = json.load(open(f"{E}/cuts.json"))   # {"A":[starts...], "B":[...], "C":[...]} shot start times inside each clip
src = []
for k, n in (("A", 5), ("B", 6), ("C", 4)):
    dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"{C}/clip{k}.mp4"]))
    st = cuts[k] + [dur]
    for i in range(n):
        src.append((k, st[i], st[i+1]))
assert len(src) == 15
parts = []
for i, (k, a, b) in enumerate(src):
    need = T[i+1] - T[i]; have = b - a - 0.04
    o = f"{E}/seg{i:02d}.mp4"
    if have >= need:
        vf = f"trim={a+0.02}:{a+0.02+need},setpts=PTS-STARTPTS"
    else:
        f = need / have
        if f <= 1.35: vf = f"trim={a+0.02}:{b-0.02},setpts=(PTS-STARTPTS)*{f:.4f}"
        else: vf = f"trim={a+0.02}:{b-0.02},setpts=(PTS-STARTPTS)*1.35,tpad=stop_mode=clone:stop_duration={need:.3f}"
    vf += ",scale=1080:1920:flags=lanczos,fps=30,format=yuv420p"
    subprocess.run(["ffmpeg","-v","error","-y","-i",f"{C}/clip{k}.mp4","-vf",vf,"-t",f"{need:.3f}","-an","-c:v","libx264","-crf","14","-preset","fast",o], check=True)
    parts.append(o)
open(f"{E}/concat.txt","w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",f"{E}/concat.txt","-c","copy",f"{E}/picture.mp4"], check=True)
print("picture done")
