// ENGINE kit greek, illustrated layer: the set is dressed with flat ink-and-paint plates standing at different depths in the 3D world
// (painted facades on the house boxes, cut-out props and trees on the ground, a painted panorama far behind), so the camera gets
// real parallax between drawn layers. Plates are unlit (they carry their own drawn light) and take one tint per time of day.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../look/look';
import {pop, cl, type V3} from '../../core/clock';
import type {Lib, ArtName, Model3D} from './assets';
import type {GreekThings} from './town';
import {PRESS_X, PRESS_Z, HOUSE, ROOF_Y, ROOF_SPOT, STALLS, FOUNTAIN, STOA_Z, TREES, FAC_W, FAC_H} from './greekData';

const PLANE = new THREE.PlaneGeometry(1, 1);
const EMIT = 0.4, LIT = 0.7;   // models: self-lit share of the painted colour, and the albedo the sun / sky light works on
const TOP = {day: '#2991f8', winter: '#aabcd5', gold: '#663898', night: '#0b277d'};
const CAP_H = 170, BACK_R = 170, BACK_H = (BACK_R * Math.PI / 2) * (1620 / 3812), BACK_Y0 = -14;
const _t = new THREE.Color(), _a = new THREE.Color(), GOLD = new THREE.Color(1.0, 0.8, 0.62), NIGHT = new THREE.Color(0.26, 0.34, 0.72);
/** one light tint for every painted plate: neutral by day, warm at sundown, moonlit blue at night */
export const artTint = (tod: Tod, mood: number) => _t.setRGB(1, 1, 1).lerp(GOLD, tod === 'golden' ? 1 : 0).lerp(NIGHT, mood);
/** the sky dome above the painted panorama continues the panorama's top colour */
export const artSky = (tod: Tod, mood: number, winter = 0) => _a.set(tod === 'golden' ? TOP.gold : TOP.day).lerp(new THREE.Color(TOP.winter), tod === 'golden' ? 0 : winter).lerp(new THREE.Color(TOP.night), mood);

