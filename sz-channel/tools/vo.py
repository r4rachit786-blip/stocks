#!/usr/bin/env python3
"""Voice take -> film tempo, pauses and word timeline (sz-story references/timeline.md).

python3 tools/vo.py <slug> [--take take_v1.mp3] [--wpm 240] [--pauses "3:0.3,11:0.25,18:0.2"] [--cap 0.12] [--test]

--pauses is by sentence number (the pause goes before the first word of that sentence).
Writes episodes/<slug>/audio/vo.wav (48 kHz mono) and episodes/<slug>/timeline.json; with --test only audio/vo_test.wav.
Checks: transcript similarity, rate, level of each sentence. Exit code 1 when a hard check fails.
"""
import sys, os, json, re, subprocess, difflib, argparse
import numpy as np, soundfile as sf

SR = 48000
ap = argparse.ArgumentParser()
ap.add_argument('slug'); ap.add_argument('--take', default='take_v1.mp3'); ap.add_argument('--wpm', type=float, default=240)
ap.add_argument('--pauses', default=''); ap.add_argument('--cap', type=float, default=0.12); ap.add_argument('--thr', type=float, default=-46.0); ap.add_argument('--test', action='store_true')
A = ap.parse_args()
E = os.path.join('episodes', A.slug); AUD = os.path.join(E, 'audio')
lines = json.load(open(os.path.join(E, 'lines.json'), encoding='utf-8'))
script = [(w, l['id']) for l in lines for w in l['text'].split()]
first_word = {}
for i, (w, lid) in enumerate(script): first_word.setdefault(lid, i)
pauses = {int(k): float(v) for k, v in (p.split(':') for p in A.pauses.split(',') if p)}

def norm(w): return re.sub(r"[^a-z0-9']", '', w.lower().replace('’', "'"))
def ff(*a): subprocess.run(['ffmpeg', '-y', '-v', 'error', *a], check=True)
def load(p): a, sr = sf.read(p, dtype='float32'); assert sr == SR; return a if a.ndim == 1 else a.mean(1)
def db(x): return 20 * np.log10(max(float(np.sqrt(np.mean(x ** 2))) if len(x) else 0, 1e-9))

_model = None
NUM = {'1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten'}
SOUND_ALIKE = {'hanger': 'hangar', 'hangers': 'hangars'}  # same sound, the recogniser's spelling

def tidy(words):
    """Undo the recogniser's written forms ("$2 million" -> "two million dollars", homophone spellings) so only real differences count."""
    out = []; dollars = False
    for w, t0, t1 in words:
        m = re.fullmatch(r'\$(\d+)([.,]?)', w.strip())
        if m and m.group(1) in NUM:
            out.append((NUM[m.group(1)], t0, t1)); dollars = True; continue
        k = norm(w)
        if k in SOUND_ALIKE: w = SOUND_ALIKE[k]
        out.append((w, t0, t1))
        if dollars and k in ('million', 'thousand', 'hundred', 'billion'): out.append(('dollars', t1, t1)); dollars = False
        elif dollars and k not in ('million', 'thousand', 'hundred', 'billion'): dollars = False
    return out

def whisper(a48, prompt=True):
    global _model
    from faster_whisper import WhisperModel
    if _model is None: _model = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)
    a16 = a48[::3].copy()  # 48k -> 16k; speech band only, good enough for recognition
    segs, _ = _model.transcribe(a16, word_timestamps=True, vad_filter=False,
                                initial_prompt=' '.join(l['text'] for l in lines)[:600] if prompt else None)
    return tidy([(w.word.strip(), w.start, w.end) for s in segs for w in s.words if norm(w.word)])

def best_align(a48):
    """Recognise with and without the script as a hint; the hint can make the recogniser skip a stretch, so keep the closer reading."""
    r1 = align(whisper(a48, True))
    if r1[1] >= 0.99: return r1
    r2 = align(whisper(a48, False))
    return r2 if r2[1] > r1[1] else r1

