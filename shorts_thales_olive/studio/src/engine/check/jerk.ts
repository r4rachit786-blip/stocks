// camera smoothness metric: per take, p/fov jitter = high-frequency residual vs a 1 s moving average (units: cm, and 1/1000 fov)
import {camAt, CUTS} from '../camera/camera';
const N = 1924, P: number[][] = [], L: number[][] = [], F: number[] = [];
for (let f = 0; f < N; f++) { const c = camAt(f / 30); P.push([c.p.x, c.p.y, c.p.z]); L.push([c.l.x - c.p.x, c.l.y - c.p.y, c.l.z - c.p.z].map((v, _, a) => v / Math.hypot(...a))); F.push(c.fov); }
const cuts = [0, ...CUTS.map((t) => Math.round(t * 30)), N];
const acc = (A: number[][], f: number) => Math.hypot(...A[f].map((_, k) => A[f + 1][k] - 2 * A[f][k] + A[f - 1][k]));
let worst: [number, number][] = [], tot = 0, n = 0;
for (let i = 0; i + 1 < cuts.length; i++) for (let f = cuts[i] + 2; f < cuts[i + 1] - 2; f++) {
  const jp = Math.abs(acc(P, f + 1) - acc(P, f)) * 100, jl = Math.abs(acc(L, f + 1) - acc(L, f)) * 1000;  // change of acceleration (jerk)
  const j = jp + jl; tot += j; n++; worst.push([j, f]); }
worst.sort((a, b) => b[0] - a[0]);
console.log('mean jerk', (tot / n).toFixed(3), ' worst', worst.slice(0, 8).map(([j, f]) => `f${f}:${j.toFixed(1)}`).join(' '));