/** cut-outs standing in the set: [art, x, z, height m, flip, base y]. All face +z. */
type Cut = [ArtName, number, number, number, boolean?, number?];
const RX = ROOF_SPOT[0], RZ = ROOF_SPOT[2], HF = HOUSE.z + HOUSE.d / 2;
const lane = (i: number, items: [ArtName, number, number, number, boolean?][]): Cut[] => items.map(([n, dx, z, h, f]) => [n, PRESS_X[i] + dx, z, h, f]);
export const CUTS: Cut[] = [
  // press lane: against the facades, clear of the doorways (people stand at z = -1.1 in front of the doors)
  ...lane(0, [['olive_pot', -2.25, -1.9, 1.6], ['crates', 2.2, -1.8, 1.05]]),
  ...lane(1, [['sacks', -2.15, -1.8, 0.95], ['lamp', 2.35, -1.9, 1.9, true]]),
  ...lane(2, [['laurel', -2.25, -1.9, 1.3], ['cart', 2.75, -1.55, 1.05]]),
  ...lane(3, [['barrel', -2.3, -1.9, 1.1], ['basket_olives', -1.75, -1.5, 0.6], ['oleander', 2.25, -1.9, 1.3]]),
  ...lane(4, [['amphora_blue', -2.3, -1.9, 1.2], ['pots', -1.75, -1.55, 0.75, true], ['bench', 2.2, -1.85, 0.6]]),
  ...lane(5, [['crates', -2.45, -1.85, 1.0, true], ['lamp', 2.35, -1.9, 1.9]]),
  ['stall_blue', 19.7, -1.7, 2.7], ['well', -19.8, -1.2, 2.0], ['sacks', 21.0, -0.9, 0.9, true],
  // cypresses behind the lane (their tips stand over the roofs) and a back street of houses
  ...[-18, -12, -6, 0, 6, 12, 18].map((x, k): Cut => ['cypress', x + (k % 2 ? 0.5 : -0.4), -9.6 - (k % 3) * 0.5, 8.2 + (k * 37 % 5) * 0.5, k % 2 === 1]),
  ...[-21, -8, 4, 16, 27].map((x, k): Cut => ['cypress', x, -24 - (k % 2) * 2, 10 + (k % 3), k % 2 === 0]),
  // Thales's house: a poor man's doorstep, the stargazer's corner on the roof
  ['oleander', HOUSE.x - 3.9, HF + 0.5, 1.4], ['olive_pot', HOUSE.x + 3.9, HF + 0.3, 1.7, true], ['bench', HOUSE.x - 2.6, HF + 1.0, 0.6],
  ['cypress', HOUSE.x - 4.6, HOUSE.z - 3.8, 9.2], ['cypress', HOUSE.x + 4.5, HOUSE.z - 4.2, 8.2, true],
  ['lamp', RX - 1.55, RZ - 0.4, 1.2, false, ROOF_Y], ['table', RX + 2.3, RZ - 0.5, 0.8, false, ROOF_Y], ['basket_empty', RX - 2.1, RZ + 0.9, 0.45, false, ROOF_Y], ['pots', RX + 2.7, RZ + 1.2, 0.6, true, ROOF_Y],
  // agora: the market (stalls at the back, the well in the middle, goods around the edges)
  ['stall_red', STALLS[0].p[0], STALLS[0].p[2], 2.8], ['stall_green', STALLS[1].p[0], STALLS[1].p[2], 2.8, true], ['well', FOUNTAIN[0], FOUNTAIN[2], 2.1],
  ['laurel', 23.6, STOA_Z + 1.2, 1.6], ['laurel', 46.4, STOA_Z + 1.2, 1.6, true], ['crates', 30.6, -5.2, 1.0], ['sacks', 39.4, -5.3, 0.95], ['barrel', 45.4, -4.1, 1.1], ['amphora_blue', 24.6, -3.9, 1.2],
  ['oleander', 46.6, 1.2, 1.35], ['pots', 24.2, 5.6, 0.8], ['barrel', 46.2, 5.2, 1.1, true], ['basket_olives', 45.4, 5.7, 0.6],
  ['cypress', 21.2, STOA_Z - 1.6, 9.5], ['cypress', 48.8, STOA_Z - 1.6, 9.0, true], ['cypress', 52, -4, 8.5],
  // grove: baskets waiting under the trees
  ['basket_empty', -44.9, 2.0, 0.5], ['basket_empty', -39.6, 1.6, 0.45, true], ['cart', -49.5, 5.4, 1.0, true],
];
/** back street behind the lane: more painted houses, seen over the roofs in high shots */
const BACK_ROW: [number, number, number][] = [-15, -8.6, -2.4, 4.2, 10.6, 17].map((x, k) => [x, -15.5 - (k % 2) * 1.2, k]);

