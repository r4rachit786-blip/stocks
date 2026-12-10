// ENGINE kit greek: set dressing (Ricks Clips rule: "dress every corner with props; scatter ~2,000 small clumps of dry grass or
// small stones"). Lathe amphorae, olive baskets, sacks, crates, firewood, rugs, lanterns, pergola, laundry, a hillside town whose
// windows light up at night, and instanced grass / stone scatter that avoids the paths. Everything is generated from code.
import * as THREE from 'three';
import type {V3} from '../../core/clock';
import type {Placed} from './assets';
import {PRESS_X, PRESS_Z, PRESS_W, DOOR_W, DOOR_H, NEAR_Z, HOUSE, ROOF_SPOT, STALLS, STOA_Z, FOUNTAIN, TREES} from './greekData';

const R = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
type Add = (k: string, g: THREE.BufferGeometry, col: string, p: V3, s: V3, r?: V3, uvs?: number) => void;
type Box = (k: string, col: string, p: V3, s: V3, r?: V3, uvs?: number) => void;

// ---- lathe / shaped geometry ----
const lathe = (pts: [number, number][], seg = 18) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const AMPHORA = lathe([[0.0, 0], [0.07, 0.0], [0.1, 0.06], [0.2, 0.25], [0.24, 0.45], [0.22, 0.6], [0.12, 0.74], [0.07, 0.8], [0.065, 0.92], [0.09, 0.95], [0.0, 0.96]]);
export const PITHOS = lathe([[0, 0], [0.18, 0], [0.32, 0.2], [0.4, 0.5], [0.36, 0.85], [0.24, 1.0], [0.26, 1.06], [0, 1.06]]);   // big storage jar
export const POT = lathe([[0, 0], [0.12, 0], [0.18, 0.1], [0.2, 0.26], [0.17, 0.36], [0.2, 0.4], [0, 0.4]]);
export const BOWL = lathe([[0, 0], [0.1, 0], [0.2, 0.06], [0.25, 0.14], [0.24, 0.15], [0, 0.04]]);
export const BASKET = lathe([[0, 0], [0.2, 0], [0.26, 0.08], [0.3, 0.3], [0.31, 0.32], [0.0, 0.3]], 16);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12), SPH = new THREE.SphereGeometry(1, 12, 8), BOXG = new THREE.BoxGeometry(1, 1, 1);
const PRISM = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0, 1); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; })();
const BLOB = new THREE.IcosahedronGeometry(1, 1), ROCK = new THREE.IcosahedronGeometry(1, 0);
/** grass clump: 7 thin blades fanned out, base at y = 0, height 1 */
export const CLUMP = (() => { const parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 7; i++) { const g = new THREE.ConeGeometry(0.05, 1, 3, 1, true); g.translate(0, 0.5, 0);
  const a = (i / 7) * Math.PI * 2, t = 0.25 + (i % 3) * 0.12; g.rotateZ(Math.cos(a) * t); g.rotateX(Math.sin(a) * t); g.scale(1, 0.7 + (i % 4) * 0.12, 1); parts.push(g.toNonIndexed()); }
  const m = new THREE.BufferGeometry(); const pos: number[] = [], nor: number[] = [];
  for (const p of parts) { pos.push(...(p.attributes.position.array as any)); nor.push(...(p.attributes.normal.array as any)); }
  m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return m; })();
export {ROCK};

/** real (scanned) props placed by dress(): rendered by assets.tsx PropLayer as instanced glTF models */
export const PLACED: Placed[] = [];
const place = (m: Placed['m'], p: V3, s = 1, ry = 0, rx = 0) => PLACED.push({m, p, s, ry, rx});
let _pk = 0;
const VASES = ['ceramic_vase_01', 'ceramic_vase_03', 'ceramic_vase_02', 'ceramic_vase_01'] as const;
const amph = (_add: Add, p: V3, s = 1, _col = '', tilt = 0) => { const m = VASES[_pk++ % 4]; place(m, p, s * (m === 'ceramic_vase_02' ? 2.4 : 1.9), _pk * 1.7, tilt * 0.5); };
const basket = (add: Add, p: V3, s = 1, full = true) => { const k = 2.1 * s; place('wicker_basket_02', p, k, _pk++ * 0.9);
  if (full) for (let i = 0; i < 11; i++) { const a = i * 2.4, d = i ? 0.075 * k * Math.sqrt(i / 11) : 0; add('oliv', SPH, ['#3a3426', '#4a4a2a', '#2e2a2a', '#5a5a30'][i % 4], [p[0] + Math.cos(a) * d, p[1] + 0.185 * k + (i ? 0 : 0.015), p[2] + Math.sin(a) * d], [0.035 * k, 0.03 * k, 0.035 * k]); } };
