// 02_thales camera: one continuous take per place/time (F03: edits only at a location or time change -> 3-6 frame dissolves in post,
// one true hard cut on "Thales."). Keys name a subject + size + angle; the engine solves the framing. Push-ins land on stressed words.
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {T} from '../../engine/core/clock';
import {SHOT_REAL as R} from './timeline';
import {PRESS_X, PRESS_Z, HOUSE, tagOf, ROOF_SPOT, ROOF_Y} from '../../engine/kits/greek/greekData';
import {CONSTEL_POS} from '../../engine/kits/greek/town';
const DZ = PRESS_Z + 1.4;
export const PROPS: Props = {
  coins0: [[PRESS_X[0] + 0.18, 0.95, DZ + 0.3], 0.55],
  grove: [[-46, 2.2, 1], [4.5, 2.2, 4]],
  baretree: [[-43.5, 2.0, 0.6], 2.0],
  lane: [[-3, 2.0, PRESS_Z + 1], [5.5, 2.0, 2]],
  tag1: [tagOf(1), 0.9], tag2: [tagOf(2), 0.9], tag3: [tagOf(3), 0.9], tag5: [tagOf(5), 0.9],
  constel: [[CONSTEL_POS.x, CONSTEL_POS.y, CONSTEL_POS.z], 6],
  line: [[PRESS_X[2] + 4.5, 1.1, DZ + 1.6], [4.6, 1.1, 1]],
  chests: [[HOUSE.x + 0.85, 0.5, HOUSE.z + HOUSE.d / 2 + 1.0], [1.7, 0.6, 0.6]],
  roof: [[ROOF_SPOT[0] + 0.5, ROOF_Y + 0.8, ROOF_SPOT[2] + 0.5], 1.8],
};
const RAW_TAKES: Take[] = [
  // RICKS CLIPS framing: a person (or the hero prop) fills the frame in every key; wides only when the line needs the place.
  {name: 'hook', why: 'coins dropping into the press owner\'s bowl; close on the coins on "press"; the grinning owner on "but"', keys: [
    K(R.hook, ['presser1', 'thales'], 'FS', 34, 26, 40, {push: 1.45, crane: -18, arc: -20, settle: [0.08, 0.5]}),   // DRONE: swoops down the lane onto the deal
    K(T('hook', 'press'), 'prop:coins0', 'MS', 6, 14, 38, {move: 'dolly', lead: 0.3, dur: 0.7, push: 1.06}),
    K(T('hook', 'but'), 'presser1', 'MCU', -14, 3, 38, {move: 'arc', lead: 0.25, dur: 0.8, push: 1.05}),
    K(T('hook', 'press', 2) - 0.2, 'thales', 'MCU', 16, 3, 38, {move: 'arc', lead: 0.3, dur: 0.7, push: 1.06})]},
  {name: 'yousee', why: 'the bare grove: a cold farmer under a leafless tree, low angle on "winter", his shrug on "bare"', keys: [
    K(R.yousee, 'farmer2', 'FS', 34, 24, 42, {push: 1.3, crane: -17, arc: -14}),   // DRONE: over the bare grove, down to the farmer
    K(T('yousee', 'winter'), ['farmer2', 'prop:baretree'], 'FS', -8, -2, 44, {sx: -0.13, move: 'dolly', lead: 0.3, dur: 0.9}),   // dolly: the pull-back and the pan run together, so he never slides off the edge on the way
    K(T('yousee', 'bare'), 'farmer2', 'MCU', -18, 4, 38, {move: 'dolly', lead: 0.3, dur: 0.7, push: 1.08})]},
  {name: 'broke', why: 'Thales on his doorstep, push on "philosopher", in close on "broke"', keys: [
    K(R.broke, 'thales', 'FS', 26, 18, 40, {push: 1.2, crane: -12, arc: -10}),   // DRONE: round the poor house to its doorstep
    K(T('broke', 'philosopher'), 'thales', 'MS', 12, 5, 40, {move: 'dolly', lead: 0.2, dur: 0.7, push: 1.05}),
    K(T('broke', 'broke'), 'thales', 'MCU', 6, 3, 38, {move: 'dolly', lead: 0.3, dur: 0.5, push: 1.08})]},
  {name: 'coins', why: 'Thales strides into the agora, the coins change hands on "coins", the farmer\'s shock on "everyone stops"', keys: [
    K(R.coins, ['thales', 'farmer1'], 'FS', 24, 20, 44, {push: 1.18, crane: -14, arc: -12}),   // DRONE: the agora from above, then in
    K(T('coins', 'coins'), ['thales', 'farmer1'], 'MS', -8, 5, 40, {move: 'arc', lead: 0.4, dur: 0.8, push: 1.06}),
    K(T('coins', 'everyone'), 'farmer1', 'MCU', 14, 3, 38, {move: 'arc', lead: 0.25, dur: 0.7, push: 1.06})]},
  {name: 'owner', why: 'press lane (one place, one take): the owner can\'t believe it, then Thales walks press to press, tags pop', keys: [
    K(R.owner, ['presser2', 'thales'], 'MS', 12, 5, 40, {push: 1.05}),
    K(T('owner', 'believe'), 'presser2', 'MCU', -14, 3, 38, {move: 'arc', lead: 0.3, dur: 0.7, push: 1.06}),
    K(T('owner', 'winter'), 'presser2', 'CU', -10, 2, 36, {move: 'dolly', lead: 0.25, dur: 0.5, push: 1.05}),
    K(T('deals', 'grabs'), ['presser2', 'thales'], 'MS', 14, 6, 40, {move: 'pullpush', lead: 0.2, dur: 0.7, bump: 0.2}),
    K(T('deals', 'then'), 'thales', 'MS', -22, 5, 42, {move: 'arc', lead: 0.2, dur: 0.9}),
    K(T('deals', 'press'), ['elder', 'prop:tag2'], 'FS', 6, -2, 44, {sx: 0.26, move: 'arc', lead: 0.3, dur: 0.8, push: 1.05}),
    K(T('deals', 'next', 2), ['thales', 'prop:tag3'], 'FS', -10, -2, 44, {move: 'arc', lead: 0.25, dur: 0.8, push: 1.05})]},
  {name: 'sundown', why: 'sundown: Thales strolls down the lane he now owns, his name over every door behind him', keys: [
    K(R.sundown, 'thales', 'FS', 40, 14, 46, {push: 1.15, crane: -11, arc: -18}),   // DRONE: sweeps along the lane he now owns
    K(T('sundown', 'his') - 0.1, 'thales', 'MCU', 10, 3, 38, {move: 'dolly', lead: 0.5, dur: 0.7, push: 1.06})]},
  {name: 'laugh', why: 'agora at dusk (one take with "home"): the crowd laughs, the mocker\'s line, Thales smiles and walks home', keys: [
    K(R.laugh, ['mocker', 'farmer3'], 'MS', 0, 2, 32, {sy: -0.1, push: 1.06}),
    K(T('laugh', 'if'), 'mocker', 'MCU', -16, 3, 38, {move: 'arc', lead: 0.3, dur: 0.7, push: 1.07}),
    K(T('laugh', 'poor'), ['mocker', 'farmer1'], 'MS', 24, 2, 36, {sy: -0.1, move: 'pullpush', lead: 0.2, dur: 0.7, bump: 0.2}),
    K(T('home', 'smiles'), 'thales', 'MCU', -8, 3, 38, {move: 'arc', lead: 0.35, dur: 0.8, push: 1.08}),
    K(T('home', 'goes'), 'thales', 'WS', 20, 16, 42, {sx: -0.12, sy: 0.08, move: 'pullpush', lead: 0.2, dur: 0.8, bump: 0.2})]},
  {name: 'spring', why: 'spring: the farmer under the tree as it bursts into leaf on "explodes", looking up into the laden branches on "olives"', keys: [
    K(R.spring, 'farmer2', 'FS', 22, 14, 44, {push: 1.15, crane: -12, arc: -10}),
    K(T('spring', 'explodes'), ['farmer2', 'prop:baretree'], 'FS', 4, -4, 46, {move: 'dolly', lead: 0.2, dur: 0.6, push: 1.06}),
    K(T('spring', 'olives'), 'farmer2', 'MS', -16, -6, 42, {move: 'arc', lead: 0.2, dur: 0.9, sy: -0.1})]},
  {name: 'rush', why: 'press lane in spring (one take with "sign"): farmers run, then stop dead under the THALES sign, push on "door"', keys: [
    K(R.rush, ['farmer1', 'farmer2'], 'FS', -18, 24, 44, {sy: -0.08, push: 1.1, crane: -14, arc: -12}),   // DRONE: high over the lane as the farmers run in
    K(T('rush', 'runs'), ['farmer1', 'farmer2'], 'MS', 32, 3, 42, {sy: -0.08, move: 'arc', lead: 0.3, dur: 0.9}),
    K(T('sign', 'every'), ['farmer1', 'farmer2'], 'MS', -20, 6, 40, {move: 'arc', lead: 0.2, dur: 1.0, arc: 24}),
    K(T('sign', 'door'), 'prop:tag3', 'MS', 0, 3, 40, {move: 'dolly', lead: 0.4, dur: 0.6, push: 1.06})]},
  {name: 'name', why: 'THE hard cut: Thales in the last press door, smug, on "Thales."', keys: [
    K(R.name, 'thales', 'CU', -12, 2, 36, {push: 1.06})]},
  {name: 'roof', why: 'winter-night flashback: the laughing crowd, then Thales on his roof under the moon, pointing up on "sky", the olive-branch constellation on "coming"', keys: [
    K(R.roof, ['mocker', 'farmer1'], 'MS', 10, 2, 40, {push: 1.04}),
    K(T('roof', 'roof'), 'thales', 'MS', 8, -2, 42, {sy: -0.16, move: 'arc', lead: 0.6, dur: 1.0}),
    K(T('roof', 'sky'), 'thales', 'MS', 4, -7, 48, {sy: -0.24, move: 'dolly', lead: 0.3, dur: 0.9, push: 1.04}),
    K(T('roof', 'coming'), 'prop:constel', 'FS', 4, -14, 44, {move: 'dolly', lead: 0.3, dur: 0.8, push: 1.05})]},
  {name: 'pay', why: 'spring day: the line of farmers who laughed, coins in hand, push to Thales on "charges"', keys: [
    K(R.pay, ['thales', 'mocker', 'farmer1'], 'MS', 24, 16, 40, {push: 1.15, crane: -11, arc: -10}),   // DRONE: down the queue to the till
    K(T('pay', 'coins'), 'mocker', 'MCU', 22, 3, 38, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05}),
    K(T('pay', 'thales'), 'thales', 'MS', -14, 4, 38, {sx: 0.3, move: 'arc', lead: 0.3, dur: 0.7, push: 1.08})]},
  {name: 'rich', why: 'three chests of gold open in a row, push on "fortune"', keys: [
    K(R.rich, ['thales', 'prop:chests'], 'MS', -56, 12, 40, {push: 1.3, crane: -5, arc: 14})]},   // DRONE: arcs round the three open chests
  {name: 'end', why: 'night roof: back to the stars, the money chest beside him, smirk to camera on "liked"', keys: [
    K(R.end, ['thales'], 'MS', 22, -2, 38, {sy: -0.12, push: 1.05}),
    K(T('end', 'money'), 'thales', 'MS', 12, -4, 42, {sy: -0.16, move: 'arc', lead: 0.4, dur: 0.9, push: 1.05}),
    K(T('end', 'liked') - 0.3, 'thales', 'MCU', 8, -3, 40, {sy: -0.1, move: 'dolly', lead: 0.3, dur: 0.6, push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];

// Reference pacing: slow, continuous drifts (never snaps). Stretch every in-take move to >= SLOW s and start it earlier
// so it still lands on its word; a move may not run into the next key's move.
const SLOW = 1.0;
export const TAKES: Take[] = RAW_TAKES.map((t, ti) => {
  const end = ti + 1 < RAW_TAKES.length ? RAW_TAKES[ti + 1].keys[0].at : 1e9;
  const ks = t.keys.map((k) => ({...k}));
  for (let j = 1; j < ks.length; j++) {
    const k = ks[j], want = Math.max(k.dur ?? 0.8, SLOW), lead = Math.max(k.lead ?? 0.15, want * 0.4);
    k.dur = want; k.lead = lead;
  }
  for (let j = 1; j < ks.length; j++) {   // a move must finish inside its own take
    const k = ks[j], room = end - 0.1 - (k.at - (k.lead ?? 0)); if (room < (k.dur ?? 0)) k.dur = Math.max(0.5, room);
  }
  for (let j = 1; j < ks.length - 1; j++) {   // no overlap: shrink this move so it ends where the next begins
    const k = ks[j], n = ks[j + 1], ts = k.at - (k.lead ?? 0), nts = n.at - (n.lead ?? 0), room = nts - ts - 0.05;
    if (room < (k.dur ?? 0)) { k.dur = Math.max(0.6, room); k.lead = Math.min(k.lead ?? 0, Math.max(0.1, k.dur * 0.6)); }
  }
  return {...t, keys: ks};
});
