import {TAKES} from '@story/takes';
const out: string[] = [];
TAKES.forEach((t, ti) => t.keys.forEach((k, j) => { const nx = t.keys[j + 1]?.at ?? TAKES[ti + 1]?.keys[0].at ?? k.at + 2; out.push(`${t.name}${j}:${Math.round(((k.at + Math.min(nx, k.at + 3)) / 2 + 0.2) * 30)}`); }));
console.log('KEYS ' + out.join(' '));