const sack = (add: Add, p: V3, s = 1, ry = 0) => { add('cloth', SPH, '#d8c098', [p[0], p[1] + 0.25 * s, p[2]], [0.26 * s, 0.3 * s, 0.22 * s], [0, ry, 0.1]); add('col', CYL, '#8a6a3a', [p[0], p[1] + 0.55 * s, p[2]], [0.06 * s, 0.06 * s, 0.06 * s]); };
const crate = (_box: Box, p: V3, s = 1, ry = 0) => place('wooden_crate_02', [p[0], p[1] * 0.8, p[2]], 0.85 * s, ry + Math.PI / 2);
const logs = (add: Add, p: V3, ry = 0) => { for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2, k = i < 4 ? i : i < 7 ? i - 4 : i - 7, n = [4, 3, 2][row];
  const lx = (k - (n - 1) / 2) * 0.2; add('bark', CYL, ['#7a5a3a', '#8a6a48', '#6a4a2a'][i % 3], [p[0] + Math.cos(ry) * lx, p[1] + 0.1 + row * 0.18, p[2] - Math.sin(ry) * lx], [0.09, 0.9, 0.09], [Math.PI / 2, ry, 0]); } };
const potPlant = (_add: Add, p: V3, s = 1, _flower = '') => place('potted_plant_02', p, 2.0 * s, _pk++ * 2.1);
const bench = (box: Box, p: V3, ry = 0, w = 1.6) => { box('wood', '#9a6a3a', [p[0], 0.45, p[2]], [w, 0.08, 0.38], [0, ry, 0]); for (const s of [-1, 1]) box('wood', '#6a3a22', [p[0] + Math.cos(ry) * s * (w / 2 - 0.15), 0.21, p[2] - Math.sin(ry) * s * (w / 2 - 0.15)], [0.08, 0.42, 0.32], [0, ry, 0]); };

/** lantern positions (hanging by doors) -> fx glows + small emissive globes */
export const LANTERNS: V3[] = [];
/** windows of the hillside town and the lane houses: emissive quads that light up at night */
export const WINDOWS: {p: V3; s: [number, number]; ry: number}[] = [];

