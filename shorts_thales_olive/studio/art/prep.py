# Prepares the illustrated plates in art/raw for the studio: trims, slices the sprite sheets into cut-outs, writes public/art/*
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
RAW, OUT = 'art/raw', 'public/art'; os.makedirs(OUT + '/props', exist_ok=True); meta = {}
def trim(n):
    a = Image.open(f'{RAW}4k/{n}.png' if os.path.exists(f'{RAW}4k/{n}.png') else f'{RAW}/{n}.png').convert('RGBA'); bb = a.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); a = a.crop(bb); a.save(f'{OUT}/{n}.webp', quality=92, method=3); meta[n] = a.size
for n in ['press_a', 'press_b', 'press_c', 'house', 'stoa']: trim(n)
for n in ['day', 'winter', 'gold', 'night']:
    b = Image.open(f'{RAW}/backdrop_{n}.png').convert('RGB'); b = b.crop((14, 14, b.width - 14, b.height - 14)); b.save(f'{OUT}/backdrop_{n}.jpg', quality=93); meta['backdrop_' + n] = b.size
    meta[f'top_{n}'] = '#%02x%02x%02x' % tuple(int(v) for v in np.asarray(b)[:30].reshape(-1, 3).mean(0))
def ground(n, sat=1.0, val=1.0, size=1024):
    g = Image.open(f'{RAW}/ground_{n}.png').convert('RGB').resize((size, size), Image.LANCZOS); h = np.asarray(g.convert('HSV')).astype(float); h[..., 1] *= sat; h[..., 2] = np.clip(h[..., 2] * val, 0, 255)
    Image.fromarray(h.astype('uint8'), 'HSV').convert('RGB').save(f'{OUT}/ground_{n}.jpg', quality=92)
ground('cobble', 0.5, 0.98); ground('earth', 0.85, 0.92); ground('grass', 0.78, 0.82); ground('roof', 0.8)
def sheet(f, names, per_row_split=0.45):
    p = Image.open(f'{RAW}/{f}.png').convert('RGBA'); A = np.asarray(p.getchannel('A')) > 40
    lab, _ = ndi.label(ndi.binary_dilation(A, iterations=5)); sls = ndi.find_objects(lab)
    boxes = [(i + 1, sl) for i, sl in enumerate(sls) if (sl[0].stop - sl[0].start) > 110 and (sl[1].stop - sl[1].start) > 90]
    boxes.sort(key=lambda b: (0 if b[1][0].start < p.height * per_row_split else 1, b[1][1].start)); print(f, len(boxes), 'cut-outs')
    for k, (li, sl) in enumerate(boxes):
        y0, y1, x0, x1 = max(0, sl[0].start - 2), min(p.height, sl[0].stop + 2), max(0, sl[1].start - 2), min(p.width, sl[1].stop + 2)
        arr = np.asarray(p.crop((x0, y0, x1, y1))).copy(); arr[..., 3] = np.where(lab[y0:y1, x0:x1] == li, arr[..., 3], 0)
        nm = names[k] if k < len(names) else f'{f}_{k}'; Image.fromarray(arr).save(f'{OUT}/props/{nm}.webp', quality=92, method=3); meta[nm] = [x1 - x0, y1 - y0]
sheet('props1', ['barrel', 'amphora_blue', 'basket_olives', 'basket_empty', 'stall_blue', 'pots', 'cart', 'olive_pot', 'bench', 'lamp'])
sheet('props2', ['stall_red', 'stall_green', 'chest_open', 'chest_closed', 'sacks', 'crates', 'well', 'oleander', 'laurel', 'stool', 'table'])
sheet('trees', ['tree_bare', 'tree_leaf', 'tree_olive', 'cypress'], per_row_split=2)
json.dump(meta, open(f'{OUT}/meta.json', 'w'), indent=1); print(meta)