def align(heard):
    """Script word -> (t0, t1), from the heard words; unmatched words are spread over the gap."""
    sw = [norm(w) for w, _ in script]; hw = [norm(w) for w, _, _ in heard]
    sm = difflib.SequenceMatcher(None, sw, hw, autojunk=False); T = [None] * len(sw); diffs = []
    for op, i1, i2, j1, j2 in sm.get_opcodes():
        if op == 'equal':
            for k in range(i2 - i1): T[i1 + k] = (heard[j1 + k][1], heard[j1 + k][2])
        else:
            diffs.append((' '.join(w for w, _ in script[i1:i2]), ' '.join(h[0] for h in heard[j1:j2])))
            if i2 > i1 and j2 > j1:
                a, b = heard[j1][1], heard[j2 - 1][2]
                for k in range(i2 - i1): T[i1 + k] = (a + (b - a) * k / (i2 - i1), a + (b - a) * (k + 1) / (i2 - i1))
    for i in range(len(T)):  # words with no heard counterpart: squeeze between neighbours
        if T[i] is None:
            p = T[i - 1][1] if i and T[i - 1] else 0.0
            n = next((T[j][0] for j in range(i + 1, len(T)) if T[j]), p + 0.2)
            T[i] = (p, min(n, p + 0.2))
    return T, sm.ratio(), diffs

