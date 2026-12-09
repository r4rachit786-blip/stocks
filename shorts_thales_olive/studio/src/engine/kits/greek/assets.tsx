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
  'brass_pot_01', 'wooden_ladder', 'wooden_broom'] as const;
export type ModelName = typeof MODELS[number];
export const TEXTURES = ['white_stucco', 'clay_plaster', 'plaster_stone_wall_01', 'cobblestone_floor_01', 'clay_roof_tiles', 'brown_planks_04', 'old_wood_floor',
  'stony_dirt_path', 'rustic_stone_wall', 'rough_wood', 'wood_shutter', 'weathered_peeling_timber', 'bark_brown_02'] as const;
export type TexName = typeof TEXTURES[number];
export const HDRIS = ['kloofendal_43d_clear_puresky', 'belfast_sunset_puresky'] as const;

type Part = {geo: THREE.BufferGeometry; mat: THREE.Material; mtx: THREE.Matrix4};
export type Lib = {models: Record<ModelName, {parts: Part[]; size: THREE.Vector3}>; tex: Record<TexName, {diff: THREE.Texture; nor: THREE.Texture; arm: THREE.Texture}>; hdr: Record<string, THREE.DataTexture>};

let lib: Lib | null = null, loading: Promise<Lib> | null = null;
function load(): Promise<Lib> {
  if (loading) return loading;
  const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), hl = new HDRLoader();
  const model = (n: string) => gl.loadAsync(staticFile(`${ROOT}/models/${n}/${n}.gltf`)).then((g) => {
    // flatten the model into parts (geometry + material + transform), base on y = 0, centred in x / z
    g.scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g.scene), c = box.getCenter(new THREE.Vector3());
    const shift = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z), parts: Part[] = [];
    g.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial; if (mat.map) mat.map.anisotropy = 8;
      parts.push({geo: m.geometry, mat, mtx: shift.clone().multiply(m.matrixWorld)}); });
    return [n, {parts, size: box.getSize(new THREE.Vector3())}] as const; });
  const texSet = (n: string) => Promise.all(['diff', 'nor', 'arm'].map((k) => tl.loadAsync(staticFile(`${ROOT}/tex/${n}/${k}.jpg`)))).then(([diff, nor, arm]) => {
    for (const t of [diff, nor, arm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; } diff.colorSpace = THREE.SRGBColorSpace;
    return [n, {diff, nor, arm}] as const; });
  const hdr = (n: string) => hl.loadAsync(staticFile(`${ROOT}/hdri/${n}.hdr`)).then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; return [n, t] as const; });
  loading = Promise.all([Promise.all(MODELS.map(model)), Promise.all(TEXTURES.map(texSet)), Promise.all(HDRIS.map(hdr))]).then(([m, t, h]) => {
    lib = {models: Object.fromEntries(m) as any, tex: Object.fromEntries(t) as any, hdr: Object.fromEntries(h) as any}; return lib; });
  return loading;
}

/** the first render is held from module load until every file is in, so the scene mounts with the library already loaded */
if (typeof window !== 'undefined') { const h = delayRender('greek assets', {timeoutInMilliseconds: 300000});
  load().then(() => continueRender(h), (e) => { console.error('greek assets failed', e); continueRender(h); }); }

/** the asset library (null only if loading failed) */
export function useLib(): Lib | null {
  const [l, setL] = useState<Lib | null>(lib);
  useEffect(() => { if (!l) load().then(setL); }, [l]);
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
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};
