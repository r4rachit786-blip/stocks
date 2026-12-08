// 02_thales staging: who / what is where per frame (identity timeline: old frame = real frame).
// One connected world (engine/kits/greek): grove (west) - Thales's house - the press lane - the agora (east).
import {TOTAL, shotAt, W, T, SHOT_REAL as R, cl, type V3} from '../../engine/core/clock';
import {autoGaze, pathAt, type Key} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
import type {GreekThings} from '../../engine/kits/greek/town';
import {PRESS_X, PRESS_Z, HOUSE, ROOF_Y, ROOF_SPOT, DOORSTEP} from '../../engine/kits/greek/greekData';
import {MOOD, WINTER} from './look';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: GreekThings; clock: number; nStoryCars: number};

const F = (s: number) => Math.round(s * 30);
const DZ = PRESS_Z + 1.4;   // where people stand in front of a press door
/** global frames when each press gets its THALES tag (press index -> real seconds) */
const TAG_T = () => [T('sundown', 'every'), T('deals', 'mind'), T('deals', 'press'), T('deals', 'next', 2), T('sundown', 'press'), T('sundown', 'town')];
let TAGS: number[] | null = null;
const tagsAt = (f: number) => (TAGS ??= TAG_T().map(F)).map((a) => f - a);
const walk = (keys: Key[], lf: number): V3 => { const [x, z] = pathAt(keys, lf); return [x, 0, z]; };

