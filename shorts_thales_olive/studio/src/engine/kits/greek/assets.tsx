// ENGINE kit greek: real assets (Poly Haven, CC0) - scanned props as glTF, PBR texture sets for the world, sky HDRIs for image-based light.
// Files live in public/assets/ph (models/<name>/<name>.gltf, tex/<name>/{diff,nor,arm}.jpg, hdri/<name>.hdr).
// The library loads once per browser tab; the frame is held (delayRender) until every file is in.
import React, {useEffect, useMemo, useState} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {staticFile, delayRender, continueRender} from 'remotion';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import type {V3} from '../../core/clock';

const ROOT = 'assets/ph';
export const MODELS = ['antique_ceramic_vase_01', 'ceramic_vase_01', 'ceramic_vase_02', 'ceramic_vase_03', 'ceramic_pot', 'planter_pot_clay', 'jug_01',
  'wine_barrel_01', 'wooden_barrels_01', 'wicker_basket_01', 'wicker_basket_02', 'wooden_crate_01', 'wooden_crate_02', 'wooden_bucket_01', 'wooden_stool_01',
  'wooden_table_02', 'wooden_lantern_01', 'treasure_chest', 'rock_07', 'rock_09', 'stone_01', 'wooden_bowl_01', 'tree_stump_01', 'potted_plant_02',
  'brass_pot_01', 'wooden_ladder', 'wooden_broom', 'vintage_oil_lamp', 'marble_bust_01', 'brass_diya_lantern', 'brass_vase_01', 'wooden_bowl_02', 'metal_jug',
  'shrub_01', 'shrub_02', 'shrub_03', 'shrub_04', 'grass_medium_01', 'boulder_01', 'namaqualand_boulder_02', 'wooden_stool_02', 'wooden_bucket_02', 'round_wooden_table_01',
  'stone_fire_pit', 'spinning_wheel_01', 'dry_branches_medium_01', 'painted_wooden_bench', 'dead_tree_trunk_02'] as const;
export type ModelName = typeof MODELS[number];
export const TEXTURES = ['white_stucco', 'clay_plaster', 'plaster_stone_wall_01', 'cobblestone_floor_01', 'clay_roof_tiles', 'brown_planks_04', 'old_wood_floor',
  'stony_dirt_path', 'rustic_stone_wall', 'rough_wood', 'wood_shutter', 'weathered_peeling_timber', 'bark_brown_02'] as const;
export type TexName = typeof TEXTURES[number];
export const HDRIS = ['kloofendal_43d_clear_puresky', 'belfast_sunset_puresky'] as const;

/** illustrated plates (public/art): flat ink-and-paint art that dresses the 3D set - facades, cut-out props, the backdrop, the ground */
export const ART = {press_a: 'press_a.webp', press_b: 'press_b.webp', press_c: 'press_c.webp', house: 'house.webp', stoa: 'stoa.webp',
  backdrop_day: 'backdrop_day.jpg', backdrop_winter: 'backdrop_winter.jpg', backdrop_gold: 'backdrop_gold.jpg', backdrop_night: 'backdrop_night.jpg', cobble: 'ground_cobble.jpg', earth: 'ground_earth.jpg', grass: 'ground_grass.jpg', rooftile: 'ground_roof.jpg',
  barrel: 'props/barrel.webp', amphora_blue: 'props/amphora_blue.webp', basket_olives: 'props/basket_olives.webp', basket_empty: 'props/basket_empty.webp', stall_blue: 'props/stall_blue.webp', pots: 'props/pots.webp', cart: 'props/cart.webp', olive_pot: 'props/olive_pot.webp', bench: 'props/bench.webp', lamp: 'props/lamp.webp', stall_red: 'props/stall_red.webp', stall_green: 'props/stall_green.webp', chest_open: 'props/chest_open.webp', chest_closed: 'props/chest_closed.webp', sacks: 'props/sacks.webp', crates: 'props/crates.webp', well: 'props/well.webp', oleander: 'props/oleander.webp', laurel: 'props/laurel.webp', stool: 'props/stool.webp', table: 'props/table.webp', tree_bare: 'props/tree_bare.webp', tree_leaf: 'props/tree_leaf.webp', tree_olive: 'props/tree_olive.webp', cypress: 'props/cypress.webp'} as const;
export type ArtName = keyof typeof ART;
/** generated 3D models of the illustrated plates (art/models.py -> public/art/models): name -> yaw in degrees that turns the model's front to +z.
 *  A name whose file is missing simply falls back to its flat cut-out. */
