#!/usr/bin/env python3
"""Build the soundtrack for the Thales short: voice + real recorded effects + ambience + music.

  python sound.py                 -> out/sound/mix.wav (stereo, 48 kHz, -14 LUFS, peaks under -1 dBTP)
  python sound.py --mux FILM.mp4  -> also writes FILM with the new sound (picture copied, not re-encoded)
  python sound.py --stems         -> also writes voice / effects / ambience / music as separate files

Every sound is a real recording from audio/lib (sources and licences: audio/LICENSES.csv).
Times are seconds on the voice clock (src/videos/02_thales/timeline.ts).
Needs: numpy, scipy, soundfile (pip install numpy scipy soundfile) and ffmpeg on PATH.
"""
import argparse, shutil, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt

SR = 48000
HERE = Path(__file__).parent
LIB = HERE / 'audio' / 'lib'
VOICE = HERE / 'public' / '02_thales' / 'voice.wav'
DUR = 1924 / 30
N = int(round(DUR * SR))


def db(x):
    return 10 ** (x / 20)


def load(name):
    """A library sound as float stereo at 48 kHz."""
    p = name if isinstance(name, Path) else next((LIB / f'{name}{e}' for e in ('.flac', '.wav', '.ogg', '.mp3')
                                                  if (LIB / f'{name}{e}').exists()), None)
    if p is None:
        sys.exit(f'Missing sound: audio/lib/{name}')
    x, sr = sf.read(str(p), dtype='float32', always_2d=True)
    if sr != SR:
        x = resample_poly(x, SR, sr, axis=0).astype('float32')
    if x.shape[1] == 1:
        x = np.repeat(x, 2, axis=1)
    x = x[:, :2]
    if x[:, 1].std() > 0 and np.corrcoef(x[:, 0], x[:, 1])[0, 1] < -0.25:
        x = np.repeat(x[:, :1], 2, axis=1)  # channels in antiphase would vanish on a phone speaker: use one
    return x


def filt(x, hp=None, lp=None):
    if hp:
        x = sosfilt(butter(2, hp, 'highpass', fs=SR, output='sos'), x, axis=0)
    if lp:
        x = sosfilt(butter(2, lp, 'lowpass', fs=SR, output='sos'), x, axis=0)
    return x.astype('float32')


def fades(x, fin=0.004, fout=0.03):
    x = x.copy()
    a, b = min(len(x), int(fin * SR)), min(len(x), int(fout * SR))
    if a:
        x[:a] *= np.linspace(0, 1, a)[:, None] ** 2
    if b:
        x[-b:] *= np.linspace(1, 0, b)[:, None] ** 2
    return x


def onset(x, thr_db=-30):
    """First sample within thr_db of the peak: the audible start."""
    m = np.abs(x).max(axis=1)
    return int(np.argmax(m >= m.max() * db(thr_db))) if m.max() > 0 else 0


def pan(x, p):
    """Equal-power pan, -1 left .. 1 right, of the mono sum (keeps the stereo sound when p is 0)."""
    if not p:
        return x
    m = x.mean(axis=1)
    a = (p + 1) * np.pi / 4
    return np.stack([m * np.cos(a) * 1.414, m * np.sin(a) * 1.414], axis=1).astype('float32')


def place(bus, x, t):
    i = int(round(t * SR))
    if i < 0:
        x, i = x[-i:], 0
    x = x[:max(0, N - i)]
    bus[i:i + len(x)] += x


def shot(bus, t, name, peak=-12, trim=None, anchor='onset', pan_=0, hp=None, lp=None, fin=0.004, fout=0.05,
         rate=1.0, rev=False):
    """One sound: its audible start (or its peak) lands on t, at the given peak level in dBFS."""
    x = load(name)
    if trim:
        x = x[int(trim[0] * SR):int(trim[1] * SR)]
    if rate != 1.0:
        x = resample_poly(x, 100, int(round(100 * rate)), axis=0).astype('float32')
    if rev:
        x = x[::-1]
    x = fades(filt(x, hp, lp), fin, fout)
    pk = np.abs(x).max()
    if pk <= 0:
        return
    x = pan(x * (db(peak) / pk), pan_)
    lead = onset(x) if anchor == 'onset' else int(np.argmax(np.abs(x).max(axis=1))) if anchor == 'peak' else 0
    place(bus, x, t - lead / SR)