/** where the painted moon / sun sit on the panorama (compass angle from +z toward +x, elevation, degrees): see the plate rotations in build() */
const MOON_AZ = 190, MOON_EL = 20.9, SUN_AZ = 208, SUN_EL = 14.5, SKY_R = BACK_R - 6;
const sky = (az: number, el: number): V3 => [Math.sin(az * Math.PI / 180) * SKY_R, Math.tan(el * Math.PI / 180) * SKY_R, Math.cos(az * Math.PI / 180) * SKY_R];
const FACS: ArtName[] = ['press_a', 'press_b', 'press_c'];
const mats = new WeakMap<Lib, ReturnType<typeof build>>();
function build(L: Lib) {
  const A = L.art, all: THREE.MeshBasicMaterial[] = [];
  const card = (t: THREE.Texture) => { const m = new THREE.MeshBasicMaterial({map: t, alphaTest: 0.5, side: THREE.DoubleSide}); all.push(m); return m; };
  // generated 3D models of the same plates: lit by the scene (real shading, real shadows) + part self-lit so the painted colours hold
  const A3: Record<string, Model3D | null> = L.art3d ?? {}, m3: Record<string, THREE.MeshStandardMaterial> = {};
  const mod = (n: string) => { const d = A3[n]; if (!d) return null; return (m3[n] ??= new THREE.MeshStandardMaterial({map: d.map, emissiveMap: d.map, emissive: new THREE.Color(0, 0, 0), roughness: 1, metalness: 0, envMapIntensity: 0.2, side: THREE.DoubleSide})); };
  const one: Partial<Record<ArtName, THREE.MeshBasicMaterial>> = {};
  const cut = (n: ArtName) => (one[n] ??= card(A[n]));
  // a painted panorama on a far cylinder (four mirrored 90-degree tiles) + a cap that carries its top row of pixels on up, so the sky never ends in a seam
  const back = (n: 'backdrop_day' | 'backdrop_winter' | 'backdrop_gold' | 'backdrop_night', r: number, rot: number, y0 = BACK_Y0) => { const t = A[n]; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.x = 4; t.needsUpdate = true;
    const solid = n === 'backdrop_day', im = t.image as HTMLImageElement, c = document.createElement('canvas'); c.width = 12; c.height = 2; c.getContext('2d')!.drawImage(im, 0, 3, im.width, 60, 0, 0, 12, 2);   // 12 broad columns: a star in the top rows must not become a streak
    const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; ct.wrapS = THREE.MirroredRepeatWrapping; ct.repeat.x = 4;
    const ms = [t, ct].map((map) => new THREE.MeshBasicMaterial({map, side: THREE.BackSide, fog: false, transparent: !solid, depthWrite: solid}));
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(r, r, BACK_H, 96, 1, true), ms[0]), cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r, CAP_H, 96, 1, true), ms[1]);
    plate.position.y = y0 + BACK_H / 2; cap.position.y = y0 + BACK_H + CAP_H / 2 - 0.3; const g = new THREE.Group(); g.add(plate, cap); g.rotation.y = rot;
    for (const m of [plate, cap]) { m.renderOrder = {backdrop_day: -8, backdrop_winter: -7.5, backdrop_gold: -7, backdrop_night: -6}[n]; m.frustumCulled = false; }
    return {g, set: (o: number) => { ms[0].opacity = ms[1].opacity = o; }}; };
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const g = sc.getContext('2d')!, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0.5, color: '#2a1408', polygonOffset: true, polygonOffsetFactor: -2});
  const hc = document.createElement('canvas'); hc.width = hc.height = 256; const hg = hc.getContext('2d')!, hr = hg.createRadialGradient(128, 128, 6, 128, 128, 126);
  hr.addColorStop(0, 'rgba(255,255,255,0.9)'); hr.addColorStop(0.25, 'rgba(255,255,255,0.42)'); hr.addColorStop(0.6, 'rgba(255,255,255,0.1)'); hr.addColorStop(1, 'rgba(255,255,255,0)'); hg.fillStyle = hr; hg.fillRect(0, 0, 256, 256);
  const halo = (c: THREE.Color) => new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(hc), color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const halos = {moon: halo(new THREE.Color(0.55, 0.7, 1.0)), sun: halo(new THREE.Color(1.0, 0.62, 0.25))};
  const far = new THREE.MeshBasicMaterial({map: A.press_b, alphaTest: 0.5}), far2 = new THREE.MeshBasicMaterial({map: A.press_c, alphaTest: 0.5}), far3 = new THREE.MeshBasicMaterial({map: A.press_a, alphaTest: 0.5});
  const glow = new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.7, 0.28), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const o = {A, A3, m3, mod, all, cut, shadow, glow, far: [far, far2, far3],
    fac: [cut('press_a'), cut('press_b'), cut('press_c')], house: cut('house'), stoa: cut('stoa'),
    // rotations: day / winter = the temple hill behind the lane; sundown = one sun low over the lane roofs (its mirror twin stays out of every sundown view);
    // night = the full moon just beside Thales and the constellation in the roof shots (the plate sits lower so the moon is inside those frames)
    day: back('backdrop_day', BACK_R, 0.55), winter: back('backdrop_winter', BACK_R - 0.3, 0.55), gold: back('backdrop_gold', BACK_R - 0.6, 2.232, -6), night: back('backdrop_night', BACK_R - 1.2, 0.991, -30),
    cuts: CUTS.map(([n]) => cut(n)), tree: [cut('tree_bare'), cut('tree_leaf'), cut('tree_olive')], halos};
  return o;
}
const useArt = (L: Lib) => useMemo(() => { let o = mats.get(L); if (!o) mats.set(L, o = build(L)); return o; }, [L]);
const size = (t: THREE.Texture, h: number): [number, number, number] => { const im = t.image as {width: number; height: number}; return [h * im.width / im.height, h, 1]; };

