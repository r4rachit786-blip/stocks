#!/usr/bin/env python3
"""Make overlays.ass (title, name card, year cards, strike counter, scoreboard, captions) and the audio mix."""
import json, os, subprocess
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); E=f"{R}/edit"; S=f"{R}/snd"
W = json.load(open(f"{R}/voice/words.json"))
def ts(t):
    t=max(0,t); h=int(t//3600); m=int(t%3600//60); s=t%60
    return f"{h}:{m:02d}:{s:05.2f}"
hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,DejaVu Sans,78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,7,4,2,60,60,560,1
Style: Title,DejaVu Sans,118,&H0000E5FF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,2,0,1,10,6,8,40,40,260,1
Style: Year,DejaVu Sans,140,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,4,0,1,10,6,8,40,40,300,1
Style: Name,DejaVu Sans,92,&H0000E5FF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,8,5,2,40,40,820,1
Style: Sub,DejaVu Sans,58,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,6,4,2,40,40,740,1
Style: Count,DejaVu Sans,70,&H0000E5FF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,7,4,9,40,50,150,1
Style: Score,DejaVu Sans,96,&H0000E5FF,&H00FFFFFF,&H00000000,&H96000000,1,0,0,0,100,100,0,0,1,9,6,8,40,40,330,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev=[]
pop=r"{\fscx40\fscy40\t(0,90,\fscx112\fscy112)\t(90,160,\fscx100\fscy100)}"
def add(a,b,st,txt,layer=1): ev.append(f"Dialogue: {layer},{ts(a)},{ts(b)},{st},,0,0,0,,{txt}")
add(0.05,2.50,"Title",pop+r"WEIRD DUDES\NOF HISTORY")
add(4.95,6.62,"Name",pop+"ROY SULLIVAN"); add(5.05,6.62,"Sub","Park Ranger · Virginia")
years=[(6.62,9.50,"1942"),(9.50,12.76,"1969"),(12.76,15.30,"1970"),(15.30,18.70,"1972"),(20.98,24.34,"1973"),(24.34,27.80,"1976"),(27.80,30.55,"1977")]
for a,b,y in years: add(a,min(a+1.6,b),"Year",pop+y)
# strike counter: increments on each strike, stays until the survived beat
hits=[8.52,11.42,14.74,17.20,23.92,25.50,29.44]
for i,h in enumerate(hits):
    end = hits[i+1] if i+1<len(hits) else 33.48
    add(h,end,"Count",(pop if True else "")+"⚡ "+f"STRIKES: {i+1}")
add(36.88,39.90,"Score",pop+r"ROY 7\NLIGHTNING 0")
# captions: 1-3 words, skip title
skip_until=2.5; cur=[]; caps=[]
for w,a,b in W:
    if a<skip_until: continue
    cur.append((w,a,b))
    if len(cur)>=3 or w[-1] in ".,!?" :
        caps.append(cur); cur=[]
if cur: caps.append(cur)
for i,c in enumerate(caps):
    a=c[0][1]; b=caps[i+1][0][1] if i+1<len(caps) else 39.9
    b=min(b,c[-1][2]+0.6)
    txt=" ".join(x[0] for x in c).upper().rstrip(",")
    if txt.startswith(("1942","1969","1970","1972","1973","1976","1977")): txt=txt.split(" ",1)[1] if " " in txt else ""
    if not txt.strip(",. "): continue
    if a>=36.88: continue  # scoreboard carries the ending
    if 4.9<=a<6.62: continue  # name card carries it
    add(a,b,"Cap",txt,0)
open(f"{E}/overlays.ass","w").write(hdr+"\n".join(ev)+"\n")
print(len(ev),"events")
