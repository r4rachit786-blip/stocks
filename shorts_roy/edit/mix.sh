#!/bin/bash
# Mix: voice + upbeat music bed (~-19 dB re voice) + SFX, master -16 LUFS. All sounds CC0 (see snd/CREDITS.md).
set -e; R=$(cd "$(dirname "$0")/.." && pwd); S=$R/snd; E=$R/edit
D=39.9
ffmpeg -v error -y \
 -i $R/voice/voice_1.3x.wav \
 -stream_loop -1 -i $S/music_upbeat_mistermender_512340.mp3 \
 -i $S/bell_ding_5ro4_611113.wav -i $S/crowd_kyles_629884.mp3 -i $S/zap_fons_62363.mp3 \
 -i $S/cheer_misjoc_400586.wav -i $S/whoosh_kinoton_427823.wav \
 -filter_complex "
 [0]apad,atrim=0:$D,volume=1.0[v];
 [1]atrim=0:$D,volume=0.11,afade=t=out:st=38.6:d=1.3[m];
 [2]asplit=2[b1][b2];[b1]adelay=0|0,volume=0.55[b1d];[b2]adelay=36880|36880,volume=0.55[b2d];
 [3]atrim=0:3.2,afade=t=out:st=2.2:d=1,volume=0.30[cr];
 [4]asplit=9[z1][z2][z3][z4][z5][z6][z7][z8][z9];
 [z1]adelay=2900|2900,volume=0.5[a1];[z2]adelay=8500|8500,volume=0.55[a2];[z3]adelay=11400|11400,volume=0.55[a3];
 [z4]adelay=14720|14720,volume=0.55[a4];[z5]adelay=15350|15350,volume=0.5[a5];[z6]adelay=23900|23900,volume=0.55[a6];
 [z7]adelay=25450|25450,volume=0.5[a7];[z8]adelay=29420|29420,volume=0.6[a8];[z9]adelay=3600|3600,volume=0.35[a9];
 [5]adelay=36950|36950,atrim=0:$D,volume=0.35[ch];
 [6]asplit=3[w1][w2][w3];[w1]adelay=6550|6550,volume=0.25[x1];[w2]adelay=20900|20900,volume=0.25[x2];[w3]adelay=35050|35050,volume=0.25[x3];
 [v][m][b1d][b2d][cr][a1][a2][a3][a4][a5][a6][a7][a8][a9][ch][x1][x2][x3]amix=inputs=18:normalize=0:duration=first,atrim=0:$D,
 loudnorm=I=-16:TP=-1.5:LRA=11" -ar 48000 -ac 2 $E/mix.wav
echo mixed
