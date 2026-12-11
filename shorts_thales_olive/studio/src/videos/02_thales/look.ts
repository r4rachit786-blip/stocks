// 02_thales light story. Winter = day rig + a cool mood (grey-blue light, bare trees); sundown = golden; spring = clean day;
// the rooftop flashback and the ending are night (mood 1: blue moonlight, oil lamp pool on the roof, stars).
import type {Tod} from '../../engine/look/look';
import {SHOT_REAL as R} from './timeline';
import {shotAt} from '../../engine/core/clock';
import {ROOF_SPOT, HOUSE} from '../../engine/kits/greek/greekData';
import type {V3} from '../../engine/core/clock';

export const TOD: [number, Tod][] = [[0, 'day'], [R.sundown, 'golden'], [R.spring, 'day']];
export const INTERIOR = {shots: [] as string[], centre: [0, 0] as [number, number], pool: [0, 0, 0] as [number, number, number],
  lamp: [0, 2.3, 0] as [number, number, number], lampPt: [0, 2.25, 0] as [number, number, number], cool: [0, 2.2, 0] as [number, number, number], warm: [0, 2.7, 0] as [number, number, number]};

/** per beat: [mood (0 = none, 1 = blue night), winter (0..1)] */
export const BEAT: Record<string, [number, number]> = {
  hook: [0.04, 1], yousee: [0.08, 1], broke: [0.04, 1], coins: [0.04, 1], owner: [0.04, 1], deals: [0.04, 1],
  sundown: [0.06, 1], laugh: [0.1, 1], home: [0.14, 1],
  spring: [0, 0], rush: [0, 0], sign: [0, 0], name: [0, 0],
  roof: [1, 1], pay: [0, 0], rich: [0, 0], end: [1, 0],
};
/** background blur scale (engine default 0.47); house rule: shallow focus, the background goes soft */
export const DOF = 0.32;
/** reference: wide and two-shots are sharp front to back, only close shots throw the set out of focus */
export const DOF_GAMMA = 1.9;
/** subject spotlight (screen-space light pool that follows whoever the camera is on): +gain at the subject, edge = how much the
 *  frame darkens away from them; night adds to both (the reference lights its speaker and lets the room fall off) */
export const POOL = {gain: 0.1, edge: 0.2, radius: 0.5, night: 0.22, nightGain: 0.1};
/** the oil lamp on the roof: a real warm spotlight with shadows (engine default 7, no shadows) */
export const LAMP = 44;
/** PBR world: grade saturation scaled toward neutral (1 = engine default) */
export const SAT = 0.45;
/** fake fill lights scaled down (the sky HDRI fills the shadows); sun scaled */
export const FILL = 0.55, SUN = 1.5;
/** Ricks Clips worlds carry no ink lines (only the characters are drawn); screen-space AO light (the textures have their own AO) */
export const INK = true, AO = 0.7;
/** night mood 0..1 */
export const MOOD = (f: number) => (BEAT[shotAt(f).name] ?? [0, 0])[0];
export const WINTER = (f: number) => (BEAT[shotAt(f).name] ?? [0, 0])[1];

/** ENGINE v1.2 light rig positions for this set (see render/Video.tsx RIG) */
export const RIG = {
  clampX: [-80, 60] as [number, number], clampZ: [-30, 20] as [number, number],
  lamps: [] as V3[], shafts: [] as [number, number][],
  pool: ROOF_SPOT, poolLamp: [ROOF_SPOT[0] - 0.9, ROOF_SPOT[1] + 3.2, ROOF_SPOT[2] + 0.7] as V3,   // above the lamp stand, so the pool reads as its light
  nightPt: [HOUSE.x + 2, HOUSE.h + 2.2, HOUSE.z + 4.5] as V3, dayPt: [0, 2.8, 1.5] as V3,
};


/** painted unevenness on toon surfaces (engine default 1): the cartoon hills / walls stay clean */
export const MACRO = 0.25;
/** moving cloud-shadow patches on the ground / hills (engine default 1): off for the clean cartoon look */
export const COOKIE = 0;
