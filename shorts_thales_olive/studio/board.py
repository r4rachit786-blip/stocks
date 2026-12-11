# board: one still per camera key -> out/board/<tag>/SHEET.jpg  (python board.py <tag> [name:frame ...])
import subprocess, sys, os, shutil
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFilter, ImageStat
SC = os.environ.get("BOARD_SCALE", "0.3"); tag = sys.argv[1]; env = dict(os.environ, VIDEO='02_thales', REMOTION_LOOK='full')
keys = sys.argv[2:] or subprocess.run('npx tsx --tsconfig src/videos/02_thales/tsconfig.json src/engine/check/keys.ts', shell=True, capture_output=True, text=True, env=env).stdout.split('KEYS ')[1].split()
d = f'out/board/{tag}'; os.makedirs(d, exist_ok=True)
shutil.rmtree('out/bundle', ignore_errors=True)
r = subprocess.run('npx remotion bundle src/index.ts --out-dir out/bundle', shell=True, capture_output=True, text=True, env=env)
if not os.path.exists('out/bundle/index.html'): print(r.stdout[-800:], r.stderr[-800:]); sys.exit(1)
def detail(p):   # share of pixels with a real edge: a blank (unloaded) world is a smooth gradient with two cut-outs on it
    e = Image.open(p).convert('L').filter(ImageFilter.FIND_EDGES); h = e.histogram(); return sum(h[24:]) / sum(h)
def one(k):
    n, f = k.split(':'); f = min(int(f), 1923); p = f'{d}/{n}.png'; best = -1
    for _ in range(4):
        subprocess.run(f'npx remotion still out/bundle Video {p}.tmp.png --frame={f} --scale={SC} --gl=angle', shell=True, capture_output=True, env=env)
        if not os.path.exists(p + '.tmp.png'): continue
        q = detail(p + '.tmp.png')
        if q > best: best = q; shutil.copy(p + '.tmp.png', p)
        if q > 0.06: break
    im = Image.open(p).convert('RGB'); ImageDraw.Draw(im).text((6, 4), f'{n} f{f}' + ('' if best > 0.06 else ' BLANK?'), fill=(255, 255, 0)); print(n, round(best, 3), flush=True); return im
with ThreadPoolExecutor(2) as ex: ims = list(ex.map(one, keys))
w, h = ims[0].size; C = min(8, len(ims)); R = (len(ims) + C - 1) // C; S = Image.new('RGB', (w * C, h * R))
for i, im in enumerate(ims): S.paste(im, ((i % C) * w, (i // C) * h))
S.save(f'{d}/SHEET.jpg', quality=82); print('DONE')