/** a standing cut-out with a soft contact shadow */
const Card: React.FC<{mat: THREE.Material; sh: THREE.Material; t: THREE.Texture; x: number; z: number; h: number; y?: number; k?: number; f?: boolean}> = ({mat, sh, t, x, z, h, y = 0, k = 1, f}) => { const s = size(t, h * k);
  return <><mesh geometry={PLANE} material={mat} position={[x, y + s[1] / 2, z]} scale={[f ? -s[0] : s[0], s[1], 1]} /><mesh geometry={PLANE} material={sh} position={[x, y + 0.014, z + 0.04]} rotation={[-Math.PI / 2, 0, 0]} scale={[s[0] * 1.2, Math.min(0.9, s[0] * 0.5), 1]} renderOrder={1} /></>; };

type Art = ReturnType<typeof build>;
/** one piece of set dressing: its 3D model when there is one, else the flat cut-out */
const Thing: React.FC<{o: Art; n: ArtName; x: number; z: number; h: number; y?: number; k?: number; f?: boolean; ry?: number}> = ({o, n, x, z, h, y = 0, k = 1, f, ry = 0}) => { const d = o.A3[n], m = d && o.mod(n);
  if (d && m) { const s = h * k, cross = /^tree_/.test(n);   // the generated olive trees are thin slabs: two of them crossed make a full crown from every side
    return <><mesh geometry={d.geo} material={m} position={[x, y, z]} rotation={[0, ry, 0]} scale={[f ? -s : s, s, s]} castShadow receiveShadow />
      {cross && <mesh geometry={d.geo} material={m} position={[x, y, z]} rotation={[0, ry + Math.PI / 2, 0]} scale={[-s * 0.94, s * 0.97, s]} castShadow receiveShadow />}</>; }
  return <Card mat={o.cut(n)} sh={o.shadow} t={o.A[n]} x={x} z={z} h={h} y={y} k={k} f={f} />; };
