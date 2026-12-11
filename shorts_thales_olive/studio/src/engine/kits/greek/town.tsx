// ENGINE kit greek: an Ionian olive town in the studio's toon look (lookToon + harmonised vertex colours, ink pass outlines).
// Static geometry is merged into one mesh per material and built once (same Build pattern as kits/downtown).
// Animated parts read a per-frame `GreekThings` from the story's stage: season (bare -> laden trees), THALES tags popping on the
// press doors, coins, chests, olive piles, stars + the olive-branch constellation, the sky (day / sundown / night by tod + mood).
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {mergeGeometries, mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {lookColor, lookToon, lookHex, type Tod} from '../../look/look';
import {pop, cl, type V3} from '../../core/clock';
import {dress, scatter, CLUMP, ROCK, LANTERNS, WINDOWS, PLACED} from './dress';
import {useLib, pbr, SkyLight, PropLayer, type Lib} from './assets';
import {ArtLayer, ArtProps, artSky} from './art';
import {PRESS_X, PRESS_Z, PRESS_W, PRESS_D, PRESS_H, DOOR_W, DOOR_H, NEAR_Z, HOUSE, ROOF_SPOT, STALLS, FOUNTAIN, STOA_Z, TREES, tagOf, GREEK_LAMPS, ART_ON, FAC_W, FAC_H} from './greekData';

const INK = '#241726', FONT = '"Archivo Black", Impact, sans-serif';
const cv = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (c: HTMLCanvasElement, rep = false) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const R = (s: number) => () => ((s = (s * 16807 + 11) % 2147483647) / 2147483647);
const toon = lookToon;

// ---------------- per-frame story state ----------------
export type Coins = {p: V3; n: number; t?: number; spread?: number};
export type Chest = {p: V3; ry?: number; open?: number; fill?: number; s?: number};
export type GreekThings = {
  winter?: number;            // 0 = spring colour, 1 = winter (bare trees, brown hills, grey-blue light)
  bloom?: number;             // 0..1 trees burst into leaf (staggered per tree)
  olives?: number;            // 0..1 olives appear on the leafy trees
  tags?: number[];            // per press: frames since its THALES tag popped (< 0 = no tag yet)
  coins?: Coins[];            // coin stacks / handfuls
  chests?: Chest[];
  piles?: {p: V3; s: number}[];   // olive heaps / full baskets on the ground
  stars?: number;             // 0..1 star field
  constel?: number;           // 0..1 olive-branch constellation draws in
  lamps?: number;             // 0..1 oil lamps lit
  table?: undefined; horse?: undefined;   // (downtown-kit fields the generic logic checker reads; unused here)
};

// ---------------- geometry builder ----------------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), SPH = new THREE.SphereGeometry(1, 14, 10), TAPER = new THREE.CylinderGeometry(0.6, 1, 1, 12);
const BLOB = new THREE.IcosahedronGeometry(1, 2), PRISM = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -0.5); return g; })();
function fin(g: THREE.BufferGeometry, col: string, mat: THREE.Matrix4, uvScale = 1) {
  const c = (g.index ? g.toNonIndexed() : g.clone()); c.applyMatrix4(mat);
  const n = c.attributes.position.count, P = c.attributes.position, N = c.attributes.normal, colA = new Float32Array(n * 3); _c.copy(lookColor(col));
  for (let i = 0; i < n; i++) colA.set([_c.r, _c.g, _c.b], i * 3);
  c.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  const uv = c.attributes.uv as THREE.BufferAttribute;
  if (uv) for (let i = 0; i < n; i++) { const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (ny > 0.7) uv.setXY(i, x / uvScale, z / uvScale); else if (nx > 0.7) uv.setXY(i, z / uvScale, y / uvScale); else uv.setXY(i, x / uvScale, y / uvScale); }
  for (const k of Object.keys(c.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) c.deleteAttribute(k);
  return c;
}
class Build {
  B: Record<string, THREE.BufferGeometry[]> = {}; base = new THREE.Matrix4(); models = false;   // models: the buildings come as generated 3D models
  at(p: V3, s: V3, r: V3 = [0, 0, 0]) { _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...s)); return this.base.clone().multiply(_m); }
  add(k: string, g: THREE.BufferGeometry, col: string, p: V3, s: V3, r?: V3, uvs = 1) { (this.B[k] ??= []).push(fin(g, col, this.at(p, s, r), uvs)); }
  box(k: string, col: string, p: V3, s: V3, r?: V3, uvs = 1) { this.add(k, BOX, col, p, s, r, uvs); }
}

// ---------------- painted textures ----------------
function paintStucco() { const N = 256, c = cv(N, N), g = c.getContext('2d')!, r = R(3); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,96,80,${0.02 + r() * 0.05})`; g.beginPath(); g.arc(r() * N, r() * N, 2 + r() * 14, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(80,60,50,.18)'; g.lineWidth = 1.2; g.beginPath(); let x = r() * N, y = r() * N; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
  return tex(c, true); }
function paintTiles() { const N = 256, c = cv(N, N), g = c.getContext('2d')!, r = R(9); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  for (let row = 0; row < 8; row++) for (let k = 0; k < 9; k++) { const x = k * 32 - (row % 2) * 16, y = row * 32; g.fillStyle = `rgba(110,40,20,${0.08 + r() * 0.14})`; g.beginPath(); g.ellipse(x + 16, y + 18, 15, 16, 0, Math.PI, 0); g.fill();
    g.strokeStyle = 'rgba(60,20,12,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(x + 16, y + 30, 15, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  return tex(c, true); }
function paintPaving() { const N = 256, c = cv(N, N), g = c.getContext('2d')!, r = R(17); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  for (let row = 0; row < 6; row++) { let x = -r() * 40; const h = 256 / 6; while (x < N) { const w = 34 + r() * 40; g.fillStyle = `rgba(${150 + r() * 40},${120 + r() * 30},${100 + r() * 20},${0.12 + r() * 0.12})`; g.fillRect(x + 2, row * h + 2, w - 4, h - 4);
    g.strokeStyle = 'rgba(60,40,36,.35)'; g.lineWidth = 2.5; g.strokeRect(x + 2, row * h + 2, w - 4, h - 4); x += w; } }
  return tex(c, true); }
function paintDirt() { const N = 256, c = cv(N, N), g = c.getContext('2d')!, r = R(23); g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${40 + r() * 30},${0.04 + r() * 0.1})`; g.beginPath(); g.ellipse(r() * N, r() * N, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); g.fill(); }
  return tex(c, true); }
function paintWood() { const c = cv(128, 256), g = c.getContext('2d')!, r = R(5); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 256);
  for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(80,40,20,${0.05 + r() * 0.12})`; g.fillRect(k * 32, 0, 32, 256); g.strokeStyle = 'rgba(40,20,12,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, 256); g.stroke();
    for (let l = 0; l < 6; l++) { g.strokeStyle = 'rgba(60,30,16,.18)'; g.lineWidth = 1.5; g.beginPath(); const x = k * 32 + 4 + r() * 24; g.moveTo(x, 0); g.bezierCurveTo(x + 6, 80, x - 6, 160, x + 3, 256); g.stroke(); } }
  return tex(c, true); }
function paintWeave() { const c = cv(128, 128), g = c.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) for (let x = 0; x < 128; x += 16) { g.fillStyle = 'rgba(90,50,20,.28)'; g.fillRect(x + ((y / 8) % 2) * 8, y, 8, 8); }
  g.strokeStyle = 'rgba(60,30,10,.5)'; g.lineWidth = 1.5; for (let y = 0; y < 128; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } return tex(c, true); }
function paintCanvas() { const c = cv(128, 128), g = c.getContext('2d')!, r = R(31); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) { g.fillStyle = `rgba(80,60,40,${0.04 + r() * 0.05})`; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1); }
  for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(60,40,30,.16)'; g.lineWidth = 3; g.beginPath(); const x = r() * 128; g.moveTo(x, 0); g.quadraticCurveTo(x + 10, 64, x - 4, 128); g.stroke(); } return tex(c, true); }
function paintCrate() { const c = cv(128, 128), g = c.getContext('2d')!, r = R(8); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(90,50,20,${0.05 + r() * 0.12})`; g.fillRect(0, k * 32, 128, 32); g.strokeStyle = 'rgba(40,20,10,.7)'; g.lineWidth = 3; g.strokeRect(0, k * 32, 128, 32); }
  g.lineWidth = 9; g.strokeStyle = 'rgba(60,30,14,.55)'; g.strokeRect(4, 4, 120, 120); g.beginPath(); g.moveTo(8, 8); g.lineTo(120, 120); g.stroke();
  g.fillStyle = 'rgba(40,30,30,.8)'; for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } return tex(c, true); }
