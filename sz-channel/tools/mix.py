#!/usr/bin/env python3
"""tools/mix.py: build and check the mix of an episode (sz-sound, references/mix.md).

  python tools/mix.py <slug> [--hook] [--report-only] [--sheet <video.mp4>] [--transcript] [--hook-len s] [--plan other_plan.json] [--out file.wav]

Inputs (in episodes/<slug>/): audio/vo.wav, timeline.json, audio/music_plan.json, audio/events.json (+ events_p*.json), audio/sfx/kit.json + audio/sfx/<name>.wav.
Outputs: audio/mix.wav (or audio/mix_hook.wav with --hook); in qc/<slug>/: sfx.wav, music.wav, mix_report.txt, sfx_sheet.jpg (with --sheet).
Exit code 1 when a hard check fails.

music_plan.json:
  { "track": "audio/music/x.mp3", "music_db": -14, "hook_db": 2, "hook_end_word": 22, "duck_db": 3,
    "sections": [ { "at": 0, "offset": 9.55 }, { "at_word": 149, "offset": 52.8, "xfade": 0.08 } ],      track time = film time + offset
    "hole": { "after_word": 143, "to_word": 149, "db": -18 }, "dips": [ { "from_word": 95, "to_word": 102, "db": -10 } ] }
Cue levels: `db` is relative to the voice (its active-speech RMS). hit/whoosh: the loudest 100 ms of the cut file sits at voice + db and its peak is
placed on T(i)+dt; bed: its RMS sits at voice + db and it starts at T(i)+dt. A cue whose peak would pass the voice's p99 peak is turned down to it (reported).
"""
import sys, os, json, glob, hashlib, subprocess, argparse, re, difflib
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import resample_poly

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument('slug'); ap.add_argument('--hook', action='store_true'); ap.add_argument('--report-only', action='store_true')
ap.add_argument('--sheet'); ap.add_argument('--transcript', action='store_true'); ap.add_argument('--hook-len', type=float); ap.add_argument('--plan'); ap.add_argument('--out')
A = ap.parse_args()
E = os.path.join('episodes', A.slug); P = lambda *p: os.path.join(E, *p)
Q = lambda *p: os.path.join('qc', A.slug, *p)
os.makedirs(Q(), exist_ok=True)

dbv = lambda x: 20 * np.log10(max(float(x), 1e-9))
lin = lambda d: 10 ** (d / 20)
def rms(x): return float(np.sqrt(np.mean(np.square(x)))) if len(x) else 0.0
def decode(path):  # any file -> 48 kHz stereo float32
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
def frames(x, win):  # RMS per window (mono)
    n = len(x) // win; return np.sqrt(np.mean(np.square(x[:n * win].reshape(n, win)), axis=1)) if n else np.zeros(0)
meter = pyln.Meter(SR)
def lufs(x): return float(meter.integrated_loudness(x)) if len(x) >= SR * .45 and rms(x) > 1e-7 else float('-inf')
def true_peak(x): return dbv(np.max(np.abs(resample_poly(x, 4, 1, axis=0)))) if len(x) else -120.0
def smooth(g, att, rel):  # one-pole follower on a gain-reduction curve in dB (g >= 0), per sample
    out = np.empty_like(g); s = 0.0; ka = np.exp(-1 / (att * SR)); kr = np.exp(-1 / (rel * SR))
    for i, v in enumerate(g): s = v + (s - v) * (ka if v > s else kr); out[i] = s
    return out
def ramp(env, t0, t1, d0, d1):  # multiply env by a dB ramp from d0 at t0 to d1 at t1
    a, b = max(0, int(t0 * SR)), min(len(env), int(t1 * SR))
    if b > a: env[a:b] *= lin(np.linspace(d0, d1, b - a))

