# Slims the generated models in art/glb_raw into public/art/models: fewer triangles (art/slim.mjs) and a resized texture.
#   python art/models.py [name ...]        default: every .glb in art/glb_raw that has no slim copy yet
import io, json, os, struct, subprocess, sys
from PIL import Image
RAW, OUT, TMP = 'art/glb_raw', 'public/art/models', 'art/glb_raw/_tex.jpg'
BIG = {'press_a', 'press_b', 'press_c', 'house', 'stoa', 'press'}          # hero pieces keep a 4K texture and more triangles
os.makedirs(OUT, exist_ok=True)
names = sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(RAW)) if f.endswith('.glb') and not os.path.exists(f'{OUT}/{f}')]
for n in names:
    b = open(f'{RAW}/{n}.glb', 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + jl]); bin0 = 20 + jl + 8
    v = j['bufferViews'][j['images'][0]['bufferView']]; im = Image.open(io.BytesIO(b[bin0 + v.get('byteOffset', 0): bin0 + v.get('byteOffset', 0) + v['byteLength']])).convert('RGB')
    size = 4096 if n in BIG else 2048
    if max(im.size) > size: im = im.resize((size, size), Image.LANCZOS)
    im.save(TMP, quality=90)
    r = subprocess.run(['node', 'art/slim.mjs', f'{RAW}/{n}.glb', f'{OUT}/{n}.glb', str(160000 if n in BIG else 60000), TMP], capture_output=True, text=True)
    print(r.stdout.strip() or r.stderr[-400:])
if os.path.exists(TMP): os.remove(TMP)
