// 02_thales solids for the checkers (Greek town kit) + gate waivers (every waiver needs a reason the user accepted).
import {greekSolids} from '../../engine/kits/greek/greekData';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [...greekSolids()];
export const LOGIC_SOLIDS: Box[] = greekSolids().filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [
  {key: 'roof0', kind: 'CROP', why: 'first frame of the take: a 1 % chin overshoot on the hard cut, gone on the next frame'},
  {key: 'roof2', kind: 'CROP', why: 'slow tilt up to the sky: the constellation only forms on "coming", the gate centre is empty sky for 5 frames'},
];
