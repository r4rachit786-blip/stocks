#!/usr/bin/env python3
"""tools/music.py: measure music candidates for an episode (sz-sound, references/music.md).

  python tools/music.py measure audio/music/*.mp3 --key <T(key word), s> --last <end of the last word, s> [--json out.json]

For each file: tempo, beat grid and downbeats, windows of full energy, quiet holes, the main hits and the main final hit.
Prints music_start for the hook (downbeat_time_in_track - T(key word)) and how the final hit can land on the last word.
Needs librosa (pip install librosa); decodes through ffmpeg.
"""
import sys, json, subprocess, argparse
import numpy as np

SR = 22050


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def windows(mask, t, min_len):
    out, start = [], None
    for i, m in enumerate(mask):
        if m and start is None: start = t[i]
        if (not m or i == len(mask) - 1) and start is not None:
            if t[i] - start >= min_len: out.append((round(float(start), 2), round(float(t[i]), 2)))
            start = None
    return out


def measure(path, key, last):
    import librosa
    y = load(path); dur = len(y) / SR
    hop = 512
    env = librosa.onset.onset_strength(y=y, sr=SR, hop_length=hop)
    tempo, beats = librosa.beat.beat_track(onset_envelope=env, sr=SR, hop_length=hop)
    tempo = float(np.atleast_1d(tempo)[0]); bt = librosa.frames_to_time(beats, sr=SR, hop_length=hop)
    # downbeats: the phase (of 4) whose beats carry the most low-band energy
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop)); low = S[:12].sum(axis=0)
    lowb = np.array([low[max(0, b - 1):b + 3].max() for b in beats]) if len(beats) else np.array([])
    phase = int(np.argmax([lowb[p::4].mean() if len(lowb[p::4]) else 0 for p in range(4)])) if len(lowb) >= 8 else 0
    down = bt[phase::4]
    # energy: RMS in 0.5 s steps, relative to its 90th percentile
    rms = librosa.feature.rms(y=y, frame_length=4096, hop_length=hop)[0]; tt = librosa.frames_to_time(np.arange(len(rms)), sr=SR, hop_length=hop)
    k = max(1, int(.5 * SR / hop)); sm = np.convolve(rms, np.ones(k) / k, mode='same'); ref = np.percentile(sm, 90) + 1e-9
    full = windows(sm >= .62 * ref, tt, 4.0); holes = windows(sm < .25 * ref, tt, .8)
    holes = [h for h in holes if h[0] > 1.0 and h[1] < dur - 1.5]
    # hits: the strongest onsets; the final hit: the last strong onset before the tail fades
    on = librosa.onset.onset_detect(onset_envelope=env, sr=SR, hop_length=hop, units='frames', backtrack=False)
    strength = env[on] if len(on) else np.array([]); ont = librosa.frames_to_time(on, sr=SR, hop_length=hop)
    top = sorted(sorted(zip(strength, ont), reverse=True)[:8], key=lambda a: a[1])
    thr = np.percentile(strength, 80) if len(strength) else 0
    tail = [float(t) for s, t in zip(strength, ont) if s >= thr and t > dur - 12]
    final_hit = tail[-1] if tail else float(ont[-1]) if len(ont) else dur
    # music_start for the hook: the first downbeat in a full window whose start leaves room for the key word
    starts = []
    for d in down:
        if d - key < 0: continue
        if any(a - .2 <= d - key and d <= b for a, b in full): starts.append(round(float(d - key), 3))
        if len(starts) >= 4: break
    bar = 4 * 60 / tempo if tempo else 0
    res = dict(file=path, dur=round(dur, 2), tempo=round(tempo, 1), beat=round(60 / tempo, 3) if tempo else None, bar=round(bar, 3), first_downbeats=[round(float(d), 2) for d in down[:6]],
               full=full[:8], holes=holes[:6], hits=[round(float(t), 2) for s, t in top], final_hit=round(final_hit, 2), music_start=starts)
    if starts:
        s0 = starts[0]; end_in_track = s0 + last
        res['one_section'] = dict(end_in_track=round(end_in_track, 2), fits=end_in_track <= dur, final_hit_minus_last=round(final_hit - end_in_track, 2))
        # two sections: A from s0; B so that the final hit lands on the last word; the switch on a downbeat of both
        res['B_offset'] = round(final_hit - last, 2)   # track time = film time + B_offset in section B
        nb = (final_hit - last - s0) / bar if bar else 0
        res['B_shift_bars'] = round(nb, 2)             # whole number = sections line up bar on bar
    return res


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd', choices=['measure']); ap.add_argument('files', nargs='+')
    ap.add_argument('--key', type=float, required=True); ap.add_argument('--last', type=float, required=True); ap.add_argument('--json')
    a = ap.parse_args(); out = []
    for f in a.files:
        r = measure(f, a.key, a.last); out.append(r)
        print(f"\n{f}\n  dur {r['dur']} s  tempo {r['tempo']} bpm (beat {r['beat']} s, bar {r['bar']} s)  first downbeats {r['first_downbeats']}")
        print(f"  full-energy windows {r['full']}\n  quiet holes {r['holes']}\n  main hits {r['hits']}  final hit {r['final_hit']}")
        print(f"  music_start candidates (downbeat - key {a.key}): {r['music_start']}")
        if 'one_section' in r: print(f"  one section from {r['music_start'][0]}: {r['one_section']}  |  section B offset {r['B_offset']} s ({r['B_shift_bars']} bars after A's start)")
    if a.json: json.dump(out, open(a.json, 'w'), indent=1)


if __name__ == '__main__':
    main()
