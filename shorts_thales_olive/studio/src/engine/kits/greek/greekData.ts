// ENGINE kit greek: layout of a small Ionian town (Miletus, ~600 BC). Pure data so stage / takes / solids can share it.
//   west  x < -36 : the olive grove (rows of olive trees, bare in winter / laden in spring)
//         x ~ -25 : Thales's house (flat roof, parapet, ladder) - the roof is where he reads the sky
//         x -18..18: the press lane: six olive-press houses on the far side (facades at z = PRESS_Z, facing +z), low walls / houses on the near side
//   east  x 24..46 : the agora (market square): stalls with awnings, a fountain, a stoa colonnade at the back
// Coordinates: y up, metres, characters ~1.7 m. The camera mostly looks toward -z.
import type {V3} from '../../core/clock';

export const PRESS_X = [-15, -9, -3, 3, 9, 15];
export const PRESS_Z = -2.5;            // press-house facades (front plane)
export const PRESS_W = 5.2, PRESS_D = 6, PRESS_H = 3.4;
export const DOOR_W = 1.6, DOOR_H = 2.3;
export const doorOf = (i: number): V3 => [PRESS_X[i], 0, PRESS_Z + 0.6];
export const tagOf = (i: number): V3 => [PRESS_X[i], DOOR_H + 0.55, PRESS_Z + 0.16];
export const NEAR_Z = 9.5;              // near-side walls of the lane (facing -z)

export const HOUSE = {x: -25, z: -3, w: 6.5, d: 6, h: 3.1};
export const ROOF_Y = HOUSE.h + 0.12;   // walking height on the roof
export const DOORSTEP: V3 = [HOUSE.x + 0.8, 0, HOUSE.z + HOUSE.d / 2 + 0.45];
export const ROOF_SPOT: V3 = [HOUSE.x - 0.4, ROOF_Y, HOUSE.z - 1.0];

export const AGORA = {x: 35, z: 0};
export const FOUNTAIN: V3 = [35, 0, -1.5];
export const STALLS: {p: V3; awn: [string, string]; goods: string}[] = [
  {p: [27.5, 0, -4.5], awn: ['#9a5a44', '#e6d8bc'], goods: 'jars'},
  {p: [42.5, 0, -4.5], awn: ['#5a6a70', '#e6d8bc'], goods: 'fish'},
  {p: [28, 0, 5.5], awn: ['#8a7248', '#e6d8bc'], goods: 'bread'},
  {p: [42, 0, 5.5], awn: ['#6a7a7a', '#e6d8bc'], goods: 'cloth'},
];
export const STOA_Z = -10;

export const GROVE = {x0: -74, x1: -38, z0: -30, z1: 14};
/** olive trees: [x, z, size, seed]; a loose orchard grid with jitter, a clear walking path at z ~ 3 */
export const TREES: [number, number, number, number][] = (() => {
  const o: [number, number, number, number][] = []; let s = 7; const r = () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
  for (let x = GROVE.x1 - 2; x > GROVE.x0; x -= 5.2) for (let z = GROVE.z0; z < GROVE.z1; z += 5.0) {
    if (Math.abs(z - 3) < 2.2) continue;
    if (x > -52 && z > 3) continue;   // keep the camera corridor south of the grove path clear
    o.push([x + (r() - 0.5) * 1.6, z + (r() - 0.5) * 1.6, 1.35 + r() * 0.5, Math.floor(r() * 1000)]);
  }
  return o;
})();

/** fx lamp glows (oil lamps by the doors and on the roof); they light up with the night mood */
export const GREEK_LAMPS: V3[] = [...PRESS_X.map((x): V3 => [x + DOOR_W / 2 + 0.35, 2.1, PRESS_Z + 0.3]), [HOUSE.x + 2.2, 2.1, HOUSE.z + HOUSE.d / 2 + 0.2], [ROOF_SPOT[0] + 0.9, ROOF_Y + 0.55, ROOF_SPOT[2] + 0.2]];

type Box = [number, number, number, number, number, number, string];
export function greekSolids(): Box[] {
  const o: Box[] = [];
  PRESS_X.forEach((x, i) => o.push([x - PRESS_W / 2, x + PRESS_W / 2, 0, PRESS_H, PRESS_Z - PRESS_D, PRESS_Z, 'press ' + i]));
  o.push([HOUSE.x - HOUSE.w / 2, HOUSE.x + HOUSE.w / 2, 0, HOUSE.h, HOUSE.z - HOUSE.d / 2, HOUSE.z + HOUSE.d / 2, 'house']);
  o.push([-18, 18, 0, 1.3, NEAR_Z, NEAR_Z + 0.5, 'near wall']);
  STALLS.forEach((s, i) => o.push([s.p[0] - 1.5, s.p[0] + 1.5, 0, 1.0, s.p[2] - 0.6, s.p[2] + 0.6, 'stall ' + i]));
  o.push([FOUNTAIN[0] - 1.3, FOUNTAIN[0] + 1.3, 0, 0.7, FOUNTAIN[2] - 1.3, FOUNTAIN[2] + 1.3, 'fountain']);
  TREES.forEach((t, i) => o.push([t[0] - 0.3, t[0] + 0.3, 0, 2, t[1] - 0.3, t[1] + 0.3, 'tree ' + i]));
  return o;
}