def rms_db(x):
    """Level of the louder half of 400 ms windows: what the ear takes as the loudness of a steady sound."""
    w = int(0.4 * SR)
    if len(x) < w:
        return 20 * np.log10(max(1e-9, np.sqrt((x ** 2).mean())))
    r = np.sqrt((x[:len(x) // w * w].reshape(-1, w, 2) ** 2).mean(axis=(1, 2)))
    r = np.sort(r)[len(r) // 2:]
    return 20 * np.log10(max(1e-9, r.mean()))


def bed(bus, t0, t1, name, level=-40, src=0.0, fin=1.0, fout=1.5, hp=None, lp=None, curve=None):
    """A steady recording from t0 to t1 at the given level (dBFS RMS); looped with a crossfade if too short."""
    x = filt(load(name), hp, lp)
    x = x[int(src * SR):]
    need = int((t1 - t0) * SR)
    xf = int(0.5 * SR)
    while len(x) < need and len(x) > 2 * xf:
        k = np.linspace(0, 1, xf)[:, None]
        x = np.concatenate([x[:-xf], x[-xf:] * np.sqrt(1 - k) + x[:xf] * np.sqrt(k), x[xf:]])
    x = x[:need]
    x = x * db(level - rms_db(x))
    x = fades(x, fin, fout)
    if curve is not None:  # [(seconds from t0, gain dB), ...]
        tt = np.arange(len(x)) / SR
        x = x * db(np.interp(tt, [c[0] for c in curve], [c[1] for c in curve]))[:, None]
    place(bus, x.astype('float32'), t0)


def envelope(v, attack=0.015, release=0.28):
    """Speech presence 0..1 from the voice: fast up, slow down."""
    m = np.abs(v).max(axis=1)
    w = int(0.02 * SR)
    r = np.sqrt(np.convolve(m ** 2, np.ones(w) / w, 'same'))
    e = np.clip((20 * np.log10(np.maximum(r, 1e-6)) + 42) / 16, 0, 1)
    out = np.empty_like(e)
    a, b, s = np.exp(-1 / (attack * SR)), np.exp(-1 / (release * SR)), 0.0
    for i, x in enumerate(e):
        c = a if x > s else b
        s = c * s + (1 - c) * x
        out[i] = s
    return out.astype('float32')


def lufs(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true:framelog=quiet',
                        '-f', 'null', '-'], capture_output=True, text=True)
    tail = r.stderr.split('Integrated loudness:')[-1]
    i = float(tail.split('I:')[1].split('LUFS')[0])
    tp = float(tail.split('Peak:')[1].split('dBFS')[0]) if 'Peak:' in tail else 0.0
    return i, tp


def build(out_dir, stems=False):
    from cues import AMBIENCE, EFFECTS, MUSIC  # the sound list for this film
    import cues
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    voice = np.zeros((N, 2), 'float32')
    v = filt(load(VOICE), hp=70)
    voice[:min(N, len(v))] = v[:N]
    env = envelope(voice)

    fx, amb, mus = (np.zeros((N, 2), 'float32') for _ in range(3))
    fxd = np.zeros((N, 2), 'float32')  # sounds that must step right back while the narrator speaks (duck=True)
    for c in EFFECTS:
        o = dict(c[2]) if len(c) > 2 else {}
        shot(fxd if o.pop('duck', False) else fx, c[0], c[1], **o)
    for c in AMBIENCE:
        bed(amb, c[0], c[1], c[2], **(c[3] if len(c) > 3 else {}))
    for c in MUSIC:
        bed(mus, c[0], c[1], c[2], **(c[3] if len(c) > 3 else {}))

    # The voice leads: effects dip a little under words, ambience and music more.
    vg = db(-18 - rms_db(voice))
    voice *= vg
    fx = (fx * (1 - 0.18 * env)[:, None] + fxd * (1 - 0.78 * env)[:, None]) * db(getattr(cues, 'FX_GAIN', 0.0))
    amb *= db(getattr(cues, 'AMB_GAIN', 0.0)) * (1 - 0.35 * env)[:, None]
    mus *= (1 - 0.42 * env)[:, None]
    mix = voice + fx + amb + mus

    raw = out_dir / 'mix_raw.wav'
    sf.write(str(raw), mix / max(1.0, np.abs(mix).max() / 0.98), SR, subtype='PCM_24')
    wav = out_dir / 'mix.wav'
    gain = -14.0 - lufs(raw)[0]
    for _ in range(4):  # the limiter takes a little back: nudge until within 0.1 LU
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af',
                        f'volume={gain:.2f}dB,alimiter=limit=0.8:attack=3:release=60:level=false',
                        '-ar', str(SR), '-c:a', 'pcm_s24le', str(wav)], check=True)
        i, tp = lufs(wav)
        if abs(-14.0 - i) < 0.1:
            break
        gain += -14.0 - i
    raw.unlink()
    print(f'Mix: {wav}  {i:.1f} LUFS, true peak {tp:.1f} dBTP, {DUR:.2f} s, stereo')
    if stems:
        for n, b in (('voice', voice), ('effects', fx), ('ambience', amb), ('music', mus)):
            sf.write(str(out_dir / f'stem_{n}.wav'), np.clip(b * db(gain), -1, 1), SR, subtype='PCM_24')
    return wav


def mux(wav, film):
    """Put the mix on a finished film without touching the picture."""
    film = Path(film)
    tmp = film.with_name(film.stem + '_newsound.mp4')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(film), '-i', str(wav), '-map', '0:v:0', '-map', '1:a:0',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-ac', '2', '-shortest', '-movflags', '+faststart',
                    str(tmp)], check=True)
    old = film.with_name(film.stem + '_old_sound.mp4')
    if not old.exists():
        film.rename(old)
    else:
        film.unlink()
    tmp.rename(film)
    print(f'Film: {film}  (the earlier one is kept as {old.name})')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(HERE / 'out' / 'sound'))
    ap.add_argument('--mux')
    ap.add_argument('--stems', action='store_true')
    a = ap.parse_args()
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg not found. Windows: winget install ffmpeg')
    sys.path.insert(0, str(HERE / 'audio'))
    w = build(a.out, a.stems)
    if a.mux:
        mux(w, a.mux)
