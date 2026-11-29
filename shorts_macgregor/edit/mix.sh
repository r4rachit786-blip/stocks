#!/bin/bash
# MacGregor mix: voice_full (opener already has bang+crowd) + Dramatic Action music + SFX. Credits in snd/CREDITS.md.
set -e; R=$(cd "$(dirname "$0")/.." && pwd); S=$R/snd; E=$R/edit
D=43.47
f="[0]apad,atrim=0:$D[v];"
f+="[1]atrim=0:$D,volume=0.28,afade=t=in:st=0:d=0.6,adelay=3700|3700,atrim=0:$D,afade=t=out:st=42.2:d=1.2[m];"
f+="[2]asplit=4[w1][w2][w3][w4];[w1]adelay=3850|3850,volume=0.3[x1];[w2]adelay=21350|21350,volume=0.3[x2];[w3]adelay=32850|32850,volume=0.3[x3];[w4]adelay=37550|37550,volume=0.3[x4];"
# thunder crack on the jungle reveal
f+="[3]atrim=0.70:2.6,asetpts=PTS-STARTPTS,afade=t=out:st=0.5:d=1.2,adelay=26000|26000,volume=0.7[th];"
# rain bed under the swamp shots
f+="[4]atrim=3:12,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.6,afade=t=out:st=7.8:d=1,adelay=24300|24300,volume=0.2[rain];"
# boom on 'no country'
f+="[5]atrim=0:1.6,afade=t=out:st=0.5:d=0.9,adelay=30050|30050,volume=0.8[bm];"
# ending: bang + crowd + cheer
f+="[6]atrim=0.5,asetpts=PTS-STARTPTS,adelay=40350|40350,volume=0.9[eb];[7]adelay=40500|40500,atrim=0:$D,volume=0.4[ch];[8]atrim=0:3,afade=t=out:st=2:d=1,adelay=40500|40500,volume=0.3[cr];"
f+="[v][m][x1][x2][x3][x4][th][rain][bm][eb][ch][cr]amix=inputs=12:normalize=0:duration=first,atrim=0:$D,loudnorm=I=-16:TP=-1.5:LRA=11"
ffmpeg -v error -y -i $R/voice/voice_full.wav -stream_loop -1 -i $S/music_dramatic_action_tyops.wav -i $S/whoosh_kinoton_427823.wav \
 -i $S/strike_turrus_242048.mp3 -i $S/strike_dbache_657394.mp3 -i $S/boom_kostrava_324277.wav -i $S/whoosh_boom_capashen_118934.mp3 \
 -i $S/cheer_misjoc_400586.wav -i $S/crowd_kyles_629884.mp3 -filter_complex "$f" -ar 48000 -ac 2 $E/mix.wav
echo mixed
