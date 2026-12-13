#!/usr/bin/env python3
"""tools/kit.py <slug>: cut every entry of audio/sfx/kit.json from audio/sfx_raw/ into audio/sfx/<name>.wav (48 kHz stereo).

kit.json entry: { "name", "source", "licence", "event", "raw": "file in sfx_raw", "start": s, "len": s, "fade": s (optional, default 0.008),
                  "layers": [ { "raw", "start", "len", "at": offset in the cut, "db": gain } ] (optional: more slices summed into the same cut) }
Prints each cut's length, peak and content hash; exits 1 on a missing raw file or two cuts with the same content.
"""
import sys, os, json, hashlib, subprocess
import numpy as np, soundfile as sf
SR = 48000; E = os.path.join('episodes', sys.argv[1], 'audio'); kit = json.load(open(os.path.join(E, 'sfx', 'kit.json'))); seen = {}; bad = 0
def cut(raw, start, ln):
    p = os.path.join(E, 'sfx_raw', raw)
    if not os.path.exists(p): raise FileNotFoundError(p)
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{start:.3f}', '-t', f'{ln:.3f}', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.float32).reshape(-1, 2).copy()
for k in kit:
    try:
        x = cut(k['raw'], k['start'], k['len'])
        for L in k.get('layers', []):
            y = cut(L['raw'], L['start'], L['len']) * 10 ** (L.get('db', 0) / 20); a = int(L.get('at', 0) * SR); n = max(len(x), a + len(y))
            x = np.vstack([x, np.zeros((n - len(x), 2), np.float32)]); x[a:a + len(y)] += y
    except FileNotFoundError as e: print('MISSING', e); bad = 1; continue
    f = max(1, min(int(k.get('fade', .008) * SR), len(x) // 2)); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]
    pk = float(np.max(np.abs(x))); x = x / max(pk, 1e-9) * 10 ** (-3 / 20)  # every cut peaks at -3 dBFS; the mix sets the level
    sf.write(os.path.join(E, 'sfx', k['name'] + '.wav'), x, SR, subtype='PCM_24'); h = hashlib.sha1(x.tobytes()).hexdigest()
    if h in seen: print('DUPLICATE', k['name'], '=', seen[h]); bad = 1
    seen[h] = k['name']; print(f"{k['name']:<26} {len(x) / SR:5.2f} s  from {k['raw']} @ {k['start']}")
sys.exit(bad)