export function dress(add: Add, box: Box) {
  const r = R(301); PLACED.length = 0; _pk = 0;
  // ---------- press lane ----------
  PRESS_X.forEach((x, i) => {
    const side = i % 2 ? 1 : -1, z = PRESS_Z;   // side = where the window is; the press sits on the other side
    // big storage jars + amphora rows against the wall, olive baskets + sacks by the press, a bench, firewood
    for (let k = 0; k < 3; k++) place('antique_ceramic_vase_01', [x + side * (1.3 + k * 0.55), 0, z + 0.45 + (k % 2) * 0.12], 1.75 + k * 0.1, k * 2);
    // barrels, bucket, stool with a jug + bowl, a lantern on the step, stones along the wall base
    place('wine_barrel_01', [x - side * 1.45, 0, z + 0.5], 1.05, i); place('wine_barrel_01', [x - side * 1.0, 0, z + 0.4], 0.95, i + 1);
    place('wooden_bucket_01', [x - side * 1.2, 0, z + 1.15], 1.3, i * 0.7); place('wooden_stool_01', [x - side * 2.4, 0, z + 1.8], 1.2, i * 1.3);
    place('brass_pot_01', [x - side * 2.4, 0.53, z + 1.8], 0.9, i * 2.2); place('wooden_bowl_01', [x - side * 1.0, 0.86, z + 0.4], 1.3, i);
    place('brass_pot_01', [x + side * 0.95, 0, z + 0.3], 1.4, i * 0.5);
    place('wooden_ladder', [x + side * 2.5, 0, z + 0.45], 1.35, side > 0 ? Math.PI / 2 : -Math.PI / 2, 0); place('wooden_broom', [x + DOOR_W / 2 + 0.7, 0, z + 0.2], 1.0, 0.3, -0.12);
    // foreground cluster in front of each press (out of focus in the close shots): olives, a sack, a tipped amphora, a stool
    { const fx = x - side * 2.6, fz = z + 3.4; basket(add, [fx, 0, fz], 1.0, true); basket(add, [fx + 0.55, 0, fz + 0.25], 0.9, true); sack(add, [fx - 0.5, 0, fz - 0.2], 1.0, 0.6);
      place('ceramic_vase_01', [fx + 0.2, 0.1, fz + 0.75], 1.9, 0.5, 1.45); place('wooden_stool_01', [fx + 1.1, 0, fz - 0.35], 1.1, i); place('planter_pot_clay', [fx + 1.15, 0.47, fz - 0.35], 1.4, i);
      for (let k = 0; k < 3; k++) place((['rock_07', 'stone_01'] as const)[k % 2], [fx - 1.2 + k * 1.1 + r() * 0.3, 0, fz - 1.0 - r() * 0.5], 1.0 + r() * 1.0, r() * 6); }
    // near-camera cluster, low left of the doorway (soft foreground in the close shots)
    // low items only (< 0.3 m) so they sit under the characters' feet in frame: a tray of olives, a tipped jug, a bowl, spilled olives, stones
    { const gx = x + 0.55, gz = z + 3.45; place('wicker_basket_01', [gx - 0.45, 0, gz], 1.8, i);
      for (let k = 0; k < 14; k++) { const a = k * 2.4, d = 0.22 * Math.sqrt(k / 14); add('oliv', SPH, ['#3a3426', '#4a4a2a', '#2e2a2a', '#5a5a30'][k % 4], [gx - 0.45 + Math.cos(a) * d, 0.11, gz + Math.sin(a) * d * 0.8], [0.032, 0.028, 0.032]); }
      place('wooden_bowl_01', [gx + 0.45, 0, gz - 0.25], 1.4, i);
      for (let k = 0; k < 9; k++) add('oliv', SPH, '#3a3426', [gx + 0.1 + r() * 0.6, 0.025, gz + 0.1 + r() * 0.4], [0.03, 0.025, 0.03]);
      for (let k = 0; k < 5; k++) place((['stone_01', 'rock_09', 'stone_01'] as const)[k % 3], [gx - 0.9 + r() * 1.8, 0, gz - 0.2 + r() * 0.45], 1.0 + r() * 1.0, r() * 6); } place('wooden_lantern_01', [x + DOOR_W / 2 + 0.25, 0, z + 0.35], 1.2, i);
    for (let k = 0; k < 6; k++) { const rx = x - 2.4 + k * 0.95 + r() * 0.3, dj = side * (rx - x); if (dj > 0.9 && dj < 2.9) continue; place((['rock_07', 'rock_09', 'stone_01'] as const)[k % 3], [rx, 0, z + 0.05 + r() * 0.1], 1.0 + r() * 1.0, r() * 6); }
    for (let k = 0; k < 4; k++) amph(add, [x + side * (2.45 - (k % 2) * 0.05), 0, z + 0.4 + k * 0.32], 0.8 + (k % 3) * 0.08, ['#c8602e', '#a84a2a', '#d8743a', '#b85a32'][k], (k === 3 ? 0.35 : 0));
    for (let k = 0; k < 3; k++) basket(add, [x - side * (0.6 + k * 0.5), 0, z + 2.1 + (k % 2) * 0.35], 0.9, k !== 1);
    sack(add, [x - side * 2.3, 0, z + 0.5], 1, 0.3); sack(add, [x - side * 2.0, 0, z + 0.75], 0.85, -0.4); crate(box, [x - side * 2.35, 0, z + 1.1], 1, 0.2); crate(box, [x - side * 2.35, 0.5, z + 1.1], 0.8, -0.2);
    if (i % 3 === 0) logs(add, [x + side * 1.3, 0, z + 1.6], 0.1); else bench(box, [x + side * 1.5, 0, z + 1.5], 0, 1.4);
    // lintel lanterns + hanging garlic / herbs + a canvas awning strip over the door
    LANTERNS.push([x + DOOR_W / 2 + 0.35, 2.05, z + 0.35]);
    box('col', '#2a2430', [x + DOOR_W / 2 + 0.35, 2.32, z + 0.2], [0.04, 0.3, 0.04]);
    box('cloth', ['#9a5a44', '#6a7472', '#8a6a4e', '#6a7a7a', '#6a7a54', '#8a5a40'][i], [x, DOOR_H + 1.02, z + 0.45], [DOOR_W + 1.4, 0.04, 0.8], [0.3, 0, 0]);
    // wall base: stone course strip
    box('stonec', '#c9b8a0', [x, 0.32, z + 0.03], [PRESS_W - 0.1, 0.64, 0.08], undefined, 1);
  });
  // lane: a few loose items on the street, a cart with an amphora load, a donkey trough, chickens' grain scatter
  { const cx = 6, cz = 6.4; box('wood', '#8a5a32', [cx, 0.62, cz], [2.0, 0.1, 1.1]); for (const s of [-1, 1]) add('wood', CYL, '#6a3a22', [cx - 0.3, 0.45, cz + s * 0.62], [0.45, 0.06, 0.45], [Math.PI / 2, 0, 0]);
    box('wood', '#7a4a2a', [cx + 1.6, 0.6, cz], [1.6, 0.06, 0.06]); for (let k = 0; k < 4; k++) amph(add, [cx - 0.6 + k * 0.4, 0.67, cz + (k % 2 ? 0.2 : -0.2)], 0.7, '#c8602e', 0.5 - (k % 2)); for (const s of [-1, 1]) box('wood', '#8a5a32', [cx, 0.85, cz + s * 0.55], [2.0, 0.35, 0.05]); }
  box('stone', '#b8ae9c', [-8, 0.25, 7.8], [1.6, 0.5, 0.6]); box('col', '#4f8fb0', [-8, 0.46, 7.8], [1.4, 0.04, 0.45]);
  for (const x of [-17, -11, -4, 4, 11, 17]) potPlant(add, [x, 0, NEAR_Z - 0.35], 1.1, x % 2 ? '#d0532f' : '#f2b234');
  // near wall: laundry line + benches + jars
  for (const x0 of [-14, 8]) { for (const s of [0, 4]) add('wood', CYL, '#6a3a22', [x0 + s, 1.1, NEAR_Z + 0.25], [0.05, 2.2, 0.05]); add('col', CYL, '#e8dcc0', [x0 + 2, 2.1, NEAR_Z + 0.25], [0.01, 4, 0.01], [0, 0, Math.PI / 2]);
    for (let k = 0; k < 4; k++) box('cloth', ['#e6d8bc', '#6a7472', '#9a5a44', '#8a6a4e'][k], [x0 + 0.5 + k * 0.95, 1.75, NEAR_Z + 0.25], [0.7, 0.65, 0.02], [0, 0, (k - 1.5) * 0.03]); }
  bench(box, [-3, 0, NEAR_Z - 0.5], 0, 1.8); bench(box, [13, 0, NEAR_Z - 0.5], 0, 1.4);
  for (let k = 0; k < 5; k++) amph(add, [1.4 + k * 0.42, 0, NEAR_Z - 0.4], 0.85, ['#c8602e', '#b85a32', '#d0703a'][k % 3]);

  // ---------- Thales's house: pergola with vines, courtyard pots, scroll shelf, wind chimes; the roof: rug, brazier, gnomon, scroll baskets ----------
  { const {x, z, w, d, h} = HOUSE, fz = z + d / 2;
    for (const px of [-2.6, 0.2, 3.0]) add('wood', CYL, '#7a4a2a', [x + px, 1.25, fz + 2.2], [0.07, 2.5, 0.07]);
    for (const pz of [0.4, 1.3, 2.2]) box('wood', '#8a5a32', [x + 0.2, 2.52, fz + pz], [6.2, 0.08, 0.08]);
    for (let k = 0; k < 26; k++) add('leaf', BLOB, ['#3a5030', '#42582f', '#34482a'][k % 3], [x - 2.7 + r() * 5.8, 2.62 + r() * 0.2, fz + 0.2 + r() * 2.2], [0.35 + r() * 0.2, 0.18, 0.35 + r() * 0.2]);
    for (let k = 0; k < 8; k++) add('col', SPH, '#6a3a6a', [x - 2.4 + r() * 5, 2.38, fz + 0.4 + r() * 1.8], [0.08, 0.14, 0.08]);   // grape bunches
    potPlant(add, [x - 2.4, 0, fz + 0.4], 1.2, '#d0532f'); potPlant(add, [x + 2.9, 0, fz + 0.5], 1.0, '#f2b234'); amph(add, [x - 1.9, 0, fz + 0.35], 0.9);
    bench(box, [x - 1.4, 0, fz + 1.6], 0, 1.5); for (let k = 0; k < 3; k++) add('col', CYL, '#e8dcc0', [x - 1.8 + k * 0.3, 0.52, fz + 1.6], [0.04, 0.3, 0.04], [0, 0.3 * k, Math.PI / 2]);   // scrolls on the bench
    box('wood', '#8a5a32', [x - 3.0, 0.8, z], [0.3, 1.6, 1.4]); for (let k = 0; k < 9; k++) add('col', CYL, '#e8dcc0', [x - 3.05, 0.45 + Math.floor(k / 3) * 0.45, z - 0.45 + (k % 3) * 0.45], [0.05, 0.25, 0.05], [Math.PI / 2, 0, 0]);
    // roof
    const [rx, ry, rz] = ROOF_SPOT;
    box('rug', '#ffffff', [rx + 0.3, ry + 0.012, rz + 0.5], [2.6, 0.02, 1.8]);
    add('bronze', BOWL, '#b8742a', [rx - 1.2, ry + 0.35, rz - 0.6], [1.6, 1.6, 1.6]); add('wood', CYL, '#3a2622', [rx - 1.2, ry + 0.17, rz - 0.6], [0.06, 0.34, 0.06]); add('ember', SPH, '#ff9a40', [rx - 1.2, ry + 0.48, rz - 0.6], [0.2, 0.05, 0.2]);
    add('bronze', CYL, '#c8932a', [rx + 1.9, ry + 0.02, rz - 0.9], [0.45, 0.04, 0.45]); add('bronze', CYL, '#c8932a', [rx + 1.9, ry + 0.4, rz - 0.9], [0.02, 0.8, 0.02], [0.4, 0, 0]);   // gnomon / sundial
    for (let k = 0; k < 3; k++) basket(add, [rx - 1.5 + k * 0.5, ry, rz + 1.6], 0.7, false);
    for (let k = 0; k < 6; k++) add('col', CYL, '#e8dcc0', [rx - 1.5 + (k % 3) * 0.5, ry + 0.25, rz + 1.6 + (k > 2 ? 0.05 : -0.05)], [0.04, 0.3, 0.04], [0.4, k, 0.3]);
    potPlant(add, [x + w / 2 - 0.5, ry, z - d / 2 + 0.5], 0.9, '#f2b234'); potPlant(add, [x - w / 2 + 0.5, ry, z + d / 2 - 0.5], 0.9, '');
    LANTERNS.push([rx + 0.9, ry + 0.55, rz + 0.2], [x + 2.2, 2.1, fz + 0.2]);
    logs(add, [x + w / 2 + 1.0, 0, z - 1.5], Math.PI / 2); }

  // ---------- agora: crowds of goods, rugs on the ground with pottery, banners, more stalls' clutter ----------
  STALLS.forEach((s, i) => { const [x, , z] = s.p, f = z > 0 ? -1 : 1;
    for (let k = 0; k < 4; k++) basket(add, [x - 1.2 + k * 0.8, 0, z + f * 0.95], 0.85, k % 2 === 0);
    crate(box, [x + 1.9, 0, z], 1, 0.3); crate(box, [x + 1.9, 0.5, z + 0.05], 0.8, -0.1); sack(add, [x - 1.95, 0, z + 0.1], 1, 0.5);
    for (let k = 0; k < 6; k++) add('cloth', SPH, ['#f0e6d0', '#c8602e', '#7aa04a'][k % 3], [x - 1.2 + k * 0.48, 2.05, z - f * 0.3], [0.07, 0.11, 0.07]);   // hanging goods
    LANTERNS.push([x + 1.45, 2.2, z + 0.9 * f]); });
  for (const [x, z] of [[31, 1.8], [39.5, -1.2]] as [number, number][]) { box('rug', '#ffffff', [x, 0.012, z], [2.2, 0.02, 1.5]);
    for (let k = 0; k < 6; k++) (k % 2 ? amph : (a: Add, p: V3, s: number) => a('col', POT, '#c8602e', p, [s * 1.2, s * 1.2, s * 1.2]))(add, [x - 0.8 + (k % 3) * 0.8, 0.02, z - 0.4 + Math.floor(k / 3) * 0.8], 0.6); }
  for (let x = 24; x <= 46; x += 4.8) box('cloth', ['#9a5a44', '#6a7472', '#8a6a4e'][Math.round(x) % 3], [x, 3.4, STOA_Z + 0.2], [0.9, 1.6, 0.03]);   // banners on the stoa
  for (let k = 0; k < 10; k++) amph(add, [24 + k * 2.4 + 0.9, 0, STOA_Z + 0.7], 0.85, ['#c8602e', '#b85a32', '#d0703a'][k % 3]);
  for (const a of [0, 1.6, 3.2, 4.8]) potPlant(add, [FOUNTAIN[0] + Math.cos(a) * 1.8, 0, FOUNTAIN[2] + Math.sin(a) * 1.8], 0.9, '#d0532f');

  // ---------- grove: stone walls already; add olive baskets, ladders, a hut, scattered fallen branches ----------
  { box('stucco', '#e8dcc0', [-60, 1.1, 8], [3, 2.2, 2.5], undefined, 2); box('tile', '#c4643a', [-60, 2.35, 8], [3.4, 0.25, 2.9]); box('col', '#3a2622', [-60, 0.9, 9.26], [0.8, 1.6, 0.04]);
    for (let k = 0; k < 4; k++) basket(add, [-58.2 + k * 0.55, 0, 9.5], 0.85, false); logs(add, [-62.2, 0, 9.4], 0);
    for (let k = 0; k < 30; k++) { const x = -72 + r() * 32, z = -28 + r() * 40; if (Math.abs(z - 3) < 2.4) continue; add('bark', CYL, '#7a6a5a', [x, 0.04, z], [0.03, 0.6 + r() * 0.5, 0.03], [Math.PI / 2, r() * 3, 0]); } }

  for (let k = 0; k < 40; k++) { const x = -74 + r() * 36, z = -30 + r() * 42; if (Math.abs(z - 3) < 2.6) continue; place((['boulder_01', 'namaqualand_boulder_02', 'dry_branches_medium_01', 'rock_07'] as const)[k % 4], [x, 0, z], 0.28 + r() * 0.3, r() * 6); }
  // agora: a marble bust on a plinth + a bench by the fountain
  box('stone', '#efe6d2', [FOUNTAIN[0] + 4.2, 0.45, FOUNTAIN[2] + 2.4], [0.8, 0.9, 0.8], undefined, 1.2); place('marble_bust_01', [FOUNTAIN[0] + 4.2, 0.9, FOUNTAIN[2] + 2.4], 2.2, 3.5);
  // ---------- hillside town behind the lane (lights at night): stepped terraces with retaining walls, chunky painted houses ----------
  { const WALL = ['#d8cab4', '#cfbea4', '#d2c0a6', '#cbb9a0', '#d4c6b0', '#c8b69c'], DOOR = ['#4e3e32', '#545a60', '#5a4636', '#4a4036', '#4a5048'];
    for (let j = 0; j < 7; j++) { const zc = -17 - j * 9, y = 0.7 + j * 1.5, X0 = -34, X1 = 64;
      box('dirt', '#8e7a5a', [(X0 + X1) / 2, y / 2 - 0.02, zc], [X1 - X0, y, 8.6], undefined, 9);
      box('stucco', '#ecdcbc', [(X0 + X1) / 2, y / 2, zc + 4.35], [X1 - X0, y, 0.3], undefined, 2); box('stucco', '#d9c7a4', [(X0 + X1) / 2, y + 0.04, zc + 4.35], [X1 - X0, 0.1, 0.42]);
      for (let x = X0 + 1 + r() * 2; x < X1 - 3;) { if (j >= 4 && r() < 0.45) { x += 4 + r() * 3; continue; } const w = 3.4 + r() * 2.4, h = 2.5 + Math.floor(r() * 3) * 1.1 + r() * 0.3, d = 4, hx = x + w / 2 + (r() - 0.5) * 1.0, hz = zc - 0.6 + (r() - 0.5) * 1.6, wc = WALL[Math.floor(r() * WALL.length)];
        box('stucco', wc, [hx, y + h / 2, hz], [w, h, d], undefined, 2);
        if (r() < 0.55) { add('tile', PRISM, ['#9a5a40', '#8a4a38', '#a8664a', '#92523c', '#a06048'][Math.floor(r() * 5)], [hx, y + h, hz], [w + 0.5, 1.0, d + 0.5], [0, Math.PI / 2, 0], 1); }
        else { box('stucco', '#e6d6b8', [hx, y + h + 0.1, hz], [w + 0.2, 0.2, d + 0.2]); box('stucco', wc, [hx, y + h + 0.38, hz + d / 2 + 0.05], [w + 0.2, 0.36, 0.2]); }
        const dx = hx + (r() - 0.5) * (w - 1.8); box('col', DOOR[Math.floor(r() * DOOR.length)], [dx, y + 0.9, hz + d / 2 + 0.02], [0.9, 1.8, 0.05]);
        const wx = hx + (dx > hx ? -1 : 1) * (w * 0.28); box('col', '#2a2228', [wx, y + h * 0.62, hz + d / 2 + 0.02], [0.5, 0.62, 0.05]); box('col', DOOR[Math.floor(r() * DOOR.length)], [wx, y + h * 0.62 - 0.38, hz + d / 2 + 0.05], [0.62, 0.08, 0.12]);
        if (h > 3.4) box('col', '#2a2228', [hx + (dx > hx ? 1 : -1) * (w * 0.1), y + h * 0.8, hz + d / 2 + 0.02], [0.4, 0.5, 0.05]);
        if (r() < 0.75) WINDOWS.push({p: [wx, y + h * 0.62, hz + d / 2 + 0.06], s: [0.42, 0.55], ry: 0});
        if (r() < 0.3) add('leaf', BLOB, '#6a7a52', [hx + w / 2 + 0.3, y + 0.5, hz + d / 2 - 0.4], [0.5, 0.55, 0.5]);
        x += w + 2.6 + r() * 3; }
      for (let k = 0; k < 4; k++) { const tx = X0 + r() * (X1 - X0), tz = zc + 3.7; place((['shrub_01', 'shrub_02', 'shrub_03', 'shrub_04'] as const)[k % 4], [tx, y, tz], 1.7, r() * 6); }
      if (j % 2 === 0) for (let k = 0; k < 5; k++) add('leaf', BLOB, '#3a4636', [X0 + r() * (X1 - X0), y + 2.2, zc + 3.4], [0.8, 2.3, 0.8]); }   // cypresses along the terraces
  }
  // ---------- distant fields / terraces ----------
  for (let k = 0; k < 40; k++) { const x = -110 + r() * 160, z = -36 - r() * 14; add('leaf', BLOB, ['#6a7a52', '#5e6e4a', '#76865a'][k % 3], [x, 1.0, z], [1.2 + r(), 1.0 + r() * 0.5, 1.2]); add('bark', CYL, '#7a6a5a', [x, 0.3, z], [0.12, 0.6, 0.12]); }
}