function paintCourse() { const c = cv(256, 128), g = c.getContext('2d')!, r = R(13); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128);
  for (let row = 0; row < 3; row++) { let x = -r() * 30; while (x < 256) { const w = 30 + r() * 40; g.fillStyle = `rgba(${120 + r() * 50},${100 + r() * 40},${80 + r() * 30},${0.15 + r() * 0.2})`;
    g.beginPath(); g.roundRect(x + 2, row * 43 + 2, w - 4, 39, 8); g.fill(); g.strokeStyle = 'rgba(50,40,36,.55)'; g.lineWidth = 3; g.stroke(); x += w; } } return tex(c, true); }
function paintInterior(i: number) { const c = cv(256, 368), g = c.getContext('2d')!, r = R(50 + i);
  const gr = g.createRadialGradient(128, 150, 10, 128, 180, 260); gr.addColorStop(0, '#3a2a20'); gr.addColorStop(0.55, '#1e1610'); gr.addColorStop(1, '#0c0806'); g.fillStyle = gr; g.fillRect(0, 0, 256, 368);
  g.fillStyle = '#2a1c14'; g.fillRect(0, 300, 256, 68);   // floor
  g.fillStyle = '#140c08'; g.fillRect(20, 60, 16, 260); g.fillRect(10, 90, 236, 14);   // press beam + post
  g.fillStyle = '#3a342c'; g.beginPath(); g.ellipse(150, 300, 70, 22, 0, 0, 7); g.fill(); g.fillStyle = '#2a2620'; g.fillRect(80, 270, 140, 30);   // press basin
  for (let k = 0; k < 5; k++) { const x = 40 + k * 44 + r() * 8, h = 50 + r() * 30; g.fillStyle = ['#2e1e16', '#36241a', '#281a12'][k % 3]; g.beginPath(); g.ellipse(x, 300 - h / 2 - 20, 16, h / 2, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,220,160,.05)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(120, 0); g.lineTo(230, 368); g.lineTo(150, 368); g.closePath(); g.fill();   // light shaft
  return tex(c); }
function paintRug() { const c = cv(512, 352), g = c.getContext('2d')!; g.fillStyle = '#8a2a2a'; g.fillRect(0, 0, 512, 352); g.fillStyle = '#2a3a6a'; g.fillRect(36, 36, 440, 280);
  g.fillStyle = '#c8432a'; g.fillRect(70, 70, 372, 212); g.strokeStyle = '#e8c070'; g.lineWidth = 6;
  const meander = (x0: number, y0: number, len: number, vert: boolean) => { g.beginPath(); for (let k = 0; k < len / 24; k++) { const o = k * 24; const P = (a: number, b: number) => vert ? g.lineTo(x0 + b, y0 + o + a) : g.lineTo(x0 + o + a, y0 + b);
    if (k === 0) g.moveTo(vert ? x0 : x0 + o, vert ? y0 + o : y0); P(0, 0); P(0, -14); P(16, -14); P(16, -6); P(8, -6); P(8, 0); P(24, 0); } g.stroke(); };
  meander(18, 28, 480, false); meander(18, 338, 480, false);
  g.fillStyle = '#e8c070'; g.beginPath(); g.ellipse(256, 176, 90, 60, 0, 0, 7); g.fill(); g.fillStyle = '#2a3a6a'; g.beginPath(); g.ellipse(256, 176, 60, 38, 0, 0, 7); g.fill();
  for (let k = 0; k < 8; k++) { g.fillStyle = '#e8c070'; g.beginPath(); g.arc(256 + Math.cos(k * 0.785) * 120, 176 + Math.sin(k * 0.785) * 80, 10, 0, 7); g.fill(); }
  g.lineWidth = 8; g.strokeStyle = '#241726'; g.strokeRect(4, 4, 504, 344); return tex(c); }
/** the THALES name plank painted on the press doors */
function paintTag() { const c = cv(1024, 320), g = c.getContext('2d')!;
  g.fillStyle = '#16204a'; g.fillRect(0, 0, 1024, 320);   // deep navy plank: the one dark, saturated shape in a warm street
  g.lineWidth = 22; g.strokeStyle = '#ffc93a'; g.strokeRect(24, 24, 976, 272); g.lineWidth = 12; g.strokeStyle = INK; g.strokeRect(6, 6, 1012, 308);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 190px ${FONT}`; g.lineJoin = 'round';
  g.lineWidth = 26; g.strokeStyle = INK; g.strokeText('THALES', 512, 168); g.fillStyle = '#ffffff'; g.fillText('THALES', 512, 168);
  return tex(c); }
function paintSign(kind: number) { const c = cv(256, 128), g = c.getContext('2d')!; g.fillStyle = '#e8d2a8'; g.fillRect(0, 0, 256, 128); g.lineWidth = 8; g.strokeStyle = INK; g.strokeRect(4, 4, 248, 120);
  // painted amphora + olive sprig pictogram (a press house sign without words)
  g.fillStyle = ['#c8602e', '#2f6f86', '#7aa04a', '#e8b040', '#8a3a5a', '#5b7fb5'][kind % 6]; g.beginPath(); g.ellipse(90, 70, 26, 34, 0, 0, 7); g.fill(); g.fillRect(80, 20, 20, 22); g.lineWidth = 4; g.strokeStyle = INK; g.beginPath(); g.ellipse(90, 70, 26, 34, 0, 0, 7); g.stroke();
  g.strokeStyle = '#4a6a2a'; g.lineWidth = 6; g.beginPath(); g.moveTo(140, 90); g.quadraticCurveTo(180, 50, 220, 40); g.stroke();
  for (let k = 0; k < 4; k++) { g.fillStyle = '#6a8a3a'; g.beginPath(); g.ellipse(155 + k * 18, 70 - k * 8, 12, 5, -0.6, 0, 7); g.fill(); g.fillStyle = '#3a2a4a'; g.beginPath(); g.arc(160 + k * 18, 84 - k * 8, 5, 0, 7); g.fill(); }
  return tex(c); }

// ---------------- static town ----------------
function pressHouse(b: Build, x: number, i: number) {
  const z = PRESS_Z, w = PRESS_W, d = PRESS_D, h = PRESS_H + (i % 2) * 0.35, wall = ['#e3cdb0', '#dcbfa4', '#cdd6cb', '#e6dcc6', '#dcc3b4', '#c8d3d8'][i % 6], acc = ['#8a5a44', '#5a6a70', '#8a7248', '#5a6a48', '#6a4a4e', '#8a5a44'][i % 6], roofC = ['#c4643a', '#b8532f', '#d27a48', '#a84a2e', '#c97a46', '#bf5a34'][i % 6];
  if (ART_ON && b.models) return;   // the whole press house is a generated 3D model (art.tsx)
  if (ART_ON) { const H = 4.45;   // painted facade card in front; the 3D box only gives the side walls and the roof volume
    b.box('stucco', ['#f1dfb6', '#bfdcee', '#f2bb42'][i % 3], [x, H / 2, z - d / 2 - 0.04], [w, H, d], undefined, 2);   // side walls in the plaster colour of that painted front b.add('tile', PRISM, roofC, [x, H, z - d / 2], [w + 0.4, 1.0, d + 0.3], [0, Math.PI / 2, 0], 1);
  } else {
  b.box('stucco', wall, [x, h / 2, z - d / 2], [w, h, d], undefined, 2);
  b.box('paint', acc, [x, 0.5, z + 0.03], [w + 0.02, 1.0, 0.06]); b.box('stone', '#efe6d2', [x, 1.03, z + 0.05], [w + 0.06, 0.08, 0.1], undefined, 1.2);   // painted dado band + stone cap
  for (const s of [-1, 1]) b.box('stone', '#efe6d2', [x + s * (w / 2), h / 2, z + 0.06], [0.34, h, 0.16], undefined, 1.4);   // corner quoin posts
  b.box('paint', acc, [x, h - 0.3, z + 0.045], [w, 0.28, 0.05]); for (let m = -2; m <= 2; m++) b.box('paint', '#f6ecd4', [x + m * 0.9, h - 0.3, z + 0.08], [0.34, 0.12, 0.04]);   // frieze under the eave
  b.add('tile', PRISM, roofC, [x, h, z - d / 2], [w + 0.5, 1.2, d + 0.5], [0, Math.PI / 2, 0], 1);   // pitched roof (ridge along z)
  b.box('tile', '#b85a32', [x, h + 0.05, z + 0.25], [w + 0.5, 0.12, 0.5]);
  // door: dark opening, wooden frame + leaf half open, lintel
  b.box('col', '#3a2622', [x, DOOR_H / 2, z + 0.01], [DOOR_W, DOOR_H, 0.06]);
  for (const s of [-1, 1]) b.box('wood', '#8a5a32', [x + s * (DOOR_W / 2 + 0.1), DOOR_H / 2, z + 0.08], [0.2, DOOR_H + 0.1, 0.18]);
  b.box('wood', '#7a4a2a', [x, DOOR_H + 0.12, z + 0.1], [DOOR_W + 0.6, 0.24, 0.22]);
  b.box('door', '#c8b8a0', [x - DOOR_W / 2 + 0.05, DOOR_H / 2, z + 0.42], [0.1, DOOR_H - 0.1, 0.78], [0, 0.1, 0]);
  // small window + shutters
  const wx = x + (i % 2 ? -1.6 : 1.6);
  b.box('glass', '#050505', [wx, 1.75, z + 0.01], [0.7, 0.8, 0.05]);
  b.box('stone', '#efe6d2', [wx, 1.28, z + 0.08], [0.95, 0.1, 0.2], undefined, 1.2); b.box('wood', '#8a5a32', [wx, 2.2, z + 0.06], [0.95, 0.08, 0.1]);   // sill + lintel
  for (const s of [-1, 1]) b.box('paint', ['#5a6a70', '#8a5a44', '#5a6a48', '#8a7248', '#6a4a4e', '#5a6a70'][(i + (s > 0 ? 2 : 0)) % 6], [wx + s * 0.55, 1.75, z + 0.06], [0.36, 0.9, 0.06]);   // painted shutters
  }
  if (ART_ON) return;
  // the HERO: a Greek olive mill (trapetum) out front: stone basin + olive paste + central post + arm + two millstones + handle + spout into a jar
  const px = x + 2.55, pz = z + 2.0, sg = 1, keep = b.base.clone();
  b.base = keep.clone().multiply(new THREE.Matrix4().makeTranslation(px, 0, pz)).multiply(new THREE.Matrix4().makeScale(0.88, 0.88, 0.88)).multiply(new THREE.Matrix4().makeTranslation(-px, 0, -pz));
  b.add('stone', CYL, '#e2d8c6', [px, 0.2, pz], [1.12, 0.4, 1.12]); b.add('stone', CYL, '#cfc4b0', [px, 0.1, pz], [1.22, 0.2, 1.22]);   // basin + plinth
  b.add('stone', CYL, '#f0e8d8', [px, 0.46, pz], [1.04, 0.08, 1.04]); b.add('col', CYL, '#4e3a2c', [px, 0.45, pz], [0.84, 0.1, 0.84]);   // lip + olive paste
  for (let k = 0; k < 26; k++) { const a2 = k * 2.4, rr = 0.2 + ((k * 37) % 55) / 100; b.add('col', SPH, ['#3e2a4a', '#4a3258', '#33422a', '#5a4468'][k % 4], [px + Math.cos(a2) * rr, 0.53, pz + Math.sin(a2) * rr], [0.075, 0.06, 0.075]); }   // whole olives in the paste
  b.add('stone', CYL, '#b9ae9a', [px, 0.62, pz], [0.2, 0.34, 0.2]); b.add('wood', CYL, '#7a4a2a', [px, 1.35, pz], [0.1, 1.5, 0.1]);   // columella + post
  b.add('stone', CYL, '#a89e8c', [px, 2.08, pz], [0.16, 0.08, 0.16]);
  b.box('wood', '#8a5a32', [px + sg * 0.5, 0.92, pz], [2.4, 0.13, 0.17]);   // arm through the post
  for (const m of [-0.36, 0.4]) { b.add('stone', CYL, '#c9bfab', [px + m, 0.88, pz], [0.44, 0.3, 0.44], [0, 0, Math.PI / 2]); b.add('wood', CYL, '#6a3e22', [px + m, 0.88, pz], [0.09, 0.4, 0.09], [0, 0, Math.PI / 2]); }   // millstones
  b.box('wood', '#8a5a32', [px + sg * 1.65, 1.0, pz + 0.05], [0.14, 0.14, 1.0]); b.box('wood', '#8a5a32', [px + sg * 1.65, 1.0, pz - 0.5], [0.4, 0.16, 0.14]);   // push handle + crossbar
  b.box('stone', '#d8cdb8', [px, 0.28, pz + 1.12], [0.3, 0.16, 0.5]); b.add('col', CYL, '#b8683a', [px, 0.16, pz + 1.55], [0.3, 0.32, 0.3]); b.add('col', CYL, '#c8783e', [px, 0.34, pz + 1.55], [0.2, 0.06, 0.2]);   // spout + clay jar
  b.add('col', SPH, '#d6b341', [px, 0.37, pz + 1.55], [0.17, 0.03, 0.17]);   // golden oil
  b.base = keep;
}
function house(b: Build) {
  const {x, z, w, d, h} = HOUSE;
  if (ART_ON) { if (!b.models) b.box('stucco', '#f6ecd6', [x, h / 2, z], [w, h, d], undefined, 2); b.box('rooftile', '#ffffff', [x, h + 0.06, z], [w + 0.2, 0.12, d + 0.2], undefined, 1.6);
    for (const [px, pz, sx, sz] of [[0, d / 2, w + 0.2, 0.2], [0, -d / 2, w + 0.2, 0.2], [w / 2, 0, 0.2, d + 0.2], [-w / 2, 0, 0.2, d + 0.2]] as [number, number, number, number][]) b.box('parapet', '#f1e4c8', [x + px, h + 0.35, z + pz], [sx, 0.5, sz], undefined, 1.1);
    return; }
  b.box('stucco', '#f4ecdc', [x, h / 2, z], [w, h, d], undefined, 2);
  b.box('pave', '#a89c88', [x, h + 0.18, z], [w + 0.2, 0.12, d + 0.2], undefined, 3);                // flat roof slab
  for (const [px, pz, sx, sz] of [[0, d / 2, w + 0.2, 0.2], [0, -d / 2, w + 0.2, 0.2], [w / 2, 0, 0.2, d + 0.2], [-w / 2, 0, 0.2, d + 0.2]] as [number, number, number, number][])
    b.box(ART_ON ? 'parapet' : 'stucco', '#efe4d0', [x + px, h + 0.45, z + pz], [sx, 0.55, sz], undefined, ART_ON ? 1.1 : 2);   // parapet (ART: painted stone)
  b.box('col', '#3a2622', [x + 0.8, 1.1, z + d / 2 + 0.01], [1.3, 2.2, 0.06]);
  b.box('shutter', '#8fc4d0', [x + 0.8, 1.1, z + d / 2 + 0.05], [1.15, 2.05, 0.06]);
  b.box('wood', '#7a4a2a', [x + 0.8, 2.3, z + d / 2 + 0.1], [1.8, 0.2, 0.2]);
  b.box('col', '#c9b28e', [x + 0.8, 0.07, z + d / 2 + 0.45], [1.8, 0.14, 0.8]);           // doorstep
  b.box('col', '#2a2430', [x - 1.6, 1.8, z + d / 2 + 0.01], [0.7, 0.8, 0.05]);
  // ladder to the roof
  for (const s of [-0.25, 0.25]) b.box('wood', '#8a5a32', [x + w / 2 + 0.25, (h + 0.9) / 2, z + 1.2 + s], [0.08, h + 0.9, 0.08], [0, 0, -0.12]);
  for (let k = 0; k < 8; k++) b.box('wood', '#8a5a32', [x + w / 2 + 0.25 + 0.05 - k * 0.055, 0.35 + k * 0.45, z + 1.2], [0.06, 0.06, 0.55]);
  // roof furniture: stool, scroll basket, a small table with a bronze bowl + scrolls (the stargazer's corner)
  const [rx, ry, rz] = ROOF_SPOT;
  b.box('wood', '#8a5a32', [rx + 0.95, ry + 0.36, rz + 0.2], [0.7, 0.06, 0.5]); for (const [a, c] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) b.box('wood', '#6a3a22', [rx + 0.95 + a, ry + 0.17, rz + 0.2 + c], [0.05, 0.34, 0.05]);
  b.add('col', CYL, '#e8dcc0', [rx + 0.85, ry + 0.43, rz + 0.15], [0.05, 0.42, 0.05], [0, 0, Math.PI / 2]); b.add('col', CYL, '#e8dcc0', [rx + 1.05, ry + 0.43, rz + 0.3], [0.05, 0.36, 0.05], [0, 0.4, Math.PI / 2]);
  b.add('col', SPH, '#c8932a', [rx + 1.15, ry + 0.43, rz + 0.05], [0.12, 0.06, 0.12]);
  // potted plants on the doorstep
  for (const s of [-1, 1]) { b.add('col', CYL, '#9a5a3e', [x + 0.8 + s * 1.2, 0.3, z + d / 2 + 0.4], [0.22, 0.6, 0.22]); b.add('leaf', BLOB, '#4e5e40', [x + 0.8 + s * 1.2, 0.8, z + d / 2 + 0.4], [0.32, 0.36, 0.32]); }
}
function agora(b: Build) {
  if (ART_ON) return;
  // stoa colonnade at the back
  for (let x = 23; x <= 47; x += 2.4) { b.add('stucco', CYL, '#f2ead8', [x, 2.2, STOA_Z], [0.28, 4.4, 0.28]); b.box('stucco', '#ece2ce', [x, 0.12, STOA_Z], [0.75, 0.24, 0.75]); b.box('stucco', '#ece2ce', [x, 4.45, STOA_Z], [0.7, 0.2, 0.7]); }
  b.box('stucco', '#efe6d2', [35, 4.85, STOA_Z - 1.2], [26, 0.6, 3.2]); b.add('tile', PRISM, '#c4643a', [35, 5.15, STOA_Z - 1.2], [3.8, 1.0, 26.6], [0, Math.PI / 2, 0]);
  b.box('stucco', '#d9b891', [35, 2.4, STOA_Z - 2.6], [26, 4.8, 0.3], undefined, 2);
  b.box('paint', '#9a5a44', [35, 0.55, STOA_Z - 2.42], [26, 1.1, 0.06]); b.box('paint', '#f3e6c8', [35, 1.14, STOA_Z - 2.4], [26, 0.1, 0.08]);   // painted dado under the colonnade
  b.box('paint', '#4e6070', [35, 4.2, STOA_Z - 2.42], [26, 0.34, 0.06]); for (let m = 0; m < 26; m++) b.box('paint', '#f3e6c8', [22.4 + m, 4.2, STOA_Z - 2.38], [0.4, 0.14, 0.05]);   // frieze
  // fountain
  const [fx, , fz] = FOUNTAIN; b.add('stone', CYL, '#c4baa8', [fx, 0.3, fz], [1.3, 0.6, 1.3]); b.add('col', CYL, '#4f8fb0', [fx, 0.58, fz], [1.12, 0.04, 1.12]);
  b.add('stone', TAPER, '#b8ae9c', [fx, 1.1, fz], [0.22, 1.1, 0.22]); b.add('stone', CYL, '#c4baa8', [fx, 1.7, fz], [0.5, 0.14, 0.5]);
  // stalls: counter, posts, goods (the awning cloth is its own striped material)
  STALLS.forEach((s, i) => { const [x, , z] = s.p, f = z > 0 ? -1 : 1;
    b.box('wood', '#9a6a3a', [x, 0.5, z], [3.0, 1.0, 1.1]); b.box('wood', '#7a4a2a', [x, 1.02, z], [3.2, 0.08, 1.3]);
    for (const a of [-1.45, 1.45]) for (const c of [-0.5, 0.9]) b.box('wood', '#6a3a22', [x + a, 1.25, z + c * f], [0.1, 2.5, 0.1]);
    for (let k = 0; k < 5; k++) { const gx = x - 1.1 + k * 0.55;
      if (s.goods === 'jars') { b.add('col', SPH, ['#c8602e', '#b85a32', '#d8743a'][k % 3], [gx, 1.3, z], [0.17, 0.26, 0.17]); b.add('col', CYL, '#a84a2a', [gx, 1.58, z], [0.06, 0.1, 0.06]); }
      else if (s.goods === 'fish') b.add('col', SPH, ['#9ab0c0', '#b8c4cc'][k % 2], [gx, 1.12, z], [0.24, 0.06, 0.09], [0, 0.4 * (k % 2 ? 1 : -1), 0]);
      else if (s.goods === 'bread') b.add('col', SPH, '#d8a04a', [gx, 1.14, z], [0.2, 0.1, 0.14]);
      else b.box('col', ['#9a5a44', '#5a6a70', '#8a7248', '#6a7a54', '#7a4a58'][k], [gx, 1.14, z], [0.45, 0.14, 0.7]); } });
  // potted cypress + low wall around the square
  for (const [x, z] of [[24, 8.5], [46, 8.5], [24, -8], [46, -8]]) { b.add('col', CYL, '#c8602e', [x, 0.35, z], [0.35, 0.7, 0.35]); b.add('leaf', BLOB, '#3f6a3a', [x, 2.0, z], [0.55, 1.6, 0.55]); }
}
function lane(b: Build) {
  PRESS_X.forEach((x, i) => pressHouse(b, x, i));
  // filler houses between / beyond the presses so the lane reads as a street
  for (const x of [] as number[]) { b.box('stucco', '#e6d6bc', [x, 1.8, PRESS_Z - 3], [5, 3.6, 6], undefined, 2); b.box('paint', '#8a6a52', [x, 0.55, PRESS_Z + 0.03], [5, 1.1, 0.06]); b.box('stone', '#cfc2a8', [x, 1.14, PRESS_Z + 0.04], [5.1, 0.1, 0.1]); b.box('glass', '#050505', [x, 2.3, PRESS_Z + 0.03], [0.9, 1.1, 0.05]); for (const q of [-1, 1]) b.box('paint', '#5a6a70', [x + q * 0.7, 2.3, PRESS_Z + 0.05], [0.42, 1.2, 0.06]);
    for (const sx of [-1, 1]) { b.box('paint', '#8a6a52', [x + sx * 2.52, 0.55, PRESS_Z - 3], [0.05, 1.1, 6]); b.box('glass', '#050505', [x + sx * 2.52, 2.3, PRESS_Z - 2], [0.05, 0.9, 0.7]); b.box('paint', '#5a6a70', [x + sx * 2.54, 2.3, PRESS_Z - 2.7], [0.05, 1.0, 0.3]); b.box('paint', '#5a6a70', [x + sx * 2.54, 2.3, PRESS_Z - 1.3], [0.05, 1.0, 0.3]); } b.add('tile', PRISM, '#c4643a', [x, 3.6, PRESS_Z - 3], [5.5, 1.2, 6.5], [0, Math.PI / 2, 0]); }
  // near side: low whitewashed wall + houses (seen in reverse angles)
  if (!ART_ON) { b.box('stone', '#a8987e', [0, 0.65, NEAR_Z + 0.25], [36, 1.3, 0.5], undefined, 6); b.box('col', '#b8a888', [0, 1.33, NEAR_Z + 0.25], [36.2, 0.1, 0.6]); }
  
}
function ground(b: Build) {
  if (ART_ON) { b.box('dirt', '#ffffff', [-10, -0.06, -60], [560, 0.12, 400], undefined, 3.2);
    b.box('pave', '#ffffff', [0, -0.0, 5.25], [40, 0.02, 15.5], undefined, 2.4); b.box('pave', '#ffffff', [33.95, -0.0, 1.475], [28.1, 0.02, 23.05], undefined, 2.4); b.box('pave', '#ffffff', [-26.05, -0.0, 3], [12.3, 0.02, 20], undefined, 2.4);   /* one unbroken paved floor from Thales's yard through the lane to the agora: no notches of bare earth between the patches, and its front edge (z = 13) lies behind the cameras */
    b.box('path', '#ffffff', [-52, -0.0095, 3], [36, 0.02, 3.4], undefined, 5); b.box('pave', '#ffffff', [21.5, 0.0, 1.6], [3.2, 0.02, 4.2], undefined, 2.4); b.box('pave', '#ffffff', [-19, 0.0, 2], [5, 0.02, 3.2], undefined, 2.4); b.box('path', '#ffffff', [-38, -0.0095, 3], [12, 0.02, 3.0], undefined, 5);
    return; }
  b.box('dirt', '#b89a72', [-10, -0.06, -60], [560, 0.12, 400], undefined, 50);
  b.box('pave', '#b89c76', [0, -0.0, 3.2], [40, 0.02, 11.4], undefined, 1.5);          // the press lane
  b.box('pave', '#bba07a', [35, -0.0, -0.8], [26, 0.02, 18.5], undefined, 1.5);         // agora
  b.box('pave', '#b49872', [-25, -0.0, 1.8], [12, 0.02, 4.2], undefined, 1.5);           // in front of the house
  b.box('dirt', '#b49670', [-52, -0.005, 3], [36, 0.02, 3.2], undefined, 3);            // grove path
  // painted ground: meadow greens, dry ochre patches and worn sandy paths, so the land isn't one yellow slab
  const r = R(77), paved = (x: number, z: number, m: number) => (x > -22 - m && x < 22 + m && z > -3 - m && z < 9.6 + m) || (x > 21 - m && x < 49 + m && z > -10.5 - m && z < 8.6 + m) || (x > -32 - m && x < -18 + m && z > -1 - m && z < 4.2 + m) || (x > -33 - m && x < -17 + m && z > -6.2 - m && z < -0.5 + m);
  const MEAD = ['#6f8a50', '#7a9358', '#647f4a', '#86995c'], DRY = ['#c8955a', '#bd8a52', '#d2a064'], ROSE = ['#b9805a', '#c48a62'];
  const TONE = ['#ae9068', '#a68a64', '#b69a72', '#9e8460'];
  for (let i = 0; i < 26; i++) { const x = -95 + r() * 190, z = -62 + r() * 90, w = 4 + r() * 10; if (paved(x, z, w)) continue; b.add('dirt', BLOB, TONE[i % 4], [x, -0.03, z], [w, 0.09, w * (0.45 + r() * 0.4)], [0, r() * 3, 0]); }
  b.box('dirt', '#bea67f', [21.5, 0.005, 1.6], [3, 0.02, 3.2], undefined, 3);            // lane -> agora
  b.box('dirt', '#bea67f', [-19, 0.005, 2], [5, 0.02, 2.4], undefined, 3);              // house -> lane
  b.box('dirt', '#bea67f', [-38, 0.005, 3], [12, 0.02, 2.6], undefined, 3);             // grove -> house
  b.box('dirt', '#bea67f', [-25, 0.005, -9], [2, 0.02, 12], undefined, 3);               // house -> hillside
  // stone field walls along the grove
  for (const z of [GROVE_Z0, GROVE_Z1]) for (let x = -74; x < -38; x += 1.2) b.add('stone', BLOB, ['#b8ae9c', '#a89e8c', '#c4baa8'][Math.abs(Math.round(x * 3)) % 3], [x, 0.3, z], [0.62, 0.38, 0.45]);
}
const GROVE_Z0 = -31, GROVE_Z1 = 15;
function hills(b: Build) {
  // stylised layered ridges (cartoon): far = misty blue-lilac, middle = sage green, near = warm gold; wide, low, smooth
  const r = R(41);
  const ridge = (n: number, z0: number, zj: number, h: number, w: number, cols: string[], y: number) => {
    for (let i = 0; i < n; i++) { const x = -190 + (i / (n - 1)) * 380 + (r() - 0.5) * 14, hh = h * (0.55 + r() * 0.7), ww = w * (0.8 + r() * 0.5);
      b.add('hill', BLOB, cols[i % cols.length], [x, y, z0 - r() * zj], [ww * 2.4, hh * 0.6, ww * 0.55]); } };
  ridge(9, -205, 20, 62, 48, ['#8e9ab0', '#8896ac', '#94a0b4'], -8);
  ridge(11, -150, 22, 40, 38, ['#9ca4b4', '#a4acb8', '#969eae'], -8);
  ridge(13, -108, 18, 24, 30, ['#a8a284', '#a09a7e', '#b0aa8c'], -7);
  ridge(11, -78, 12, 11, 24, ['#a89878', '#a09070', '#b0a082'], -5);
  // cypress silhouettes on the near ridge
  for (let i = 0; i < 26; i++) { const x = -110 + r() * 200, z = -66 - r() * 14; b.add('leaf', BLOB, '#3d4a3a', [x, 4.2, z], [0.9, 4.2, 0.9]); }
}

// ---------------- olive trees (static trunks + animated canopies / olives) ----------------
type Blob = {p: V3; s: V3; tree: number; d: number; c?: number; ry?: number};
/** tufted, irregular leaf clump: a low-poly icosahedron with every vertex pushed in/out, so no two clumps and no outline are round */
const PAD = (() => { const g0 = new THREE.IcosahedronGeometry(1, 3), P0 = g0.attributes.position as THREE.BufferAttribute, h = (x: number, y: number, z: number) => { const t = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return t - Math.floor(t); };
  for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), f = 0.8 + h(Math.round(x * 4), Math.round(y * 4), Math.round(z * 4)) * 0.4; P0.setXYZ(i, x * f, y * f * (y < 0 ? 0.65 : 1), z * f); }
  g0.deleteAttribute('normal'); g0.deleteAttribute('uv'); const g = mergeVertices(g0, 1e-3); g.computeVertexNormals();
  { const P = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = Math.atan2(P.getZ(i), P.getX(i)) / 6.2832 * 3; uv[i * 2 + 1] = P.getY(i) * 1.5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  return g; })();
/** olive leaf texture: many small narrow silver-green leaves (light on top, dark in the gaps) so a canopy reads as foliage, not a lump */
function paintLeaves() { const c = cv(512, 512), g = c.getContext('2d')!; g.fillStyle = '#8a9078'; g.fillRect(0, 0, 512, 512); let sd = 7; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 2600; i++) { const x = r() * 512, y = r() * 512, a = r() * 6.28, l = 12 + r() * 14, t = r(); g.fillStyle = t < 0.3 ? '#5a6a4c' : t < 0.65 ? '#a8b090' : '#cdd3b4'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, 3.2 + r() * 1.5, 0, 0, 7); g.fill(); g.restore(); }
  const t = tex(c, true); return t; }
/** tapered, knobbly tube along a curve (world coords) */
function limb(pts: V3[], r0: number, r1: number, knob = 0.1, ph = 0, seg = 14, rad = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), g = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = g.attributes.position as THREE.BufferAttribute, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { curve.getPointAt(i / seg, c); const t = i / seg, rr = (r0 + (r1 - r0) * Math.pow(t, 0.8)) * (1 + knob * Math.sin(i * 1.9 + ph)) * (i === 0 ? 1.5 : 1);
    for (let j = 0; j <= rad; j++) { const idx = i * (rad + 1) + j; v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(rr).add(c); pos.setXYZ(idx, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
function treeTrunks(b: Build) {
  const blobs: Blob[] = [], olives: Blob[] = [];
  TREES.forEach(([x, z, k0, seed], ti) => { const r = R(seed + 3), O = [0, 0, 0] as V3, U = [1, 1, 1] as V3;
    b.add('dirt', BLOB, '#5e4a36', [x, -0.02, z], [1.05 * k0, 0.05, 1.05 * k0]);   // contact shadow so the tree sits in the ground
    const arch = Math.floor(r() * 4);   // 0 spreading, 1 tall vase, 2 leaning one-sided, 3 twin trunk
    const k = k0 * (0.8 + r() * 0.5), h0 = (arch === 1 ? 1.5 : 0.8 + r() * 0.5) * k, tw = r() * 6.28, tamp = (0.1 + r() * 0.22) * k, lx = Math.cos(tw) * tamp, lz = Math.sin(tw) * tamp;
    const rad0 = (0.18 + r() * 0.1) * k;
    b.add('bark', limb([[x, -0.05, z], [x + lx * 0.4, h0 * 0.4, z + lz * 0.4], [x - lx * 0.5, h0 * 0.75, z - lz * 0.5], [x + lx * 0.2, h0, z + lz * 0.2]], rad0, rad0 * 0.68, 0.1 + r() * 0.1, seed), '#8a7664', O, U);
    const top: V3 = [x + lx * 0.2, h0, z + lz * 0.2];
    const tips: V3[] = [];
    const d = (x - TREES[0][0]) / -40 * 0.5 + r() * 0.25;   // burst order: from the lane side outward
    const n = arch === 3 ? 2 : 2 + Math.floor(r() * 3), lean0 = r() * 6.28;
    const sparse = r() < 0.3, spread = arch === 1 ? 0.55 : arch === 0 ? 1.15 : 0.9;
    for (let j = 0; j < n; j++) {
      const a = (arch === 2 ? lean0 + (r() - 0.5) * 1.3 : lean0 + j * (6.28 / n) + (r() - 0.5) * 0.9), len = (0.55 + r() * 0.5) * k * spread, h = (arch === 1 ? 1.2 : 0.75 + r() * 0.6) * k;
      const sw = (r() - 0.5) * 1.2, m1: V3 = [top[0] + Math.cos(a) * len * 0.3, top[1] + h * 0.4, top[2] + Math.sin(a) * len * 0.3], m2: V3 = [top[0] + Math.cos(a + sw) * len * 0.7, top[1] + h * 0.7, top[2] + Math.sin(a + sw) * len * 0.7], tip: V3 = [top[0] + Math.cos(a + sw * 1.3) * len, top[1] + h * 1.05, top[2] + Math.sin(a + sw * 1.3) * len];
      b.add('bark', limb([top, m1, m2, tip], (0.1 + r() * 0.08) * k, 0.03 * k, 0.12, j * 2 + seed, 10, 7), '#7e6a58', O, U);
      const nt = 1 + Math.floor(r() * 2);
      for (let q = 0; q < nt; q++) { const a2 = a + (q - nt / 2) * 0.8 + r() * 0.4, l2 = (0.28 + r() * 0.25) * k;
        b.add('bark', limb([tip, [tip[0] + Math.cos(a2) * l2 * 0.5, tip[1] + l2 * (0.2 + r() * 0.4), tip[2] + Math.sin(a2) * l2 * 0.5], [tip[0] + Math.cos(a2) * l2, tip[1] + l2 * (0.4 + r() * 0.5), tip[2] + Math.sin(a2) * l2]], 0.04 * k, 0.014 * k, 0.05, q, 5, 5), '#8a7a68', O, U); }
      tips.push(tip);
      for (let o = 0; o < 3; o++) { const aa = r() * 6.28, e2 = (r() - 0.3) * 1.2; olives.push({p: [tip[0] + Math.cos(aa) * Math.cos(e2) * 0.6 * k, tip[1] + 0.3 * k + Math.sin(e2) * 0.35 * k, tip[2] + Math.sin(aa) * Math.cos(e2) * 0.6 * k], s: [0.05, 0.065, 0.05], tree: ti, d}); } }
    { const cx = tips.reduce((q, t) => q + t[0], 0) / tips.length, cy = tips.reduce((q, t) => q + t[1], 0) / tips.length, cz = tips.reduce((q, t) => q + t[2], 0) / tips.length, nn = (sparse ? 4 : 6 + Math.floor(r() * 2)) * 4;   // many small leaf clusters (a leafy, broken silhouette) instead of 6 big lumps
      for (let q = 0; q < nn; q++) { const aa = r() * 6.28, rr = Math.sqrt(r()) * 1.15 * k, sc = (0.2 + r() * 0.2) * k; blobs.push({p: [cx + Math.cos(aa) * rr, cy + (0.1 + r() * 0.5) * k, cz + Math.sin(aa) * rr], s: [sc * (1 + r() * 0.3), sc * (0.8 + r() * 0.1), sc * (1 + r() * 0.3)], tree: ti, d, c: r(), ry: r() * 6.28}); } }
    if (false) blobs.push({p: [top[0], top[1] + (0.6 + r() * 0.7) * k, top[2]], s: [(0.3 + r() * 0.2) * k, (0.22 + r() * 0.14) * k, (0.3 + r() * 0.2) * k], tree: ti, d, c: r(), ry: r() * 6.28});
  });
  return {blobs, olives};
}

const _o = new THREE.Object3D();
function setInst(m: THREE.InstancedMesh, list: Blob[], k: (b: Blob) => number) {
  list.forEach((b, i) => { const s = k(b); _o.position.set(...b.p); _o.rotation.set(0, b.ry ?? 0, 0); _o.scale.set(b.s[0] * s + 1e-4, b.s[1] * s + 1e-4, b.s[2] * s + 1e-4); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
  m.instanceMatrix.needsUpdate = true;
}

// ---------------- sky ----------------
const SKY_DAY = ['#2f6fd8', '#6aa8f0', '#cfe6fa'], SKY_WINTER = ['#4a7fd0', '#8ab8ec', '#dcecf8'], SKY_GOLD = ['#7a4fb0', '#f08a5a', '#ffd070'], SKY_NIGHT = ['#101c66', '#1c3496', '#3454c0'];   // Ricks Clips: vivid blue day, orange-violet sundown, cobalt night
const skyMat = () => new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {cTop: {value: new THREE.Color()}, cMid: {value: new THREE.Color()}, cBot: {value: new THREE.Color()}},
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'uniform vec3 cTop; uniform vec3 cMid; uniform vec3 cBot; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(cBot, cMid, smoothstep(0.0,0.22,h)); c = mix(c, cTop, smoothstep(0.18,0.75,h)); gl_FragColor = vec4(c,1.); }'});
function paintClouds() { const c = cv(2048, 256), g = c.getContext('2d')!, r = R(12); g.clearRect(0, 0, 2048, 256);
  for (let i = 0; i < 26; i++) { const x = r() * 2048, y = 60 + r() * 130, s = 0.6 + r() * 1.3; g.fillStyle = 'rgba(255,255,255,.92)';
    for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + k * 30 * s, y - Math.sin(k / 5 * Math.PI) * 16 * s, 40 * s, 22 * s, 0, 0, 7); g.fill(); }
  }
  return tex(c, true); }
/** olive-branch constellation: a stem + leaf pairs + olives as stars (local coords, ~1 unit = 1 m at the given scale) */
const CONSTEL: {pts: [number, number][]; lines: [number, number][]} = (() => {
  const pts: [number, number][] = [], lines: [number, number][] = [];
  for (let i = 0; i <= 6; i++) pts.push([-1 + i * 0.36, -0.55 + Math.sin(i * 0.5) * 0.35]);
  for (let i = 0; i < 6; i++) lines.push([i, i + 1]);
  for (let i = 1; i <= 5; i++) { const [x, y] = pts[i]; for (const s of [-1, 1]) { pts.push([x + 0.12, y + s * 0.32]); lines.push([i, pts.length - 1]); } }
  for (const i of [2, 4]) { const [x, y] = pts[i]; pts.push([x + 0.05, y - 0.2]); lines.push([i, pts.length - 1]); }
  return {pts, lines};
})();

/** an illustrated ground plate as a lit, shadow-receiving surface (the texture repeats once per uv unit) */
const paintedGround = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({map: t, roughness: 1, metalness: 0, envMapIntensity: 0.3, fog: false}); };
// ---------------- materials (shared) ----------------
function useGreekMats() {
  const L = useLib();
  return useMemo(() => {
    if (!L) return null;
    const tagTex = paintTag();
    return {L,
      col: toon({vertexColors: true}), stucco: pbr(L, 'white_stucco'), tile: pbr(L, 'clay_roof_tiles'),
      pave: ART_ON ? paintedGround(L.art.cobble) : pbr(L, 'cobblestone_floor_01', {envMapIntensity: 0.35}), rooftile: paintedGround(L.art.rooftile), parapet: paintedGround(L.art.cobble), path: Object.assign(paintedGround(L.art.earth), {polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4}) /* half a millimetre proud of the ground: no visible kerb line */, grassG: paintedGround(L.art.grass), dirt: ART_ON ? paintedGround(L.art.earth) : new THREE.MeshStandardMaterial({vertexColors: true, map: paintDirt(), color: new THREE.Color(0.53, 0.47, 0.4), normalMap: L.tex['stony_dirt_path'].nor, normalScale: new THREE.Vector2(0.45, 0.45), roughness: 1, metalness: 0, envMapIntensity: 0.4}), wood: pbr(L, 'rough_wood'), shutter: pbr(L, 'wood_shutter'), door: pbr(L, 'weathered_peeling_timber'),
      stone: pbr(L, 'rustic_stone_wall'), bark: pbr(L, 'bark_brown_02'), leaf: new THREE.MeshStandardMaterial({vertexColors: true, color: '#e8dcc0', roughness: 0.95, metalness: 0, envMapIntensity: 0.3}), hill: new THREE.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.5}),
      canopy: new THREE.MeshStandardMaterial({color: '#efe0b8', map: paintLeaves(), roughness: 0.92, metalness: 0, envMapIntensity: 0.25}), pwood: pbr(L, 'old_wood_floor', {vertexColors: false, color: '#c8a888'}), pstone: pbr(L, 'rustic_stone_wall', {vertexColors: false, color: '#d8d0c4'}), olive: toon({color: '#3a2a4a'}, 0.6), gold: new THREE.MeshStandardMaterial({color: '#f4c24a', metalness: 1, roughness: 0.28}), chest: pbr(L, 'old_wood_floor'),
      tag: new THREE.MeshToonMaterial({map: tagTex}), signs: PRESS_X.map((_, i) => toon({map: paintSign(i)})),
      awn: STALLS.map((s) => { const c = cv(256, 64), g = c.getContext('2d')!; for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? s.awn[1] : lookHex(s.awn[0]); g.fillRect(k * 32, 0, 32, 64); } g.fillStyle = INK; g.fillRect(0, 58, 256, 6); return toon({map: tex(c), side: THREE.DoubleSide}); }),
      inside: PRESS_X.map((_, i) => new THREE.MeshBasicMaterial({map: paintInterior(i), color: '#a89888'})),
      wicker: toon({vertexColors: true, map: paintWeave()}), cloth: toon({vertexColors: true, map: paintCanvas()}), crate: pbr(L, 'old_wood_floor'), oliv: new THREE.MeshStandardMaterial({color: '#2b2418', roughness: 0.42, metalness: 0, envMapIntensity: 0.5}),
      paint: new THREE.MeshStandardMaterial({vertexColors: true, color: '#d8d0c4', roughness: 0.85, metalness: 0}), glass: new THREE.MeshBasicMaterial({vertexColors: true}),
      stonec: pbr(L, 'rustic_stone_wall'), rug: toon({map: paintRug()}), bronze: toon({vertexColors: true}, 1.5), ember: new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 1.2, 0.4)}),
      grass: toon({color: '#c8a868'}), rock: toon({color: '#b8ae9c'}), win: new THREE.MeshBasicMaterial({color: '#2a2430', fog: false}),
      lantern: new THREE.MeshBasicMaterial({color: new THREE.Color(1.0, 0.75, 0.4)}), moon: new THREE.MeshBasicMaterial({color: new THREE.Color(1.6, 1.55, 1.35), fog: false, transparent: true}),
      glow: new THREE.MeshBasicMaterial({color: '#ffd490', transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false}),
      flame: new THREE.MeshBasicMaterial({color: new THREE.Color(2.2, 1.5, 0.6), fog: false}),
    };
  }, [L]);
}
export type GreekMats = NonNullable<ReturnType<typeof useGreekMats>>;
export const useGreek = useGreekMats;

// ---------------- the town (static, built once) ----------------
export const GreekTown: React.FC<{m: GreekMats; f: number; tod: Tod; mood: number; th: GreekThings}> = ({m, tod, mood, th}) => {
  const built = useMemo(() => {
    const b = new Build(); b.models = !!m.L.art3d?.press_a; lane(b); house(b); agora(b); ground(b); if (!ART_ON) hills(b); if (!ART_ON) dress((k, g, c, p, sc, r, u) => b.add(k, g, c, p, sc, r, u), (k, c, p, sc, r, u) => b.box(k, c, p, sc, r, u));
    const {blobs, olives} = ART_ON ? {blobs: [] as Blob[], olives: [] as Blob[]} : treeTrunks(b); if (ART_ON) { PLACED.length = 0; LANTERNS.length = 0; WINDOWS.length = 0; }
    const out: THREE.Mesh[] = [];
    for (const [k, list] of Object.entries(b.B)) { const geo = mergeGeometries(list)!; const mesh = new THREE.Mesh(geo, (m as any)[k]); mesh.castShadow = !['dirt', 'pave', 'hill', 'path', 'rooftile'].includes(k); mesh.receiveShadow = true; mesh.frustumCulled = false; out.push(mesh); }
    const can = new THREE.InstancedMesh(PAD, m.canopy, blobs.length), oli = new THREE.InstancedMesh(SPH, m.olive, olives.length);
    can.castShadow = true; can.receiveShadow = true; oli.castShadow = false; can.frustumCulled = oli.frustumCulled = false;
    // per-instance leaf tones
    const cc = new THREE.Color(); const PAL = ['#5a6648', '#646e52', '#6c7660', '#4c583f', '#76806a', '#566248', '#808a74', '#434e38']; blobs.forEach((bl, i) => { cc.copy(lookColor(PAL[(bl.tree * 3 + Math.floor((bl.c ?? 0) * 2.99)) % PAL.length])); can.setColorAt(i, cc); }); if (can.instanceColor) can.instanceColor.needsUpdate = true;
    // sky dome + clouds band + sea
    const sky = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 16), skyMat()); sky.renderOrder = -10;
    const clouds = new THREE.Mesh(new THREE.CylinderGeometry(200, 200, 60, 48, 1, true), new THREE.MeshBasicMaterial({map: paintClouds(), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false}));
    (clouds.material as THREE.MeshBasicMaterial).map!.repeat.set(2, 1); clouds.position.y = 78; (clouds.material as THREE.MeshBasicMaterial).map!.wrapS = THREE.MirroredRepeatWrapping; clouds.renderOrder = -9;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 120), toon({color: '#8a98b4'})); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.5, -150);
    // stars: random points on the upper dome + the constellation
    const r = R(99), N = 900, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = r() * 6.283, e = Math.asin(0.08 + r() * 0.92); sp.set([Math.cos(a) * Math.cos(e) * 200, Math.sin(e) * 200, Math.sin(a) * Math.cos(e) * 200], i * 3); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({color: '#fff6e0', size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false}));
    // scatter: ~2,600 dry-grass clumps + ~900 stones (Ricks Clips rule), lantern globes, night windows, the moon
    const G = ART_ON ? [] : scatter(2600, 5, true), S = ART_ON ? [] : scatter(900, 17, true), oo = new THREE.Object3D();
    const grass = new THREE.InstancedMesh(CLUMP, m.grass, G.length), rock = new THREE.InstancedMesh(ROCK, m.rock, S.length);
    G.forEach((q, i) => { oo.position.set(...q.p); oo.rotation.set(0, q.ry, 0); oo.scale.set(q.s * 1.3, q.s * 1.1, q.s * 1.3); oo.updateMatrix(); grass.setMatrixAt(i, oo.matrix); cc.copy(lookColor(['#c8a868', '#b89858', '#d4b878', '#a8905a'][i % 4])); grass.setColorAt(i, cc); });
    S.forEach((q, i) => { oo.position.set(q.p[0], 0.03, q.p[2]); oo.rotation.set(q.ry, q.ry * 2, 0); oo.scale.set(q.s * 0.5, q.s * 0.3, q.s * 0.4); oo.updateMatrix(); rock.setMatrixAt(i, oo.matrix); cc.copy(lookColor(['#b8ae9c', '#a89e8c', '#c4baa8', '#9a8e7c'][i % 4])); rock.setColorAt(i, cc); });
    grass.receiveShadow = rock.receiveShadow = rock.castShadow = true; grass.frustumCulled = rock.frustumCulled = false;
    const lan = new THREE.InstancedMesh(SPH, m.lantern, LANTERNS.length); LANTERNS.forEach((p, i) => { oo.position.set(...p); oo.rotation.set(0, 0, 0); oo.scale.set(0.09, 0.13, 0.09); oo.updateMatrix(); lan.setMatrixAt(i, oo.matrix); });
    const win = new THREE.InstancedMesh(PLANE, m.win, WINDOWS.length); WINDOWS.forEach((w, i) => { oo.position.set(...w.p); oo.rotation.set(0, w.ry, 0); oo.scale.set(w.s[0], w.s[1], 1); oo.updateMatrix(); win.setMatrixAt(i, oo.matrix); });
    lan.frustumCulled = win.frustumCulled = false;
    const moon = new THREE.Mesh(new THREE.CircleGeometry(10, 48), m.moon); moon.position.set(-2, 47, -153); moon.lookAt(0, 0, 0); if (ART_ON) stars.scale.setScalar(0.82);
    return {out, can, oli, blobs, olives, sky, clouds, sea, stars, grass, rock, lan, win, moon, placed: [...PLACED]};
  }, [m]);
  // season + sky colours
  const w = th.winter ?? 0, bloom = th.bloom ?? 0, ol = th.olives ?? 0;
  setInst(built.can, built.blobs, (b) => Math.max(pop(cl((bloom - b.d * 0.6) / 0.35)), (b.c ?? 1) < 0.1 ? 0.7 : 0));   // olives are evergreen: ~40% of the foliage stays through winter
  setInst(built.oli, built.olives, (b) => pop(cl((ol - b.d * 0.5) / 0.3)) * (bloom > 0.05 ? 1 : 0));
  (m.hill.color as THREE.Color).set('#ffffff').lerp(new THREE.Color('#e6d0b0'), w).lerp(new THREE.Color('#d8f0b8'), (1 - w) * 0.35);
  const base = tod === 'golden' ? SKY_GOLD : w > 0.5 ? SKY_WINTER : SKY_DAY, U = (built.sky.material as THREE.ShaderMaterial).uniforms;
  (['cTop', 'cMid', 'cBot'] as const).forEach((k, i) => U[k].value.set(base[i]).lerp(new THREE.Color(SKY_NIGHT[i]), mood));
  if (ART_ON) { const t = artSky(tod, mood, w); (['cTop', 'cMid', 'cBot'] as const).forEach((k) => U[k].value.copy(t)); }
  (built.clouds.material as THREE.MeshBasicMaterial).opacity = (1 - mood) * (w > 0.5 ? 0.95 : 0.85); (built.clouds.material as THREE.MeshBasicMaterial).color.set(tod === 'golden' ? '#ffd8c0' : '#ffffff').lerp(new THREE.Color('#40507a'), mood);
  (built.stars.material as THREE.PointsMaterial).opacity = th.stars ?? 0;
  m.grass.color.set('#ffffff').lerp(new THREE.Color('#a8a878'), 1 - w);
  if (ART_ON) { const want = w > 0.5 ? m.L.art.earth : m.L.art.grass; if (m.dirt.map !== want) { m.dirt.map = want; m.dirt.needsUpdate = true; }
    const gk = 0.66 + 0.34 * mood; for (const k of ['dirt', 'pave', 'path'] as const) (m[k] as THREE.MeshStandardMaterial).color.setScalar(k === 'pave' ? 0.66 + 0.12 * mood : gk);   // pale cobbles glare under the moon at full albedo
      for (const k of ['rooftile', 'parapet'] as const) (m[k] as THREE.MeshStandardMaterial).color.setScalar(0.66 - 0.22 * mood); }   // the roof stays dim at night so the lamp's warm pool reads   // the sun rig is tuned for PBR scans: painted grounds would wash out at full albedo by day   // dry gold in winter, green in spring
  m.win.color.set('#3a3440').lerp(new THREE.Color(1.6, 1.1, 0.5), Math.max(mood, tod === 'golden' ? 0.35 : 0));
  m.lantern.color.setRGB(0.9, 0.7, 0.45).lerp(new THREE.Color(2.2, 1.5, 0.6), Math.max(mood, tod === 'golden' ? 0.6 : 0));
  m.moon.opacity = mood;
  return <group>
    <SkyLight L={m.L} sunset={tod === 'golden'} k={mood} />
    <PropLayer L={m.L} list={built.placed} />
    {built.out.map((o, i) => <primitive key={i} object={o} />)}
    <primitive object={built.can} /><primitive object={built.oli} /><primitive object={built.grass} /><primitive object={built.rock} /><primitive object={built.lan} /><primitive object={built.win} />{!ART_ON && mood > 0.05 && <primitive object={built.moon} />}
    <primitive object={built.sky} />{!ART_ON && <><primitive object={built.clouds} /><primitive object={built.sea} /><primitive object={built.stars} /></>}
    {ART_ON && <ArtLayer L={m.L} tod={tod} mood={mood} th={th} />}
    {!ART_ON && PRESS_X.map((x, i) => <mesh key={'s' + i} geometry={PLANE} material={m.signs[i]} position={[x + (i % 2 ? 1.0 : -1.0), DOOR_H + 0.62, PRESS_Z + 0.05]} scale={[0.95, 0.48, 1]} />)}
    {!ART_ON && STALLS.map((s, i) => { const f = s.p[2] > 0 ? -1 : 1; return <mesh key={'a' + i} geometry={PLANE} material={m.awn[i]} position={[s.p[0], 2.45, s.p[2] + 0.2 * f]} rotation={[-Math.PI / 2 + 0.28 * f, 0, 0]} scale={[3.4, 1.9, 1]} />; })}
    {!ART_ON && PRESS_X.map((x, i) => <mesh key={'i' + i} geometry={PLANE} material={m.inside[i]} position={[x, DOOR_H / 2, PRESS_Z + 0.045]} scale={[DOOR_W, DOOR_H, 1]} />)}
    <Tags m={m} tags={th.tags ?? []} />
    <Constellation k={th.constel ?? 0} />
  </group>;
};
const PLANE = new THREE.PlaneGeometry(1, 1);

const Tags: React.FC<{m: GreekMats; tags: number[]}> = ({m, tags}) => <>{tags.map((lf, i) => { if (lf < 0 || i >= PRESS_X.length) return null;
  const s = pop(lf / 8), sw = Math.sin(lf * 0.5) * Math.exp(-lf / 10) * 0.12, p = tagOf(i);
  return <mesh key={i} geometry={PLANE} material={m.tag} position={p} rotation={[0, 0, sw]} scale={[2.3 * s, 0.72 * s, 1]} />; })}</>;

/** the olive-branch constellation, high in the sky above the house (toward -z), lines draw in with k */
const CPOS = new THREE.Vector3(-25.4, 24, -60), CSCALE = ART_ON ? 5 : 9;
const cMats = (() => ({line: new THREE.LineBasicMaterial({color: '#ffe8b0', transparent: true, opacity: 0, fog: false, depthWrite: false}),
  star: new THREE.MeshBasicMaterial({color: new THREE.Color(2.4, 2.1, 1.5), transparent: true, opacity: 0, fog: false, depthWrite: false})}))();
const Constellation: React.FC<{k: number}> = ({k}) => {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(), a = new Float32Array(CONSTEL.lines.length * 6); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; }, []);
  if (k <= 0) return null;
  const n = CONSTEL.lines.length, a = geo.attributes.position.array as Float32Array;
  CONSTEL.lines.forEach(([i, j], li) => { const u = cl(k * n * 1.2 - li * 1.0), p = CONSTEL.pts[i], q = CONSTEL.pts[j];
    a.set([p[0], p[1], 0, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, 0], li * 6); });
  geo.attributes.position.needsUpdate = true; cMats.line.opacity = cl(k * 3) * 0.85; cMats.star.opacity = cl(k * 4);
  return <group position={CPOS} scale={CSCALE} rotation={[0.35, 0, 0]}>
    <lineSegments geometry={geo} material={cMats.line} />
    {CONSTEL.pts.map((p, i) => <mesh key={i} geometry={SPHS} material={cMats.star} position={[p[0], p[1], 0]} scale={i < 7 ? 0.035 : 0.05} />)}
  </group>;
};
const SPHS = new THREE.SphereGeometry(1, 8, 6);
export const CONSTEL_POS = CPOS;

/** story props: coins (gold discs, stacked or a loose handful), chests (lid opens, gold heap rises), olive piles / full baskets */
const COIN = new THREE.CylinderGeometry(0.06, 0.06, 0.018, 16);
export const GreekProps: React.FC<{m: GreekMats; th: GreekThings; mood: number}> = ({m, th, mood}) => <>
  {ART_ON ? <ArtProps L={m.L} th={th} mood={mood} /> : <Stands m={m} coins={th.coins ?? []} />}
  {(th.coins ?? []).map((c, i) => <group key={'c' + i} position={c.p}>{Array.from({length: c.n}).map((_, k) => { const sp = c.spread ?? 0, a = k * 2.4;
    return <mesh key={k} geometry={COIN} material={m.gold} position={[Math.cos(a) * sp * Math.sqrt(k / c.n), sp ? 0.01 * (k % 3) : k * 0.02, Math.sin(a) * sp * Math.sqrt(k / c.n)]} rotation={[sp ? 0.3 * Math.sin(k) : 0, 0, sp ? 0.25 * Math.cos(k * 1.7) : 0]} castShadow />; })}</group>)}
  {!ART_ON && (th.chests ?? []).map((c, i) => { const s = c.s ?? 1, o = c.open ?? 0, fl = c.fill ?? 0;
    return <group key={'h' + i} position={c.p} rotation={[0, c.ry ?? 0, 0]} scale={s}>
      <mesh geometry={BOX} material={m.pwood} position={[0, 0.25, 0]} scale={[0.9, 0.5, 0.55]} castShadow receiveShadow />
      <mesh geometry={BOX} material={m.gold} position={[0, 0.25, 0.28]} scale={[0.92, 0.07, 0.02]} />
      <mesh geometry={BOX} material={m.gold} position={[0, 0.3, 0.285]} scale={[0.1, 0.12, 0.02]} />
      <group position={[0, 0.5, -0.27]} rotation={[-o * 1.9, 0, 0]}><mesh geometry={BOX} material={m.pwood} position={[0, 0.05, 0.275]} scale={[0.92, 0.1, 0.56]} castShadow /></group>
      {fl > 0 && <mesh geometry={SPH} material={m.gold} position={[0, 0.45 + 0.05 * fl, 0]} scale={[0.4, 0.14 * fl + 0.01, 0.22]} />}
      {fl > 0 && Array.from({length: 7}).map((_, k) => <mesh key={k} geometry={COIN} material={m.gold} position={[-0.3 + k * 0.1, 0.5 + 0.1 * fl + 0.03 * Math.sin(k * 2), 0.05 * Math.cos(k * 3)]} rotation={[0.6 * Math.sin(k), 0, 0.5 * Math.cos(k)]} />)}
    </group>; })}
  {!ART_ON && (th.piles ?? []).map((p, i) => <group key={'p' + i} position={p.p} scale={p.s}>
    <mesh geometry={CYL} material={m.pwood} position={[0, 0.2, 0]} scale={[0.32, 0.4, 0.32]} castShadow />
    <mesh geometry={SPH} material={m.olive} position={[0, 0.4, 0]} scale={[0.3, 0.12, 0.3]} />
  </group>)}
  {/* oil lamps: flame + glow, lit with the night */}
  <LampGlows m={m} k={th.lamps ?? mood} />
</>;
/** coin stands: a scanned wine barrel whose lid is at the coins' height */
const Stands: React.FC<{m: GreekMats; coins: Coins[]}> = ({m, coins}) => {
  const key = coins.filter((c) => c.p[1] > 0.5).map((c) => c.p.map((v) => v.toFixed(2)).join(',')).join(';');
  const list = useMemo(() => coins.filter((c) => c.p[1] > 0.5).map((c, i) => ({m: 'wine_barrel_01' as const, p: [c.p[0], 0, c.p[2]] as V3, s: (c.p[1] - 0.01) / 0.87, ry: 0.4 + i})), [key]);
  return <PropLayer L={m.L} list={list} />;
};
const LampGlows: React.FC<{m: GreekMats; k: number}> = ({m, k}) => { if (k < 0.02) return null; m.glow.opacity = 0.35 * k;
  return <>{[...GREEK_LAMPS, ...LANTERNS].map((p, i) => <group key={i} position={p}><mesh geometry={SPHS} material={m.flame} scale={[0.05, 0.09, 0.05]} /><mesh geometry={SPHS} material={m.glow} scale={0.22} /></group>)}</>; };