/** how far a building model's front (awning, goods at the base) stands out from its wall plane, in metres at set scale */
const FRONT = {press: 0.7, house: 0.45, stoa: 0.5};
export const HOUSE_CARD_W = 6.9, STOA_W = 13;
/** the static illustrated set + the seasonal trees and ground */
export const ArtLayer: React.FC<{L: Lib; tod: Tod; mood: number; th: GreekThings}> = ({L, tod, mood, th}) => {
  const o = useArt(L), A = o.A;
  const t = artTint(tod, mood); for (const m of o.all) m.color.copy(t);
  for (const m of Object.values(o.m3)) { m.emissive.copy(t).multiplyScalar(EMIT); m.color.setScalar(LIT); }
  const farT = _a.copy(t).multiplyScalar(0.94); for (const m of o.far) m.color.copy(farT).lerp(new THREE.Color(tod === 'golden' ? '#f0a070' : '#bcd4f0').multiply(t), 0.16);
  o.gold.set(tod === 'golden' ? 1 : 0); o.winter.set(th.winter ?? 0); o.night.set(cl(mood * 1.15));
  const bloom = th.bloom ?? 0, ol = th.olives ?? 0;
  o.glow.opacity = Math.max(mood * 0.85, tod === 'golden' ? 0.22 : 0);
  o.halos.moon.opacity = cl(mood * 1.1) * 0.75; o.halos.sun.opacity = tod === 'golden' ? 0.8 * (1 - mood) : 0;
  const hs = size(A.house, 1), hH = HOUSE_CARD_W / hs[0], sH = STOA_W / size(A.stoa, 1)[0];
  return <group>
    <primitive object={o.day.g} />{(th.winter ?? 0) > 0.02 && tod !== 'golden' && mood < 0.9 && <primitive object={o.winter.g} />}{tod === 'golden' && mood < 0.9 && <primitive object={o.gold.g} />}{mood > 0.02 && <primitive object={o.night.g} />}
    {mood > 0.05 && <mesh geometry={PLANE} material={o.halos.moon} position={sky(MOON_AZ, MOON_EL)} rotation={[0, MOON_AZ * Math.PI / 180 + Math.PI, 0]} scale={[62, 62, 1]} renderOrder={-5} />}
    {tod === 'golden' && mood < 0.9 && <mesh geometry={PLANE} material={o.halos.sun} position={sky(SUN_AZ, SUN_EL)} rotation={[0, SUN_AZ * Math.PI / 180 + Math.PI, 0]} scale={[110, 110, 1]} renderOrder={-5} />}
    {PRESS_X.map((x, i) => { const n = FACS[i % 3], d = o.A3[n], m = d && o.mod(n);
      return d && m ? <mesh key={'f' + i} geometry={d.geo} material={m} position={[x, 0, PRESS_Z + FRONT.press - FAC_H * d.d / 2]} scale={[i < 3 ? FAC_H : -FAC_H, FAC_H, FAC_H]} castShadow receiveShadow />
        : <mesh key={'f' + i} geometry={PLANE} material={o.fac[i % 3]} position={[x, FAC_H / 2, PRESS_Z + 0.06]} scale={[i < 3 ? FAC_W : -FAC_W, FAC_H, 1]} />; })}
    {o.glow.opacity > 0.01 && !o.A3.press_a && PRESS_X.map((x, i) => <group key={'g' + i}>{[-1.73, 1.73].map((dx) => <mesh key={dx} geometry={PLANE} material={o.glow} position={[x + dx, 2.0, PRESS_Z + 0.09]} scale={[0.5, 0.66, 1]} />)}<mesh geometry={PLANE} material={o.glow} position={[x, 1.25, PRESS_Z + 0.09]} scale={[1.9, 2.3, 1]} /></group>)}
    {BACK_ROW.map(([x, z, k]) => { const n = FACS[k % 3], d = o.A3[n], m = d && o.mod(n), S = FAC_H * 1.1;
      return d && m ? <mesh key={'b' + k} geometry={d.geo} material={m} position={[x, 0, z - S * d.d / 2]} scale={[k % 2 ? -S : S, S, S]} castShadow receiveShadow />
        : <mesh key={'b' + k} geometry={PLANE} material={o.far[k % 3]} position={[x, FAC_H * 0.55, z]} scale={[FAC_W * 1.1, FAC_H * 1.1, 1]} />; })}
    {o.A3.house && o.mod('house') ? <mesh geometry={o.A3.house.geo} material={o.mod('house')!} position={[HOUSE.x, 0, HF + FRONT.house - hH * o.A3.house.d / 2]} scale={hH} castShadow receiveShadow />
      : <mesh geometry={PLANE} material={o.house} position={[HOUSE.x, hH / 2, HF + 0.06]} scale={[HOUSE_CARD_W, hH, 1]} />}
    {[0, 1].map((k) => o.A3.stoa && o.mod('stoa') ? <mesh key={'s' + k} geometry={o.A3.stoa.geo} material={o.mod('stoa')!} position={[35 + (k ? 1 : -1) * STOA_W / 2, 0, STOA_Z + FRONT.stoa - sH * o.A3.stoa.d / 2]} scale={[k ? -sH : sH, sH, sH]} castShadow receiveShadow />
      : <mesh key={'s' + k} geometry={PLANE} material={o.stoa} position={[35 + (k ? 1 : -1) * STOA_W / 2, sH / 2, STOA_Z + 0.1]} scale={[k ? -STOA_W : STOA_W, sH, 1]} />)}
    {CUTS.map(([n, x, z, h, f, y], i) => <Thing key={'c' + i} o={o} n={n} x={x} z={z + (o.A3[n] && z < -1.4 && z > -2.2 && Math.abs(x) < 19 ? 0.45 : 0)} h={h} y={y ?? 0} f={!!f} ry={o.A3[n] ? ((i * 37) % 7 - 3) * 0.12 : 0} />)}
    {TREES.map(([x, z, k0, seed], i) => { const f = seed % 2 === 1, h = k0 * 2.75, d = (x - TREES[0][0]) / -40 * 0.5 + ((seed * 7) % 25) / 100;
      const lk = pop(cl((bloom - d * 0.6) / 0.35)), okk = pop(cl((ol - d * 0.5) / 0.3)) * (bloom > 0.05 ? 1 : 0), M = o.tree;
      if (o.A3.tree_bare && o.A3.tree_leaf) { const st: ArtName = okk > 0.02 && o.A3.tree_olive ? 'tree_olive' : lk > 0.02 ? 'tree_leaf' : 'tree_bare', kk = st === 'tree_olive' ? 0.9 + 0.1 * okk : st === 'tree_leaf' ? 0.86 + 0.14 * lk : 1;
        return <Thing key={'t' + i} o={o} n={st} x={x} z={z} h={h * (st === 'tree_bare' ? 1 : 1.03)} k={kk} ry={seed * 1.3} />; }
      return <group key={'t' + i}>
        {okk < 0.98 && lk < 0.98 && <Card mat={M[0]} sh={o.shadow} t={A.tree_bare} x={x} z={z} h={h} f={f} />}
        {lk > 0.02 && okk < 0.98 && <Card mat={M[1]} sh={o.shadow} t={A.tree_leaf} x={x} z={z + 0.03} h={h * 1.02} k={0.5 + 0.5 * lk} f={f} />}
        {okk > 0.02 && <Card mat={M[2]} sh={o.shadow} t={A.tree_olive} x={x} z={z + 0.06} h={h * 1.03} k={0.6 + 0.4 * okk} f={f} />}
      </group>; })}
  </group>;
};