/** scatter points (grass / stones), avoiding paths, buildings and the camera corridors in front of the presses */
export function scatter(n: number, seed: number, near = false): {p: V3; s: number; ry: number}[] {
  const r = R(seed), o: {p: V3; s: number; ry: number}[] = [];
  const blocked = (x: number, z: number) => (x > -20 && x < 20 && z > PRESS_Z - 6 && z < NEAR_Z + 0.6) || (x > 22 && x < 48 && z > STOA_Z - 3 && z < 9) ||
    (Math.abs(x - HOUSE.x) < HOUSE.w / 2 + 0.3 && z > HOUSE.z - HOUSE.d / 2 - 0.3 && z < HOUSE.z + HOUSE.d / 2 + 3) || (x > -31 && x < -19 && z > -0.3 && z < 4) ||
    (x < -36 && Math.abs(z - 3) < 1.4) || (x > -62 && x < -58 && z > 6.5 && z < 9.6) || TREES.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.5);
  let guard = 0;
  while (o.length < n && guard++ < n * 20) {
    const x = near ? -80 + r() * 140 : -90 + r() * 160, z = near ? -32 + r() * 52 : -40 + r() * 70;
    if (blocked(x, z)) continue;
    o.push({p: [x, 0, z], s: 0.25 + r() * 0.35, ry: r() * 6.28});
  }
  return o;
}