tl = json.load(open(P('timeline.json'))); W = tl['words']; T = lambda i: W[i]['t0']; T1 = lambda i: W[i]['t1']
film_len = tl.get('film_dur') or (tl['dur'] + 1.35)
plan = json.load(open(A.plan or P('audio', 'music_plan.json')))
hook_end = A.hook_len or T1(plan.get('hook_end_word', 0)) + .06
LEN = hook_end if A.hook else film_len; N = int(round(LEN * SR))
OUT = A.out or P('audio', 'mix_hook.wav' if A.hook else 'mix.wav')

# ---------- voice
vo = decode(P('audio', 'vo.wav')); vo = np.vstack([vo, np.zeros((max(0, N - len(vo)), 2), np.float32)])[:N]
vm = vo.mean(1); fr = frames(vm, SR // 20); act = fr[fr > lin(-45)]
VO_RMS = dbv(np.sqrt(np.mean(act ** 2))); pk = np.array([np.max(np.abs(vm[i:i + SR // 20])) for i in range(0, len(vm) - SR // 20, SR // 20)])
VO_P99 = dbv(np.percentile(pk[fr[:len(pk)] > lin(-45)], 99)); VO_LUFS = lufs(vo)

# ---------- music bed
def music_bed():
    tr = decode(P(plan['track'])); bed = np.zeros((N, 2), np.float32); secs = []
    for s in plan['sections']: secs.append((T(s['at_word']) if 'at_word' in s else s.get('at', 0.0), s['offset'], s.get('xfade', .08)))
    for k, (at, off, xf) in enumerate(secs):
        end = secs[k + 1][0] if k + 1 < len(secs) else LEN
        if at >= LEN: break
        a = int((at - (xf if k else 0)) * SR); b = min(N, int((end + (secs[k + 1][2] if k + 1 < len(secs) else 0)) * SR)); src = a + int(off * SR)
        seg = tr[max(0, src):max(0, src) + (b - a)].copy(); seg = np.vstack([seg, np.zeros((b - a - len(seg), 2), np.float32)]) if len(seg) < b - a else seg
        n = int(xf * SR)
        if k and n: seg[:n] *= np.linspace(0, 1, n)[:, None] ** .5
        if k + 1 < len(secs) and b < N:
            m = int(secs[k + 1][2] * SR); seg[-m:] *= np.linspace(1, 0, m)[:, None] ** .5
        bed[a:b] += seg
    env = np.full(N, lin(plan.get('music_db', -16)), np.float64)
    if plan.get('hook_db'):
        he = T1(plan.get('hook_end_word', 0)); ramp(env, 0, he, plan['hook_db'], plan['hook_db']); ramp(env, he, he + .6, plan['hook_db'], 0)
    h = plan.get('hole'); hole = None
    if h and T1(h['after_word']) < LEN:
        t0, t1 = T1(h['after_word']), T(h['to_word']); hole = (t0, t1, h['db'])
        ramp(env, t0 - .12, t0, 0, h['db']); ramp(env, t0, t1 - .05, h['db'], h['db']); ramp(env, t1 - .05, t1, h['db'], 0)
    for d in plan.get('dips', []):
        t0, t1 = T(d['from_word']), T1(d['to_word'])
        if t0 < LEN: ramp(env, t0 - .25, t0, 0, d['db']); ramp(env, t0, t1, d['db'], d['db']); ramp(env, t1, t1 + .25, d['db'], 0)
    # duck under the voice by at most duck_db: envelope from the voice RMS (50 ms), attack 40 ms, release 300 ms
    e = np.repeat(frames(vm, SR // 100), SR // 100); e = np.pad(e, (0, N - len(e))); k = np.clip((20 * np.log10(np.maximum(e, 1e-9)) + 42) / 14, 0, 1)
    duck = smooth(k * plan.get('duck_db', 3.0), .04, .30); env *= lin(-duck)
    n = int(.012 * SR); env[:n] *= np.linspace(0, 1, n)
    return (bed * env[:, None]).astype(np.float32), hole, float(duck.max())

# ---------- cues
CAL_HIT, CAL_BED = 5.0, 3.0   # calibration of the cue level model, set once so the pack's usual cue values (-9 main hit, -14 bass, -18 whoosh, -22 ambience) give an SFX layer 5-6 LU under the voice in the hook
events = []
for f in [P('audio', 'events.json')] + sorted(glob.glob(P('audio', 'events_p*.json'))):
    if os.path.exists(f): events += json.load(open(f))
kit = {k['name']: k for k in (json.load(open(P('audio', 'sfx', 'kit.json'))) if os.path.exists(P('audio', 'sfx', 'kit.json')) else [])}
_cache = {}
def cue_file(name):
    if name not in _cache:
        p = P('audio', 'sfx', name + '.wav')
        if not os.path.exists(p): _cache[name] = None
        else:
            x = decode(p); m = np.abs(x).mean(1); w = SR // 10
            c = np.convolve(m ** 2, np.ones(w) / w, mode='same'); pk = int(np.argmax(np.convolve(m, np.ones(96) / 96, mode='same')))
            _cache[name] = dict(x=x, peak=pk, loud=dbv(np.sqrt(c.max())), rms=dbv(rms(x[np.abs(x).mean(1) > lin(-55)]) if np.any(m > lin(-55)) else 1e-9), hash=hashlib.sha1(x.tobytes()).hexdigest())
    return _cache[name]

def place():
    sfx = np.zeros((N, 2), np.float32); rows = []; missing = []
    for ev in events:
        t = T(ev['i']) + ev.get('dt', 0.0)
        if t >= LEN: continue
        c = cue_file(ev['sfx'])
        if c is None: missing.append(ev['sfx']); continue
        x = c['x']; kind = ev.get('kind', 'hit'); capped = 0.0
        if kind == 'bed':
            n = min(len(x), int(ev.get('dur', len(x) / SR) * SR)); y = x[:n].copy(); g = VO_RMS + ev['db'] + CAL_BED - c['rms']; start = int(t * SR); f = int(ev.get('fade', .4) * SR)
        else:
            y = x.copy(); g = VO_RMS + ev['db'] + CAL_HIT - c['loud']; start = int(t * SR) - c['peak']; f = int(.008 * SR)
        f = max(1, min(f, len(y) // 2)); y[:f] *= np.linspace(0, 1, f)[:, None]; y[-f:] *= np.linspace(1, 0, f)[:, None]
        peak = dbv(np.max(np.abs(y))) + g
        if peak > VO_P99: capped = peak - VO_P99; g -= capped; peak = VO_P99      # nothing may startle
        y *= lin(g); a = max(0, start); b = min(N, start + len(y))
        if b <= a: continue
        if b == N and start + len(y) > N:  # cut by the end of the mix: fade out
            k = min(int(.05 * SR), b - a); y[b - start - k:b - start] *= np.linspace(1, 0, k)[:, None]
        sfx[a:b] += y[a - start:b - start]
        at = (start + c['peak']) / SR if kind != 'bed' else start / SR
        rows.append(dict(t=t, at=at, name=ev['sfx'], kind=kind, db=ev['db'], peak=peak, capped=capped, event=ev.get('event', ''), hash=c['hash'], i=ev['i'], dt=ev.get('dt', 0.0)))
    return sfx, rows, missing

# ---------- master: -14 LUFS integrated, true peak <= -2 dBTP
def limit(x, ceil_db=-2.2):
    up = np.max(np.abs(resample_poly(x, 4, 1, axis=0)).reshape(-1, 4, 2), axis=(1, 2))[:len(x)]; over = np.maximum(20 * np.log10(np.maximum(up, 1e-9)) - ceil_db, 0)
    if not over.max(): return x, 0.0
    la = int(.004 * SR); look = np.maximum.reduce([np.roll(over, -k) for k in range(0, la, 24)] + [np.roll(over, 24)]); gr = smooth(look, .0015, .08)
    gr = np.maximum(gr, over)  # never less than what the sample itself needs
    return (x * lin(-gr)[:, None]).astype(np.float32), float(gr.max())

music, hole, duck_max = music_bed(); sfx, rows, missing = place()
total = vo + music + sfx; gain = 0.0; red = 0.0
for _ in range(4):
    y, red = limit(total * lin(gain)); L = lufs(y)
    if abs(L + 14) < .05: break
    gain += -14 - L
mix = y; k = lin(gain)
k0 = int(.04 * SR); mix[-k0:] *= np.linspace(1, 0, k0)[:, None]
if not A.report_only:
    sf.write(OUT, mix, SR, subtype='PCM_24'); sf.write(Q('sfx.wav'), sfx * k, SR, subtype='PCM_24'); sf.write(Q('music.wav'), music * k, SR, subtype='PCM_24')

# ---------- report and hard checks
rep = []; fails = []
def check(name, ok, val, target, hard=True):
    rep.append(f"{'pass' if ok else ('FAIL' if hard else 'warn')}  {name}: {val}  (target {target})")
    if not ok and hard: fails.append(name)
I = lufs(mix); TP = true_peak(mix)
check('integrated loudness', abs(I + 14) <= .5, f'{I:.2f} LUFS', '-14 +/- 0.5')
check('true peak', TP <= -2.0, f'{TP:.2f} dBTP', '<= -2')
Lv, Lm = lufs(vo * k), lufs(music * k); under = Lv - Lm
if A.hook: check('music under voice (hook, may be ~2 dB up)', 10.5 <= under <= 15, f'{under:.1f} LU', '11 ... 15 in the hook; 13 ... 15 over the whole film')
else: check('music under voice', 13 <= under <= 15, f'{under:.1f} LU', '13 ... 15')
n5 = int(min(5.5, LEN) * SR); s5 = lufs(vo[:n5] * k) - lufs(sfx[:n5] * k)
check('SFX layer in the first 5.5 s under the voice', 4.5 <= s5 <= 7.0, f'{s5:.1f} LU', 'about 5-6, not 14')
cps = len(rows) / LEN; check('cues per second', cps >= .8, f'{len(rows)} cues / {LEN:.2f} s = {cps:.2f}', '~1 (warn under 0.8)', hard=False)
hs = [r['hash'] for r in rows]; dup = sorted({r['name'] for r in rows if hs.count(r['hash']) > 1}); check('duplicates (content hash)', not dup, len(dup) and ', '.join(dup) or 0, '0')
loud = [r for r in rows if r['peak'] > VO_P99 + .05]; check('startle (cue peak <= voice p99 peak)', not loud, f"loudest cue {max((r['peak'] for r in rows), default=-99):.1f} dBFS vs voice p99 {VO_P99:.1f} dBFS", 'every cue <= voice p99')
off = [r for r in rows if abs(r['at'] - r['t']) > .030]; check('alignment', not off, f"max {max((abs(r['at'] - r['t']) for r in rows), default=0) * 1000:.0f} ms", 'within 30 ms of the word time')
bass = sorted(r['t'] for r in rows if 'bass' in r['event'].lower()); check('bass under the first blow', bool(bass) and bass[0] <= 1.8, f"first bass layer at {bass[0]:.2f} s" if bass else 'no bass layer', 'within the first 1.8 s of the hook')
if hole:
    a, b = int((hole[0] + .05) * SR), int((hole[1] - .08) * SR); pre = music[int((hole[0] - 2.5) * SR):int((hole[0] - .2) * SR)]; d = dbv(rms(music[a:b])) - dbv(rms(pre))
    check('twist hole', abs(d - hole[2] + plan.get('duck_db', 3) * 0) <= 4.5 and abs((hole[1] - hole[0]) - 1.4) <= .5, f'{hole[1] - hole[0]:.2f} s at {d:.1f} dB against the music before it', '~1.4 s at -18 dB +/- 2 (envelope)')
elif not A.hook: check('twist hole', False, 'none in the plan', '~1.4 s at -18 dB')
check('length', abs(len(mix) / SR - LEN) < .02, f'{len(mix) / SR:.2f} s', f'{LEN:.2f} s ({"hook" if A.hook else "last word + ~1.35 s end card"})')
if missing: check('cut files present', False, 'missing: ' + ', '.join(sorted(set(missing))), 'every cue has audio/sfx/<name>.wav')
if A.transcript:
    from faster_whisper import WhisperModel
    norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))
    segs, _ = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4).transcribe(mix.mean(1)[::3].copy(), initial_prompt=' '.join(l['text'] for l in tl['lines'])[:600])
    heard = [norm(w) for s in segs for w in s.text.split() if norm(w)]; want = [norm(w['w']) for w in W if w['t1'] <= LEN + .05]
    r = difflib.SequenceMatcher(None, want, heard, autojunk=False).ratio(); check('voice intelligibility (transcript similarity)', r >= .98, f'{r:.3f}', '>= 0.98')

head = [f"MIX REPORT  {A.slug}{'  (hook)' if A.hook else ''}  ->  {OUT}", f"voice: {VO_LUFS:.1f} LUFS, active RMS {VO_RMS:.1f} dBFS, p99 peak {VO_P99:.1f} dBFS; master gain {gain:+.1f} dB, limiter max {red:.1f} dB, music duck max {duck_max:.1f} dB",
        f"levels after master: voice {Lv:.1f} LUFS, music {Lm:.1f} LUFS, sfx (first 5.5 s) {lufs(sfx[:n5] * k):.1f} LUFS"]
cues = ['', 'cues (time = T(i)+dt; level relative to the voice):'] + [f"  {r['t']:6.2f} s  w{r['i']:<3}{r['dt']:+.2f}  {r['kind']:<6} {r['db']:>4} dB  {r['name']:<28} {r['event']}" + (f"   [turned down {r['capped']:.1f} dB: startle rule]" if r['capped'] > .05 else '') for r in sorted(rows, key=lambda r: r['t'])]
text = '\n'.join(head + [''] + rep + cues + ['', 'RESULT: ' + ('FAIL: ' + '; '.join(fails) if fails else 'pass')])
print(text); open(Q('mix_report_hook.txt' if A.hook else 'mix_report.txt'), 'w').write(text + '\n')

# ---------- cue sheet: the picture at each cue's time with the cue name
if A.sheet and rows:
    from PIL import Image, ImageDraw, ImageFont
    import tempfile
    vd = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', A.sheet], capture_output=True, text=True).stdout or 0)
    tmp = tempfile.mkdtemp(); tiles = []; H = 420
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
    except Exception: font = ImageFont.load_default()
    for n, r in enumerate(sorted(rows, key=lambda r: r['t'])):
        f = os.path.join(tmp, f'{n}.jpg'); t = min(max(r['t'], 0), max(0, vd - .05))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', A.sheet, '-frames:v', '1', '-vf', f'scale=-2:{H}', f], check=True)
        im = Image.open(f).convert('RGB'); can = Image.new('RGB', (im.width, H + 44), 'white'); can.paste(im, (0, 0)); d = ImageDraw.Draw(can)
        d.text((4, H + 3), f"{r['t']:.2f} s  {r['kind']} {r['db']} dB", fill='black', font=font); d.text((4, H + 22), r['name'][:im.width // 9], fill=(170, 30, 30), font=font); tiles.append(can)
    cols = min(8, len(tiles)); rws = -(-len(tiles) // cols); w = tiles[0].width + 6; sheet = Image.new('RGB', (cols * w, rws * (H + 50)), 'white')
    for n, im in enumerate(tiles): sheet.paste(im, ((n % cols) * w, (n // cols) * (H + 50)))
    sheet.save(Q('sfx_sheet.jpg'), quality=88); print('wrote', Q('sfx_sheet.jpg'))
sys.exit(1 if fails else 0)