export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, n = s.name, P: PersonP[] = [];
  const th: GreekThings = {winter: WINTER(f), bloom: 0, olives: 0, tags: [], coins: [], chests: [], piles: [], stars: 0, constel: 0, lamps: MOOD(f) > 0.5 ? 1 : ['sundown', 'laugh', 'home'].includes(n) ? 0.6 : 0};
  const tagged = () => { th.tags = tagsAt(f); };
  const allTags = () => { th.tags = PRESS_X.map(() => 999); };
  const spring = () => { th.bloom = 1; th.olives = 1; };
  switch (n) {
    // 0.0 He rented every olive press in town, but there wasn't a single olive to press.
    case 'hook': {
      const x = PRESS_X[0];
      P.push({who: 'presser1', p: [x - 0.5, 0, DZ], ...seq(lf, [[0, 'idle', 'surprised'], [W('hook', 'press') - 4, 'present', 'happy'], [W('hook', 'but'), 'idle', 'grin']]), gaze: [x + 0.8, 0.95, DZ + 0.2]});
      P.push({who: 'thales', p: [x + 0.85, 0, DZ + 0.35], ...seq(lf, [[0, 'present', 'smug'], [W('hook', 'press') + 6, 'idle', 'smug']]), gaze: [x - 0.3, 1.0, DZ]});
      // the coins land in a bowl on a barrel between them, one by one up to "press"
      th.coins!.push({p: [x + 0.18, 0.92, DZ + 0.3], n: Math.round(cl(lf / W('hook', 'press')) * 12) + 1, spread: 0.11});
      break; }
    // 4.42 You see, it's the dead of winter, and every olive tree in Greece is bare.
    case 'yousee':
      P.push({who: 'farmer2', p: [-41.5, 0, 3.3], ...seq(lf, [[0, 'idle', 'sad'], [W('yousee', 'bare') - 6, 'shrug', 'worried']]), gaze: [-43.5, 3.2, 1.5]});
      P.push({who: 'farmer3', p: [-46, 0, 3.0], ...seq(lf, [[0, 'tired', 'tired'], [W('yousee', 'bare'), 'slump', 'sad']]), bg: true});
      break;
    // 8.16 And Thales is a philosopher, famous for one thing: being broke.
    case 'broke':
      P.push({who: 'thales', p: [DOORSTEP[0], 0, DOORSTEP[2] + 0.75], ...seq(lf, [[0, 'think', 'neutral'], [W('broke', 'famous'), 'idle', 'happy'], [W('broke', 'broke') - 3, 'shrug', 'fake']]), gaze: 'cam'});
      th.coins!.push({p: [DOORSTEP[0] + 0.9, 0.16, DOORSTEP[2] + 0.4], n: 1});
      break;
    // 11.46 So when he walks into town and starts handing out coins, everyone stops.
    case 'coins': {
      const stop = W('coins', 'stops'), hand = W('coins', 'handing');
      P.push({who: 'thales', p: walk([[0, 25.5, 3.0], [hand, 30.8, 2.0]], lf), ...seq(lf, [[0, 'walk', 'happy'], [hand, 'present', 'smug']]), gaze: [32.4, 1.1, 1.6]});
      P.push({who: 'farmer1', p: [32.3, 0, 1.4], basket: true, ...seq(lf, [[0, 'idle', 'neutral'], [hand + 6, 'present', 'surprised'], [stop, 'idle', 'shock']])});
      P.push({who: 'mocker', p: [36.8, 0, 3.6], ...seq(lf, [[0, 'walk', 'neutral'], [stop - 2, 'idle', 'surprised']]), gaze: [31, 1.1, 2]});
      P.push({who: 'farmer3', p: [32.4, 0, -3.4], ...seq(lf, [[0, 'idle', 'happy'], [stop, 'idle', 'shock']]), gaze: [31, 1.1, 2]});
      P.push({who: 'elder', p: [39.5, 0, 0.5], ...seq(lf, [[0, 'idle', 'neutral'], [stop + 2, 'lookSide', 'surprised']]), gaze: [31, 1.1, 2], bg: true});
      P.push({who: 'farmer2', p: [28.6, 0, -2.8], ...seq(lf, [[0, 'talk', 'happy'], [stop, 'idle', 'shock']]), gaze: [31, 1.1, 2], bg: true});
      th.coins!.push({p: [31.6, 0.02, 1.9], n: lf > hand + 8 ? 5 : 0, spread: 0.25});
      break; }
    // 15.34 The press owner can't believe it. "Money? For a press? In winter?"
    case 'owner': {
      const x = PRESS_X[1];
      P.push({who: 'presser2', p: [x - 0.4, 0, DZ], ...seq(lf, [[0, 'idle', 'surprised'], [W('owner', 'believe'), 'shrug', 'shock'], [W('owner', 'money'), 'talk', 'surprised'], [W('owner', 'winter'), 'point', 'shock']]),
        talk: lf >= W('owner', 'money'), gaze: [x + 0.9, 1.0, DZ + 0.4]});
      P.push({who: 'thales', p: [x + 0.95, 0, DZ + 0.45], ...seq(lf, [[0, 'present', 'smug'], [W('owner', 'winter'), 'idle', 'happy']]), gaze: [x - 0.4, 1.1, DZ]});
      th.coins!.push({p: [x + 0.3, 0.92, DZ + 0.3], n: 8, spread: 0.12});
      break; }
    // 18.74 He grabs the coins before Thales changes his mind. Then Thales walks to the next press. Then the next.
    case 'deals': {
      const grab = W('deals', 'grabs'), go = W('deals', 'then'), nx = F(T('deals', 'next') - R.deals), nx2 = F(T('deals', 'next', 2) - R.deals);
      P.push({who: 'presser2', p: [PRESS_X[1] - 0.4, 0, DZ], ...seq(lf, [[0, 'pull', 'grin'], [grab + 10, 'cross', 'smug']]), gaze: [PRESS_X[1] + 0.9, 1.0, DZ + 0.4]});
      P.push({who: 'thales', p: walk([[go, PRESS_X[1] + 0.95, DZ + 0.45], [nx + 4, PRESS_X[2] + 0.9, DZ + 0.5], [nx + 14, PRESS_X[2] + 0.9, DZ + 0.5], [nx2 + 4, PRESS_X[3] + 0.9, DZ + 0.5]], lf),
        ...seq(lf, [[0, 'idle', 'happy'], [go, 'walk', 'smug'], [nx + 4, 'present', 'smug'], [nx + 14, 'walk', 'smug'], [nx2 + 4, 'present', 'proud']])});
      P.push({who: 'elder', p: [PRESS_X[2] - 0.4, 0, DZ], ...seq(lf, [[0, 'idle', 'neutral'], [nx + 6, 'shrug', 'surprised']])});
      P.push({who: 'presser1', p: [PRESS_X[3] - 0.4, 0, DZ], ...seq(lf, [[0, 'idle', 'neutral'], [nx2 + 6, 'cheer', 'grin']])});
      th.coins!.push({p: [PRESS_X[1] + 0.3, 0.92, DZ + 0.3], n: lf < grab + 4 ? 8 : 0, spread: 0.12});
      tagged(); break; }
    // 24.76 By sundown, every press in town is his.
    case 'sundown':
      P.push({who: 'thales', p: [0, 0, 3.2], ...seq(lf, [[0, 'walk', 'smug'], [W('sundown', 'his') - 4, 'proud', 'proud']]), gaze: 'cam'});
      P.push({who: 'presser2', p: [PRESS_X[1] - 0.4, 0, DZ], act: 'cross', expr: 'smug', bg: true}, {who: 'presser1', p: [PRESS_X[3] - 0.4, 0, DZ], act: 'idle', expr: 'grin', bg: true});
      tagged(); break;
    // 27.2 And the whole town is laughing. "If philosophy's so useful, why are you so poor?"
    case 'laugh': {
      const at: V3 = [32.5, 1.1, 2.4], q = W('laugh', 'if');
      P.push({who: 'mocker', p: [33.6, 0, 1.0], ...seq(lf, [[0, 'cheer', 'grin'], [q, 'point', 'smug'], [W('laugh', 'poor') - 2, 'cheer', 'grin']]), talk: lf >= q, gaze: at});
      P.push({who: 'farmer1', p: [35.2, 0, 0.0], ...seq(lf, [[0, 'bounce', 'grin'], [q + 20, 'cheer', 'grin']]), gaze: at});
      P.push({who: 'farmer3', p: [31.6, 0, -0.6], ...seq(lf, [[0, 'cheer', 'grin'], [q + 8, 'bounce', 'grin']]), gaze: at});
      P.push({who: 'farmer2', p: [36.6, 0, 1.4], ...seq(lf, [[0, 'bounce', 'grin']]), gaze: at});
      P.push({who: 'presser2', p: [30.0, 0, 0.6], ...seq(lf, [[0, 'cross', 'smug'], [q + 30, 'bounce', 'grin']]), gaze: at, bg: true});
      P.push({who: 'elder', p: [38.2, 0, -0.4], act: 'bounce', expr: 'grin', gaze: at, bg: true});
      P.push({who: 'thales', p: [32.3, 0, 3.6], ...seq(lf, [[0, 'idle', 'neutral']]), gaze: [33.6, 1.2, 1.0]});
      break; }
    // 31.48 But Thales just smiles and goes home.
    case 'home': {
      const sm = W('home', 'smiles'), go = W('home', 'goes');
      P.push({who: 'thales', p: walk([[go, 32.3, 3.6], [go + 20, 31.0, 2.2], [go + 70, 24.0, 2.0]], lf), ...seq(lf, [[0, 'idle', 'neutral'], [sm, 'wink', 'smug'], [go, 'walk', 'happy']]), gaze: lf < go ? 'cam' : undefined});
      P.push({who: 'mocker', p: [33.6, 0, 1.0], act: 'cheer', expr: 'grin', bg: true}, {who: 'farmer1', p: [35.2, 0, 0.0], act: 'bounce', expr: 'grin', bg: true});
      break; }
    // 33.52 Then spring comes, and every tree explodes with olives.
    case 'spring': {
      const ex = F(T('spring', 'explodes') - R.spring), ol = F(T('spring', 'olives') - R.spring);
      th.bloom = cl((lf - (W('spring', 'spring') - 6)) / (ex + 8 - W('spring', 'spring'))) * 0.25 + cl((lf - ex + 2) / 14) * 0.75;
      th.olives = cl((lf - ol + 4) / 16);
      P.push({who: 'farmer2', p: [-41.5, 0, 3.3], ...seq(lf, [[0, 'idle', 'neutral'], [ex, 'eureka', 'shock'], [ol, 'cheer', 'grin']]), gaze: [-43.5, 3.2, 1.5]});
      break; }
    // 36.58 Every farmer grabs his baskets and runs for the presses.
    case 'rush': {
      spring(); tagged();
      const rn = W('rush', 'runs'); const run = (x0: number, z: number, d: number): V3 => walk([[rn + d, x0 + 4, z], [rn + d + 70, x0 + 21, z]], lf);
      P.push({who: 'farmer1', p: run(-19, 3.0, 0), basket: true, ...seq(lf, [[0, 'idle', 'happy'], [rn, 'walk', 'grin']]), pace: 1.6});
      P.push({who: 'farmer2', p: run(-21, 4.6, 4), basket: true, ...seq(lf, [[0, 'idle', 'happy'], [rn + 4, 'walk', 'grin']]), pace: 1.6});
      P.push({who: 'farmer3', p: run(-23, 2.0, 8), basket: true, ...seq(lf, [[0, 'idle', 'happy'], [rn + 8, 'walk', 'happy']]), pace: 1.6});
      P.push({who: 'mocker', p: run(-25, 3.8, 12), basket: true, ...seq(lf, [[0, 'idle', 'grin'], [rn + 12, 'walk', 'grin']]), pace: 1.6});
      P.push({who: 'elder', p: run(-27, 2.6, 16), basket: true, ...seq(lf, [[0, 'idle', 'happy'], [rn + 16, 'walk', 'happy']]), pace: 1.4, bg: true});
      break; }
    // 39.66 But every single press has the same name on the door.
    case 'sign': {
      spring(); allTags();
      const shock = W('sign', 'name');
      const who: [PersonP['who'], number, number][] = [['farmer1', -2.2, 1.6], ['farmer2', 0.4, 2.4], ['farmer3', -4.4, 2.2], ['mocker', 2.4, 1.4], ['elder', -6.6, 2.0]];
      who.forEach(([w, x, z], i) => P.push({who: w, p: [x, 0, z], basket: true, ...seq(lf, [[0, 'walk', 'happy'], [8 + i * 3, 'idle', 'surprised'], [shock + i * 2, 'slump', 'shock']]), gaze: [x * 0.5, 3.0, PRESS_Z], bg: i > 2}));
      break; }
    // 42.42 Thales.  (hard cut: Thales leaning in the last press door, smug)
    case 'name':
      spring(); allTags();
      P.push({who: 'thales', p: [PRESS_X[5] - 1.1, 0, DZ - 0.2], ...seq(lf, [[0, 'cross', 'smug'], [8, 'wink', 'smug']]), gaze: 'cam'});
      break;
    // 43.16 Because all winter, while they laughed, he was up on his roof, reading the sky. And the sky said the olives are coming.
    case 'roof': {
      const sky = W('roof', 'sky'), said = W('roof', 'said'), coming = F(T('roof', 'coming') - R.roof);
      th.stars = cl((lf - W('roof', 'roof') + 10) / 20); th.constel = cl((lf - said) / (coming + 12 - said));
      const at: V3 = [ROOF_SPOT[0], ROOF_Y + 1.6, ROOF_SPOT[2]];
      P.push({who: 'mocker', p: [HOUSE.x + 3.6, 0, 4.4], ...seq(lf, [[0, 'point', 'grin'], [20, 'bounce', 'grin']]), gaze: at});
      P.push({who: 'farmer1', p: [HOUSE.x + 5.2, 0, 3.6], act: 'cheer', expr: 'grin', gaze: at});
      P.push({who: 'farmer3', p: [HOUSE.x + 2.0, 0, 5.0], act: 'bounce', expr: 'grin', gaze: at});
      P.push({who: 'thales', p: ROOF_SPOT, ...seq(lf, [[0, 'think', 'neutral'], [sky, 'point', 'happy'], [coming, 'eureka', 'grin']]), pointUp: lf >= sky, gaze: [ROOF_SPOT[0] + 1, ROOF_Y + 30, ROOF_SPOT[2] - 40]});
      break; }
    // 48.98 Now every farmer who laughed is standing in his line, coins in hand, and Thales charges whatever he wants.
    case 'pay': {
      spring(); allTags();
      const x = PRESS_X[2], ch = W('pay', 'charges');
      P.push({who: 'thales', p: [x + 0.9, 0.0, DZ - 0.1], ...seq(lf, [[0, 'idle', 'smug'], [ch, 'present', 'smug'], [ch + 24, 'cross', 'smug']]), gaze: [x + 2.5, 1.2, DZ + 1.4]});
      const line: PersonP['who'][] = ['mocker', 'farmer1', 'farmer3', 'farmer2', 'elder', 'presser2'];
      line.forEach((w, i) => P.push({who: w, p: [x + 2.4 + i * 1.25, 0, DZ + 1.3 + i * 0.12], basket: i > 0, ...seq(lf, [[0, 'tired', i === 0 ? 'worried' : 'sad'], [ch + 6, i === 0 ? 'shrug' : 'slump', i === 0 ? 'shock' : 'tired']]),
        gaze: i === 0 ? [x + 0.9, 1.2, DZ] : [x + 0.9, 1.4, DZ], bg: i > 3}));
      th.coins!.push({p: [x + 1.55, 0.93, DZ + 0.9], n: 6, spread: 0.09}, {p: [x + 0.9, 0.0, DZ + 0.75], n: Math.round(cl(lf / 140) * 16) + 4, spread: 0.25});
      th.chests!.push({p: [x + 0.2, 0, DZ - 0.5], open: 1, fill: cl(0.3 + lf / 160)});
      break; }
    // 54.86 He makes a fortune in one season.
    case 'rich': {
      spring();
      const fo = W('rich', 'fortune');
      P.push({who: 'thales', p: [HOUSE.x + 2.6, 0, HOUSE.z + HOUSE.d / 2 + 1.4], ...seq(lf, [[0, 'idle', 'happy'], [fo, 'present', 'proud']]), gaze: [HOUSE.x + 0.8, 0.6, HOUSE.z + HOUSE.d / 2 + 1.0]});
      for (let i = 0; i < 3; i++) th.chests!.push({p: [HOUSE.x - 0.2 + i * 1.05, 0, HOUSE.z + HOUSE.d / 2 + 1.1 - i * 0.1], ry: -0.15 + i * 0.15, open: cl((lf - i * 5) / 10), fill: 1});
      break; }
    // 56.38 Then he goes straight back to staring at the stars. He never wanted the money. He just wanted to prove ... any time he liked.
    case 'end': {
      spring(); th.stars = 1; th.constel = 1;
      const mo = W('end', 'money'), li = W('end', 'liked');
      P.push({who: 'thales', p: [ROOF_SPOT[0], ROOF_Y + 0.42, ROOF_SPOT[2]], sit: true, ...seq(lf, [[0, 'think', 'happy'], [mo, 'idle', 'closed'], [li - 10, 'wink', 'smug']]),
        gaze: lf < li - 10 ? [ROOF_SPOT[0] + 1, ROOF_Y + 30, ROOF_SPOT[2] - 40] : 'cam'});
      th.chests!.push({p: [ROOF_SPOT[0] + 0.05, ROOF_Y, ROOF_SPOT[2] + 0.95], ry: 0.2, open: 0.25, fill: 1, s: 0.8});
      break; }
  }
  autoGaze(P, []);
  return {people: P, carts: [], extra: [], cars: [], meters: [], things: th, clock: 0, nStoryCars: 0};
}