def silences(a, thr_db=None, min_len=0.04):
    thr_db = A.thr if thr_db is None else thr_db; hop = SR // 200; n = len(a) // hop
    e = np.sqrt(np.mean(a[:n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12); q = 20 * np.log10(e) < thr_db
    out = []; i = 0
    while i < n:
        if q[i]:
            j = i
            while j < n and q[j]: j += 1
            if (j - i) * hop / SR >= min_len: out.append((i * hop, j * hop))
            i = j
        else: i += 1
    return out

def fade(x, n=480):
    x = x.copy(); n = min(n, len(x) // 2)
    if n: r = np.linspace(0, 1, n, dtype=np.float32); x[:n] *= r; x[-n:] *= r[::-1]
    return x

# 1. decode, first pass: where each sentence starts in the raw take
os.makedirs(AUD, exist_ok=True); raw_wav = os.path.join(AUD, '_raw.wav')
ff('-i', os.path.join(AUD, 'vo', A.take), '-ac', '1', '-ar', str(SR), raw_wav); raw = load(raw_wav); raw = raw * (0.89 / float(np.max(np.abs(raw))))
T0, ratio0, _ = best_align(raw)
print(f'take: {len(raw) / SR:.2f} s, {len(script) / (len(raw) / SR) * 60:.0f} wpm, first-pass similarity {ratio0:.3f}')

# 2. cap every silence (cut only inside silence, 10 ms fades), trim head and tail
sil = silences(raw); pieces = []; pos = 0; cap = int(A.cap * SR)
for s, e in sil:
    head = s == 0; tail = e >= len(raw) - SR // 50
    keep = int(0.02 * SR) if (head or tail) else cap
    if e - s > keep:
        a_end = s + (0 if head else keep // 2); b_start = e - (0 if tail else keep - keep // 2)
        if head: b_start = e - keep
        if tail: a_end = s + keep
        pieces.append((pos, a_end)); pos = b_start
pieces.append((pos, len(raw)))
pieces = [(a, b) for a, b in pieces if b > a]
capped = np.concatenate([fade(raw[a:b]) for a, b in pieces])
def to_capped(t):
    x = int(t * SR); acc = 0
    for a, b in pieces:
        if x < a: return acc / SR
        if x <= b: return (acc + x - a) / SR
        acc += b - a
    return acc / SR
print(f'after capping silences at {A.cap} s: {len(capped) / SR:.2f} s ({len(pieces) - 1} cuts)')

# 3. time-stretch (pitch kept) so the speech with its pauses hits the target rate
extra = sum(max(0.0, p - A.cap) for p in pauses.values())
target = len(script) / A.wpm * 60 - extra
factor = (len(capped) / SR) / target
cap_wav = os.path.join(AUD, '_capped.wav'); st_wav = os.path.join(AUD, '_stretched.wav'); sf.write(cap_wav, capped, SR)
chain = []; f = factor
while f > 2.0: chain.append('atempo=2.0'); f /= 2.0
chain.append(f'atempo={f:.5f}')
ff('-i', cap_wav, '-filter:a', ','.join(chain), '-ar', str(SR), st_wav); st = load(st_wav)
real = (len(capped) / SR) / (len(st) / SR)
print(f'tempo factor {factor:.3f} -> {len(st) / SR:.2f} s')

# 4. the designated pauses, inserted inside the silence before the sentence
ssil = silences(st, min_len=0.02); out = []; pos = 0
for n in sorted(pauses):
    lid = f'l{n}'
    if lid not in first_word or first_word[lid] == 0: continue
    t = to_capped(T0[first_word[lid]][0]) / real
    cands = [(abs((s + e) / 2 / SR - t), s, e) for s, e in ssil if (s + e) / 2 / SR < t + 0.15]
    if not cands: print(f'WARN no silence found before sentence {n}'); continue
    _, s, e = min(cands); mid = (s + e) // 2; add = max(0, int(pauses[n] * SR) - (e - s))
    out.append(fade(st[pos:mid])); out.append(np.zeros(add, dtype=np.float32)); pos = mid
out.append(fade(st[pos:])); vo = np.concatenate(out)
vo = np.concatenate([vo, np.zeros(int(0.2 * SR), dtype=np.float32)])
peak = float(np.max(np.abs(vo))); vo = vo * (0.89 / peak) if peak > 0 else vo
dst = os.path.join(AUD, 'vo_test.wav' if A.test else 'vo.wav'); sf.write(dst, vo, SR)

# 5. second pass on the result: word times and the checks
T, ratio, diffs = best_align(vo); dur = len(vo) / SR
speech_end = T[-1][1]; wpm = len(script) / speech_end * 60
print(f'\nresult: {dst}  {dur:.2f} s, last word ends {speech_end:.2f} s, {wpm:.0f} wpm')
print(f'transcript similarity {ratio:.4f}; differences ({len(diffs)}):')
for a, b in diffs: print(f'   script "{a}"  heard "{b}"')
whole = db(vo[:int(speech_end * SR)]); flags = []
for l in lines:
    idx = [i for i, (_, lid) in enumerate(script) if lid == l['id']]
    seg = vo[int(T[idx[0]][0] * SR):int(T[idx[-1]][1] * SR)]; d = db(seg) - whole
    if d < -6 or d > 4: flags.append((l['id'], round(d, 1)))
print('level per sentence:', 'all within -6..+4 dB of the whole' if not flags else f'FLAGGED {flags}')
fsil = silences(vo, min_len=0.02); gaps = {}
for n in sorted(pauses):
    t = T[first_word[f'l{n}']][0]; c = [(abs(e / SR - t), (e - s) / SR) for s, e in fsil if abs(e / SR - t) < 0.25]
    gaps[n] = round(min(c)[1], 2) if c else None
print('designated pauses measured (s):', gaps)
others = sorted((round((e - s) / SR, 2) for s, e in fsil[:-1] if not any(abs(e / SR - T[first_word[f'l{n}']][0]) < 0.25 for n in pauses)), reverse=True)[:4]
print('longest other silences (s):', others)
ok = ratio >= 0.99 and 230 <= wpm <= 250 and not flags
print('CHECKS:', 'pass' if ok else 'FAIL (similarity >= 0.99, rate 230-250 wpm, levels)')
if not A.test:
    tl = {'dur': round(speech_end, 3), 'film_dur': round(speech_end + 0.2, 3), 'lines': lines,
          'words': [{'i': i, 'w': w, 't0': round(T[i][0], 3), 't1': round(T[i][1], 3), 'line': lid} for i, (w, lid) in enumerate(script)]}
    json.dump(tl, open(os.path.join(E, 'timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('wrote', os.path.join(E, 'timeline.json'))
for p in (raw_wav, cap_wav, st_wav):
    if os.path.exists(p): os.remove(p)
sys.exit(0 if ok else 1)