/** story props as cut-outs: the barrel under a coin stack, treasure chests, olive baskets */
export const ArtProps: React.FC<{L: Lib; th: GreekThings; tod?: Tod; mood: number}> = ({L, th}) => {
  const o = useArt(L), A = o.A;
  return <>
    {(th.coins ?? []).filter((c) => c.p[1] > 0.5).map((c, i) => o.A3.barrel ? <Thing key={'st' + i} o={o} n="barrel" x={c.p[0]} z={c.p[2]} h={c.p[1] - 0.005} />
      : <Card key={'st' + i} mat={o.cut('barrel')} sh={o.shadow} t={A.barrel} x={c.p[0]} z={c.p[2] - 0.2} h={(c.p[1] - 0.01) / 0.93} />)}
    {(th.chests ?? []).map((c, i) => { const op = (c.open ?? 0) > 0.5, s = c.s ?? 1, n = op ? 'chest_open' : 'chest_closed', k = op ? pop(cl(((c.open ?? 0) - 0.5) / 0.5)) : 1;
      return <Thing key={'ch' + i} o={o} n={n} x={c.p[0]} z={c.p[2]} y={c.p[1]} h={(op ? 0.95 : 0.74) * s} k={0.8 + 0.2 * k} ry={o.A3[n] ? (c.ry ?? 0) : 0} />; })}
    {(th.piles ?? []).map((p, i) => <Thing key={'pl' + i} o={o} n="basket_olives" x={p.p[0]} z={p.p[2]} y={p.p[1]} h={0.6 * p.s} />)}
  </>;
};
