// 02_thales solids for the checkers (Greek town kit) + gate waivers (every waiver needs a reason the user accepted).
import {greekSolids} from '../../engine/kits/greek/greekData';
type Box = [number, number, number, number, number, number, string];
export const SOLIDS: Box[] = [...greekSolids()];
export const LOGIC_SOLIDS: Box[] = greekSolids().filter((b) => b[2] < 1.0);
export const GATE_WAIVERS: {key: string; kind: string; why: string}[] = [];
