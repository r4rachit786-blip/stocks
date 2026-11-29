#!/bin/bash
# Mix v2: voice + dramatic action music + real thunder cracks on each strike + opening/ending bang. All sounds logged in snd/CREDITS.md.
set -e; R=$(cd "$(dirname "$0")/.." && pwd); S=$R/snd; E=$R/edit
D=39.9
# strike times (s): ZAP words / "fire" / "six"
ST=(8.52 11.42 14.74 17.80 23.92 25.50 29.44)
f="[0]apad,atrim=0:$D[v];[1]atrim=0:$D,volume=0.30,afade=t=in:st=0:d=0.3,afade=t=out:st=38.4:d=1.5[m];"
# opening + ending bang (whoosh+boom, boom hits ~0.35 s after start) and deep explosion layer
f+="[2]atrim=0.5,asetpts=PTS-STARTPTS,asplit=2[o1][o2];[o1]volume=1.4[ob1];[o2]adelay=36650|36650,volume=1.2[ob2];"
f+="[3]atrim=0:3,afade=t=out:st=1.8:d=1.2,asplit=2[e1][e2];[e1]adelay=250|250,volume=0.9[eb1];[e2]adelay=36900|36900,volume=0.8[eb2];"
f+="[4]atrim=0:3.2,afade=t=out:st=2.2:d=1,adelay=300|300,volume=0.35[cr];"
f+="[5]adelay=37000|37000,atrim=0:$D,volume=0.45[ch];"
# thunder cracks: alternate two real recordings, crack aligned to strike time
f+="[6]atrim=0.70:2.2,asetpts=PTS-STARTPTS,afade=t=out:st=0.35:d=1.0,asplit=5[t0][t2][t4][t6][tf];"
f+="[7]atrim=0.95:2.4,asetpts=PTS-STARTPTS,afade=t=out:st=0.35:d=1.0,asplit=3[t1][t3][t5];"
L=""
for i in 0 1 2 3 4 5 6; do ms=$(python3 -c "print(int(${ST[$i]}*1000-30))"); v=0.75; [ $i -eq 6 ] && v=0.45; [ $i -eq 1 ] && v=0.6; f+="[t$i]adelay=$ms|$ms,volume=$v[s$i];"; L+="[s$i]"; done
f+="[tf]adelay=3250|3250,volume=0.45[sf];"
f+="[8]asplit=2[w1][w2];[w1]adelay=20900|20900,volume=0.25[x1];[w2]adelay=35050|35050,volume=0.25[x2];"
f+="[v][m][ob1][ob2][eb1][eb2][cr][ch]${L}[sf][x1][x2]amix=inputs=18:normalize=0:duration=first,atrim=0:$D,loudnorm=I=-16:TP=-1.5:LRA=11"
ffmpeg -v error -y -i $R/voice/voice_1.3x.wav -stream_loop -1 -i $S/music_dramatic_action_tyops.wav \
 -i $S/whoosh_boom_capashen_118934.mp3 -i $S/boom_kostrava_324277.wav -i $S/crowd_kyles_629884.mp3 -i $S/cheer_misjoc_400586.wav \
 -i $S/strike_turrus_242048.mp3 -i $S/strike_dbache_657394.mp3 -i $S/whoosh_kinoton_427823.wav \
 -filter_complex "$f" -ar 48000 -ac 2 $E/mix.wav
echo mixed
