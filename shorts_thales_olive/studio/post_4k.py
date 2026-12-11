#!/usr/bin/env python3
"""Finish a 4K render: dissolves at take changes, audio mix, encode, copy to Downloads.

Run after the 4K PNG frames are rendered (render_4k.command / render_4k.bat do both):
  python3 post_4k.py out/thales_4k_frames
Options:
  --bed music.mp3        Pixabay music bed, mixed 12 dB under the voice
  --sfx cues.txt         lines "seconds  path/to/sfx.mp3  gain_dB" (Mixkit SFX)
  --dest DIR             where to deliver (default: ~/Downloads/Thales_Olive_4K)
Needs: ffmpeg on PATH (Mac: brew install ffmpeg, Windows: winget install ffmpeg), Pillow (pip install pillow).
"""
import argparse, os, shutil, subprocess, sys
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

FPS = 30
FF = ['ffmpeg']  # a full ffmpeg (Remotion's bundled copy lacks the loudness filters)
VOICE = Path(__file__).parent / 'public/02_thales/voice.wav'
# Take starts (seconds) from src/videos/02_thales/takes.ts. 42.42 ("name") is the one hard cut (skill F03).
DISSOLVE_AT = [4.42, 8.16, 11.46, 15.34, 24.76, 27.2, 33.52, 36.58, 43.16, 48.98, 54.86, 56.38]
DISSOLVE_FRAMES = 4  # skill F03: 3-6 frames


def diff(a, b):
    small = (270, 480)
    d = ImageChops.difference(Image.open(a).convert('L').resize(small), Image.open(b).convert('L').resize(small))
    return ImageStat.Stat(d).mean[0]


def find_cut(frames, t):
    """The real cut frame near t: the frame that differs most from the one before it."""
    n = round(t * FPS)
    best = max(range(max(1, n - 3), min(len(frames), n + 4)), key=lambda i: diff(frames[i - 1], frames[i]))
    return best


def lufs(path):
    r = subprocess.run([*FF, '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=framelog=quiet',
                        '-f', 'null', '-'], capture_output=True, text=True)
    tail = r.stderr.split('Integrated loudness:')[-1]
    return float(tail.split('I:')[1].split('LUFS')[0])


def run(cmd):
    print('>', ' '.join(map(str, cmd)))
    subprocess.run(cmd, check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('frames')
    ap.add_argument('--bed')
    ap.add_argument('--sfx')
    ap.add_argument('--plain-audio', action='store_true', help='voice + cue list only (the old mix)')
    ap.add_argument('--dest', default=str(Path.home() / 'Downloads' / 'Thales_Olive_4K'))
    a = ap.parse_args()

    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg not found. Mac: brew install ffmpeg   Windows: winget install ffmpeg')
    src = sorted(Path(a.frames).glob('*.png'), key=lambda f: int(''.join(c for c in f.stem if c.isdigit()) or 0))
    if not src:
        sys.exit(f'No PNG frames in {a.frames}')
    w, h = Image.open(src[0]).size
    print(f'{len(src)} frames, {w}x{h}')
    if (w, h) != (2160, 3840):
        print('WARNING: frames are not 2160x3840 (4K). Was --scale=2 used?')

    dest = Path(a.dest).expanduser()
    fdir = dest / 'frames'
    fdir.mkdir(parents=True, exist_ok=True)

    # 1) Frames with dissolves: the outgoing shot's last frame fades into the incoming shot,
    #    so the cut and the voice stay in sync.
    blend = {}
    for t in DISSOLVE_AT:
        c = find_cut(src, t)
        last = src[c - 1]
        for k in range(DISSOLVE_FRAMES):
            if c + k < len(src):
                blend[c + k] = (last, (k + 1) / (DISSOLVE_FRAMES + 1))
        print(f'dissolve at {t:6.2f}s -> frame {c}')
    for i, f in enumerate(src):
        out = fdir / f'frame_{i:05d}.png'
        if i in blend:
            last, mix = blend[i]
            Image.blend(Image.open(last).convert('RGB'), Image.open(f).convert('RGB'), mix).save(out)
        else:
            shutil.copyfile(f, out)

    # 2) Audio. The full soundtrack (voice + real recorded effects + ambience + music, stereo) comes from sound.py;
    #    the simple chain below is only the fallback when its sound library or Python modules are missing.
    wav = None
    if not a.plain_audio:
        try:
            sys.path.insert(0, str(Path(__file__).parent)); sys.path.insert(0, str(Path(__file__).parent / 'audio'))
            import sound
            wav = sound.build(dest)
        except (Exception, SystemExit) as e:
            print(f'WARNING: full soundtrack not built ({e}); using the plain voice + cue mix instead.')
            wav = None
    if wav is None:
        wav = plain_mix(a, dest, len(src))

    # 3) Encode (skill: libx264, yuv420p, crf 14).
    mp4 = dest / 'Thales_Olive_4K.mp4'
    run([*FF, '-y', '-framerate', str(FPS), '-i', str(fdir / 'frame_%05d.png'), '-i', str(wav),
         '-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-crf', '14',
         '-c:a', 'aac', '-b:a', '256k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(mp4)])
    print(f'\nDone: {mp4}  ({lufs(mp4):.1f} LUFS)\nFrames: {fdir}')


def plain_mix(a, dest, nframes):
    """Voice at -14 LUFS, bed 12 dB under it, SFX at the cues, whole mix to -14 LUFS / -1 dBTP."""
    dur = nframes / FPS
    inputs = ['-i', str(VOICE)]
    chains = ['[0:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[v]']
    mix = ['[v]']
    if a.bed:
        inputs += ['-stream_loop', '-1', '-i', a.bed]
        chains.append(f'[1:a]loudnorm=I=-26:TP=-6,atrim=0:{dur},afade=t=in:d=1,afade=t=out:st={dur - 2}:d=2,aresample=48000[b]')
        mix.append('[b]')
    if a.sfx:
        for line in Path(a.sfx).read_text().splitlines():
            p = line.split('#')[0].split()
            if len(p) < 2:
                continue
            t, path, gain = float(p[0]), p[1], float(p[2]) if len(p) > 2 else -6.0
            idx = sum(1 for x in inputs if x == '-i')
            inputs += ['-i', path]
            ms = int(t * 1000)
            chains.append(f'[{idx}:a]volume={gain}dB,adelay={ms}|{ms},aresample=48000[s{idx}]')
            mix.append(f'[s{idx}]')
    chains.append(f'{"".join(mix)}amix=inputs={len(mix)}:normalize=0:duration=first,apad,atrim=0:{dur},'
                  'loudnorm=I=-14:TP=-1:LRA=11,aresample=48000[out]')
    raw = dest / 'mix_raw.wav'
    run([*FF, '-y', *inputs, '-filter_complex', ';'.join(chains), '-map', '[out]', '-ar', '48000', str(raw)])
    # Second pass: measure, then set the gain so the mix lands on -14 LUFS exactly (peaks limited to -1 dBTP).
    wav = dest / 'mix.wav'
    gain = -14.0 - lufs(raw)
    for _ in range(3):  # the limiter takes a little back: nudge until within 0.1 LU
        run([*FF, '-y', '-v', 'error', '-i', str(raw), '-af',
             f'volume={gain:.2f}dB,alimiter=limit=0.89:level=false', '-ar', '48000', str(wav)])
        off = -14.0 - lufs(wav)
        if abs(off) < 0.1:
            break
        gain += off
    raw.unlink()
    print(f'Mix loudness: {lufs(wav):.1f} LUFS (target -14)')
    return wav


if __name__ == '__main__':
    main()
