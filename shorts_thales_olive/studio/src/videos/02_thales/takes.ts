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
  constel: [[CONSTEL_POS.x, CONSTEL_POS.y, CONSTEL_POS.z], 9],
  line: [[PRESS_X[2] + 4.5, 1.1, DZ + 1.6], [4.6, 1.1, 1]],
  chests: [[HOUSE.x + 0.85, 0.5, HOUSE.z + HOUSE.d / 2 + 1.0], [1.7, 0.6, 0.6]],
  roof: [[ROOF_SPOT[0] + 0.5, ROOF_Y + 0.8, ROOF_SPOT[2] + 0.5], 1.8],
};
const RAW_TAKES: Take[] = [
  {name: 'hook', why: 'coins dropping into the press owner\'s bowl, push on "press", whip pull-back that swings onto the bare grove on "press."', keys: [
    K(R.hook, ['presser1', 'thales'], 'MS', 14, 10, 40, {push: 1.08, settle: [0.08, 0.5]}),
    K(T('hook', 'press'), ['thales', 'presser1'], 'MS', 8, 6, 42, {move: 'pullpush', lead: 0.25, dur: 0.7, bump: 0.3, push: 1.03, sx: -0.12}),
    K(T('hook', 'but'), 'prop:grove', 'WS', 40, 24, 44, {move: 'arc', lead: 0.2, dur: 1.2, push: 1.04}),
    K(T('hook', 'press', 2), 'prop:baretree', 'WS', 25, 6, 42, {move: 'dolly', lead: 0.35, dur: 0.6, push: 1.06})]},
  {name: 'yousee', why: 'crane down through the bare grove, land on "winter", push to the shrugging farmer on "bare"', keys: [
    K(R.yousee, ['farmer1', 'farmer2'], 'MS', 10, 18, 34, {crane: -8, push: 1.05}),
    K(T('yousee', 'winter'), 'prop:baretree', 'WS', -10, 10, 42, {move: 'arc', lead: 0.3, dur: 0.9}),
    K(T('yousee', 'bare'), 'farmer2', 'MS', -18, 6, 40, {move: 'dolly', lead: 0.3, dur: 0.6, push: 1.08})]},
  {name: 'broke', why: 'Thales on his doorstep, push on "philosopher", in close on "broke"', keys: [
    K(R.broke, 'thales', 'FS', 16, 6, 40, {push: 1.06}),
    K(T('broke', 'philosopher'), 'thales', 'MS', 12, 5, 40, {move: 'dolly', lead: 0.2, dur: 0.7, push: 1.05}),
    K(T('broke', 'broke'), 'thales', 'MCU', 6, 3, 38, {move: 'dolly', lead: 0.3, dur: 0.5, push: 1.08})]},
  {name: 'coins', why: 'Thales walks into the agora, push to the coins on "coins", pull-back on "everyone stops"', keys: [
    K(R.coins, 'thales', 'WS', -28, 8, 42, {arc: 10}),
    K(T('coins', 'coins'), ['thales', 'farmer1'], 'MS', -8, 5, 40, {move: 'arc', lead: 0.4, dur: 0.8, push: 1.06}),
    K(T('coins', 'everyone'), ['farmer3', 'mocker', 'farmer1', 'thales'], 'WS', 8, 12, 44, {move: 'pullpush', lead: 0.25, dur: 0.8, bump: 0.25})]},
  {name: 'owner', why: 'press lane (one place, one take): the owner can\'t believe it, then Thales walks press to press, tags pop', keys: [
    K(R.owner, ['presser2', 'thales'], 'MS', 12, 5, 40, {push: 1.05}),
    K(T('owner', 'believe'), 'presser2', 'MCU', -14, 3, 38, {move: 'arc', lead: 0.3, dur: 0.7, push: 1.06}),
    K(T('owner', 'winter'), 'presser2', 'CU', -10, 2, 36, {move: 'dolly', lead: 0.25, dur: 0.4, push: 1.05}),
    K(T('deals', 'grabs'), ['presser2', 'thales'], 'MS', 14, 6, 40, {move: 'pullpush', lead: 0.2, dur: 0.6, bump: 0.2}),
    K(T('deals', 'then'), 'thales', 'FS', 4, 8, 42, {move: 'arc', lead: 0.2, dur: 1.0, arc: -12, sx: 0.08}),
    K(T('deals', 'press'), 'prop:tag2', 'MS', 6, 4, 40, {move: 'dolly', lead: 0.3, dur: 0.6, push: 1.06}),
    K(T('deals', 'next', 2), 'prop:tag3', 'MS', -6, 4, 40, {move: 'pan', lead: 0.25, dur: 0.6, push: 1.06})]},
  {name: 'sundown', why: 'sundown: crane down over the lane as the last tags pop, land on Thales on "his"', keys: [
    K(R.sundown, 'prop:lane', 'WS', 0, 32, 44, {crane: -16, push: 1.04, sy: -0.16}),
    K(T('sundown', 'his') - 0.1, 'thales', 'FS', 0, 10, 42, {move: 'dolly', lead: 0.5, dur: 0.6, push: 1.05})]},
  {name: 'laugh', why: 'agora at dusk (one take with "home"): the crowd laughs, the mocker\'s line, Thales smiles and walks home', keys: [
    K(R.laugh, ['mocker', 'farmer3'], 'MS', 0, 2, 32, {sy: -0.1, push: 1.06}),
    K(T('laugh', 'if'), 'mocker', 'MCU', -16, 3, 38, {move: 'arc', lead: 0.3, dur: 0.7, push: 1.07}),
    K(T('laugh', 'poor'), ['mocker', 'farmer1', 'farmer3'], 'MS', 10, 6, 40, {move: 'pullpush', lead: 0.2, dur: 0.6, bump: 0.25}),
    K(T('home', 'smiles'), 'thales', 'MCU', -8, 3, 38, {move: 'arc', lead: 0.35, dur: 0.8, push: 1.08}),
    K(T('home', 'goes'), 'thales', 'WS', 20, 22, 42, {move: 'pullpush', lead: 0.2, dur: 0.8, bump: 0.2})]},
  {name: 'spring', why: 'spring: buds on "spring", the grove bursts on "explodes", crane up over the laden trees on "olives"', keys: [
    K(R.spring, ['farmer2', 'prop:baretree'], 'MS', 12, 8, 40, {push: 1.05}),
    K(T('spring', 'explodes'), ['farmer2', 'prop:baretree'], 'FS', 6, 6, 40, {move: 'dolly', lead: 0.2, dur: 0.4, push: 1.06}),
    K(T('spring', 'olives'), 'prop:grove', 'WS', 18, 26, 44, {move: 'arc', lead: 0.2, dur: 0.9, crane: 8})]},
  {name: 'rush', why: 'press lane in spring (one take with "sign"): farmers run, the camera sweeps the THALES tags, push on "door"', keys: [
    K(R.rush, ['farmer1', 'farmer2'], 'FS', -12, 14, 42, {arc: -15}),
    K(T('rush', 'runs'), ['farmer1', 'farmer2', 'farmer3'], 'WS', 38, 10, 44, {move: 'arc', lead: 0.3, dur: 0.9}),
    K(T('sign', 'every'), ['farmer1', 'farmer2'], 'MS', -20, 8, 40, {move: 'arc', lead: 0.2, dur: 1.0, arc: 30}),
    K(T('sign', 'door'), 'prop:tag3', 'MS', 0, 3, 40, {move: 'dolly', lead: 0.4, dur: 0.6, push: 1.06})]},
  {name: 'name', why: 'THE hard cut: Thales in the last press door, smug, on "Thales."', keys: [
    K(R.name, 'thales', 'CU', -12, 2, 36, {push: 1.06})]},
  {name: 'roof', why: 'winter-night flashback: from the laughing crowd crane up to Thales on his roof on "roof", tilt to the sky on "sky", stars form an olive branch on "coming"', keys: [
    K(R.roof, ['mocker', 'farmer1', 'farmer3'], 'MS', -10, 4, 40, {push: 1.04, sx: -0.06, sy: 0.1}),
    K(T('roof', 'roof'), 'thales', 'MS', 24, 3, 42, {sx: 0.45, sy: 0.4, move: 'arc', lead: 0.6, dur: 1.0}),
    K(T('roof', 'sky'), 'prop:constel', 'EWS', -8, -18, 44, {move: 'dolly', lead: 0.2, dur: 1.0, push: 1.04}),
    K(T('roof', 'coming'), 'prop:constel', 'MS', -6, -16, 42, {move: 'dolly', lead: 0.3, dur: 0.6, push: 1.05})]},
  {name: 'pay', why: 'spring day: the line of farmers who laughed, coins in hand, push to Thales on "charges"', keys: [
    K(R.pay, ['mocker', 'farmer1', 'farmer3'], 'MS', 40, 6, 42, {arc: -10}),
    K(T('pay', 'coins'), ['mocker', 'farmer1'], 'MS', 40, 5, 40, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05}),
    K(T('pay', 'thales'), 'thales', 'MS', -14, 4, 38, {sx: 0.3, move: 'arc', lead: 0.3, dur: 0.7, push: 1.08})]},
  {name: 'rich', why: 'three chests of gold open in a row, push on "fortune"', keys: [
    K(R.rich, ['thales'], 'MS', -14, 8, 40, {push: 1.1})]},
  {name: 'end', why: 'night roof: back to the stars, feet on the money chest, smirk to camera on "liked"', keys: [
    K(R.end, ['thales'], 'MS', 22, 4, 34, {push: 1.05}),
    K(T('end', 'money'), 'thales', 'MS', 12, 4, 40, {move: 'arc', lead: 0.4, dur: 0.9, push: 1.05}),
    K(T('end', 'liked') - 0.3, 'thales', 'MCU', 4, 2, 38, {move: 'dolly', lead: 0.3, dur: 0.6, push: 1.06})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [];

// Reference pacing: slow, continuous drifts (never snaps). Stretch every in-take move to >= SLOW s and start it earlier
// so it still lands on its word; a move may not run into the next key's move.
const SLOW = 1.9;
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