export const ART3D: Record<string, number> = {press_a: -90, press_b: -90, press_c: -90, house: -90, stoa: -90, cart: -90, barrel: -90, amphora_blue: -90, basket_olives: -90, basket_empty: -90, stall_blue: -90, stall_red: -90, stall_green: -90,
  pots: -90, bench: -90, lamp: -90, chest_open: -90, chest_closed: -90, sacks: -90, crates: -90, well: -90, table: -90, tree_bare: -90, tree_leaf: -90, tree_olive: -90, cypress: -90, olive_pot: -90, laurel: -90, oleander: -90};
/** a model normalised to height 1, base on y = 0, centred in x / z, front toward +z (w, d = width and depth at that height) */
export type Model3D = {geo: THREE.BufferGeometry; map: THREE.Texture; w: number; d: number};

type Part = {geo: THREE.BufferGeometry; mat: THREE.Material; mtx: THREE.Matrix4};
export type Lib = {models: Record<ModelName, {parts: Part[]; size: THREE.Vector3}>; tex: Record<TexName, {diff: THREE.Texture; nor: THREE.Texture; arm: THREE.Texture}>; hdr: Record<string, THREE.DataTexture>; art: Record<ArtName, THREE.Texture>; art3d: Record<string, Model3D | null>};

let lib: Lib | null = null, loading: Promise<Lib> | null = null;
function load(): Promise<Lib> {
  if (loading) return loading;
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), hl = new HDRLoader();
  const model = (n: string) => gl.loadAsync(staticFile(`${ROOT}/models/${n}/${n}.gltf`)).then((g) => {
    // flatten the model into parts (geometry + material + transform), base on y = 0, centred in x / z
    g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene), c = box.getCenter(new THREE.Vector3());
    const shift = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z), parts: Part[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial; if (mat.map) mat.map.anisotropy = 8; if (mat.map && /crate/.test(n)) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color("#ffffff"); mat.emissiveIntensity = 0.55; }
      parts.push({geo: m.geometry, mat, mtx: shift.clone().multiply(m.matrixWorld)}); });
    return [n, {parts, size: box.getSize(new THREE.Vector3())}] as const; });
  const texSet = (n: string) => Promise.all(['diff', 'nor', 'arm'].map((k) => tl.loadAsync(staticFile(`${ROOT}/tex/${n}/${k}.jpg`)))).then(([diff, nor, arm]) => {
    for (const t of [diff, nor, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } diff.colorSpace = THREE.SRGBColorSpace;
    return [n, {diff, nor, arm}] as const; });
  const hdr = (n: string) => hl.loadAsync(staticFile(`${ROOT}/hdri/${n}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return [n, t] as const; });
  const art = ([k, f]: [string, string]) => tl.loadAsync(staticFile(`art/${f}`)).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return [k, t] as const; });
  const art3d = ([n, yaw]: [string, number]) => gl.loadAsync(staticFile(`art/models/${n}.glb`)).then((g) => { let mesh: THREE.Mesh | null = null; g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; }); if (!mesh) return [n, null] as const; const me = mesh as THREE.Mesh;
    const geo = me.geometry.clone(); geo.applyMatrix4(me.matrixWorld); geo.rotateY(yaw * Math.PI / 180); geo.computeBoundingBox(); const b = geo.boundingBox!, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    geo.translate(-c.x, -b.min.y, -c.z); geo.scale(1 / s.y, 1 / s.y, 1 / s.y); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const map = (me.material as THREE.MeshStandardMaterial).map!; map.anisotropy = 16; map.colorSpace = THREE.SRGBColorSpace;
    return [n, {geo, map, w: s.x / s.y, d: s.z / s.y} as Model3D] as const; }, () => [n, null] as const);
  loading = Promise.all([Promise.all(MODELS.map(model)), Promise.all(TEXTURES.map(texSet)), Promise.all(HDRIS.map(hdr)), Promise.all(Object.entries(ART).map(art)), Promise.all(Object.entries(ART3D).map(art3d))]).then(([m, t, h, a, a3]) => {
    lib = {models: Object.fromEntries(m) as any, tex: Object.fromEntries(t) as any, hdr: Object.fromEntries(h) as any, art: Object.fromEntries(a) as any, art3d: Object.fromEntries(a3) as any}; return lib; });
  return loading;
}

/** the first render is held from module load until every file is in, so the scene mounts with the library already loaded */
if (typeof window !== 'undefined') { const h = delayRender('greek assets', {timeoutInMilliseconds: 300000});
  load().then(() => continueRender(h), (e) => { console.error('greek assets failed', e); continueRender(h); }); }

/** the asset library (null only if loading failed) */
export function useLib(): Lib | null {
  const [l, setL] = useState<Lib | null>(lib);
  // hold the frame until THIS component has committed a render with the library (the global hold above can release one tick too early -> blank frame)
  const [h] = useState(() => (lib ? null : delayRender('greek lib commit', {timeoutInMilliseconds: 300000})));
  useEffect(() => { if (!l) load().then(setL); }, [l]);
  useEffect(() => { if (l && h !== null) { const t = setTimeout(() => continueRender(h), 120); return () => clearTimeout(t); } }, [l, h]);
  return l;
}

/** PBR world material from a texture set. Tint = the authored vertex colour. rough = roughness multiplier. */
export function pbr(L: Lib, t: TexName, o: THREE.MeshStandardMaterialParameters = {}) {
  const T = L.tex[t];
  return new THREE.MeshStandardMaterial({vertexColors: true, map: T.diff, normalMap: T.nor, normalScale: new THREE.Vector2(1.2, 1.2), roughnessMap: T.arm, aoMap: T.arm, aoMapIntensity: 1, roughness: 1, metalness: 0, ...o});
}

/** image-based light: the sky HDRI (day / sunset) lights every PBR surface; intensity drops toward night */
export const SkyLight: React.FC<{L: Lib; sunset: boolean; k: number}> = ({L, sunset, k}) => {
  const {gl, scene} = useThree();
  const env = useMemo(() => { const p = new THREE.PMREMGenerator(gl);
    const o = {day: p.fromEquirectangular(L.hdr.kloofendal_43d_clear_puresky).texture, sunset: p.fromEquirectangular(L.hdr.belfast_sunset_puresky).texture}; p.dispose(); return o; }, [gl, L]);
  scene.environment = sunset ? env.sunset : env.day;
  scene.environmentIntensity = (sunset ? 0.75 : 0.9) * (1 - k) + 0.15 * k;
  scene.environmentRotation.set(0, sunset ? 2.2 : 0.6, 0);
  return null;
};

/** one placed prop: model, position (base on the ground / surface), uniform scale, yaw */
export type Placed = {m: ModelName; p: V3; s?: number; ry?: number; rx?: number; rz?: number};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
/** every placed prop as one InstancedMesh per model part (shadows on) */
export const PropLayer: React.FC<{L: Lib; list: Placed[]}> = ({L, list}) => {
  const meshes = useMemo(() => {
    const by: Record<string, Placed[]> = {}; for (const q of list) (by[q.m] ??= []).push(q);
    const out: THREE.InstancedMesh[] = [];
    for (const [name, qs] of Object.entries(by)) for (const part of L.models[name as ModelName].parts) {
      const im = new THREE.InstancedMesh(part.geo, part.mat, qs.length);
      qs.forEach((q, i) => { const s = q.s ?? 1; _m.compose(new THREE.Vector3(...q.p), _q.setFromEuler(_e.set(q.rx ?? 0, q.ry ?? 0, q.rz ?? 0)), new THREE.Vector3(s, s, s)); im.setMatrixAt(i, _m.clone().multiply(part.mtx)); });
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; out.push(im); }
    return out;
  }, [L, list]);
  // soft contact shadow under every prop (grounds it; the sun shadow alone leaves things floating)
  const blobs = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); const mat = new THREE.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false, opacity: 0.6, color: '#1a0f0a', polygonOffset: true, polygonOffsetFactor: -2});
    const fp: Record<string, number> = {};
    for (const n of Object.keys(L.models)) { const b = new THREE.Box3(); for (const part of L.models[n as ModelName].parts) { part.geo.computeBoundingBox(); b.union(part.geo.boundingBox!.clone().applyMatrix4(part.mtx)); }
      fp[n] = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((q, i) => { const r = (fp[q.m] ?? 0.3) * (q.s ?? 1) * 1.35, tipped = Math.abs(q.rx ?? 0) > 0.5 || Math.abs(q.rz ?? 0) > 0.5;
      _m.compose(new THREE.Vector3(q.p[0], q.p[1] + 0.012, q.p[2]), _q.identity(), new THREE.Vector3(r * 2 * (tipped ? 1.3 : 1), 1, r * 2 * (tipped ? 1.3 : 1))); im.setMatrixAt(i, _m); });
    im.frustumCulled = false; im.renderOrder = 1; return im;
  }, [L, list]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}<primitive object={blobs} /></>;
};
