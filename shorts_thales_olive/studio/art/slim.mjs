// Slims a generated GLB (one mesh, one primitive, one base-colour image) for the studio: simplifies the geometry with meshoptimizer,
// drops unused vertices and (optionally) swaps the embedded texture for a resized copy.
//   node art/slim.mjs in.glb out.glb <targetTriangles> [image.jpg]      (python art/models.py drives it)
import fs from 'node:fs';
import {MeshoptSimplifier} from 'meshoptimizer';

const [, , src, dst, targetS, imgPath] = process.argv, target = +targetS;
const b = fs.readFileSync(src), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString('utf8')), bin = b.subarray(20 + jl + 8, 20 + jl + 8 + b.readUInt32LE(20 + jl));
const prim = j.meshes[0].primitives[0], acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return {a, off: (v.byteOffset ?? 0) + (a.byteOffset ?? 0)}; };
const f32 = (i, n) => { const {a, off} = acc(i); return new Float32Array(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * n * 4)); };
const P = f32(prim.attributes.POSITION, 3), N = f32(prim.attributes.NORMAL, 3), U = f32(prim.attributes.TEXCOORD_0, 2);
const ia = acc(prim.indices); let I;
if (ia.a.componentType === 5125) I = new Uint32Array(bin.buffer.slice(bin.byteOffset + ia.off, bin.byteOffset + ia.off + ia.a.count * 4));
else I = Uint32Array.from(new Uint16Array(bin.buffer.slice(bin.byteOffset + ia.off, bin.byteOffset + ia.off + ia.a.count * 2)));

await MeshoptSimplifier.ready;
let out = I, err = 0;
if (I.length / 3 > target) {
  // positions + uv as attributes, so the simplifier respects the painted texture's seams and keeps the drawing in place
  const attr = new Float32Array(P.length / 3 * 5); for (let v = 0; v < P.length / 3; v++) { attr.set([N[v * 3], N[v * 3 + 1], N[v * 3 + 2], U[v * 2], U[v * 2 + 1]], v * 5); }
  [out, err] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, attr, 5, [0.5, 0.5, 0.5, 1.5, 1.5], null, target * 3, 0.02, []);
}
// compact the vertex buffers to the vertices still in use
const map = new Int32Array(P.length / 3).fill(-1); let n = 0; for (const i of out) if (map[i] < 0) map[i] = n++;
const p2 = new Float32Array(n * 3), n2 = new Float32Array(n * 3), u2 = new Float32Array(n * 2), i2 = new Uint32Array(out.length), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
for (let v = 0; v < map.length; v++) { const k = map[v]; if (k < 0) continue;
  for (let c = 0; c < 3; c++) { const x = P[v * 3 + c]; p2[k * 3 + c] = x; n2[k * 3 + c] = N[v * 3 + c]; if (x < mn[c]) mn[c] = x; if (x > mx[c]) mx[c] = x; }
  u2[k * 2] = U[v * 2]; u2[k * 2 + 1] = U[v * 2 + 1]; }
for (let k = 0; k < out.length; k++) i2[k] = map[out[k]];

const im = j.images[0], iv = j.bufferViews[im.bufferView], img = imgPath ? fs.readFileSync(imgPath) : Buffer.from(bin.subarray(iv.byteOffset ?? 0, (iv.byteOffset ?? 0) + iv.byteLength));
const parts = [Buffer.from(i2.buffer), Buffer.from(p2.buffer), Buffer.from(n2.buffer), Buffer.from(u2.buffer), img], views = []; let off = 0; const pads = [];
for (const p of parts) { views.push({buffer: 0, byteOffset: off, byteLength: p.length}); off += p.length; const pad = (4 - off % 4) % 4; pads.push(pad); off += pad; }
views[0].target = 34963; views[1].target = views[2].target = views[3].target = 34962;
const g = {asset: {version: '2.0', generator: 'slim.mjs'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0}],
  meshes: [{primitives: [{attributes: {POSITION: 1, NORMAL: 2, TEXCOORD_0: 3}, indices: 0, material: 0}]}],
  materials: [{pbrMetallicRoughness: {baseColorTexture: {index: 0}, metallicFactor: 0, roughnessFactor: 1}, doubleSided: true}],
  textures: [{source: 0, sampler: 0}], samplers: [{magFilter: 9729, minFilter: 9987}], images: [{bufferView: 4, mimeType: imgPath ? 'image/jpeg' : im.mimeType}],
  accessors: [{bufferView: 0, componentType: 5125, count: i2.length, type: 'SCALAR'}, {bufferView: 1, componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx},
    {bufferView: 2, componentType: 5126, count: n, type: 'VEC3'}, {bufferView: 3, componentType: 5126, count: n, type: 'VEC2'}],
  bufferViews: views, buffers: [{byteLength: off}]};
let js = Buffer.from(JSON.stringify(g), 'utf8'); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
const body = Buffer.concat(parts.flatMap((p, k) => [p, Buffer.alloc(pads[k])])), head = Buffer.alloc(12), jh = Buffer.alloc(8), bh = Buffer.alloc(8);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + body.length, 8);
jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(dst, Buffer.concat([head, jh, js, bh, body]));
console.log(`${src}: ${I.length / 3} -> ${i2.length / 3} tris, ${n} verts, err ${err.toFixed(4)}, size [${mn.map((v, c) => (mx[c] - v).toFixed(2))}], ${(fs.statSync(dst).size / 1e6).toFixed(1)} MB`);
