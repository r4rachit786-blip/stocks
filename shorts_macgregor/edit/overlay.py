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
add(0.05,3.90,"Title",pop+r"WEIRD DUDES\NOF HISTORY")
add(3.96,7.26,"Name",pop+"GREGOR MACGREGOR"); add(4.06,7.26,"Sub","Scottish soldier · 1822")
add(10.0,12.42,"Year",pop+r"POYAIS\N{\fs70}(NOT REAL)")
add(27.86,30.96,"Year",pop+r"NO CITY\NNO COUNTRY")
add(42.50,43.47,"Score",pop+r"WINNER:\NGREGOR MACGREGOR")
# captions: 1-3 words, skip title
skip_until=3.9; cur=[]; caps=[]
for w,a,b in W:
    if a<skip_until: continue
    cur.append((w,a,b))
    if len(cur)>=3 or w[-1] in ".,!?" :
        caps.append(cur); cur=[]
if cur: caps.append(cur)
for i,c in enumerate(caps):
    a=c[0][1]; b=caps[i+1][0][1] if i+1<len(caps) else 43.4
    b=min(b,c[-1][2]+0.6)
    txt=" ".join(x[0] for x in c).upper().rstrip(",")
    txt=txt.replace("POISE","POYAIS").replace("HONORED","HONOURED")
    if not txt.strip(",. "): continue
    if 3.9<=a<7.2: continue  # name card carries it
    if 27.8<=a<30.9: continue  # NO CITY card
    add(a,b,"Cap",txt,0)
open(f"{E}/overlays.ass","w").write(hdr+"\n".join(ev)+"\n")
print(len(ev),"events")
