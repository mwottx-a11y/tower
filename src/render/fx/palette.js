// Linear-light colours, made once, shared by every effect.
import * as THREE from 'three';
import { C } from '../kit.js';
import { GOODS } from '../../data/goods.js';
const lin = hex => { const c = new THREE.Color(hex); return { r: c.r, g: c.g, b: c.b }; };
export const K = {
  white: { r: 1, g: 1, b: 1 }, warm: lin(0xfff0cf), gold: lin(C.gold), brass: lin(C.brass), amber: lin(0xff9a2e), orange: lin(C.orange), ember: lin(0xff5a1c), red: lin(0xff2a2a), blood: lin(C.blood), rust: lin(0x7a2410),
  coral: lin(C.coral), apple: lin(C.apple), lavender: lin(C.lavender), pink: lin(C.pink), green: lin(C.green), deep: lin(0x0c8a55), moon: lin(C.moon), shine: lin(C.shine), blue: lin(0x5aa8ff), violet: lin(0x8a5cff), ice: lin(0xd8f4ff), harvest: lin(0xffd48a), honey: { r: 1, g: 0.5, b: 0.1 },
  foam: lin(0xfff8e6), silver: lin(C.silver), steel: lin(0x8fa3bf),
  steam: lin(0xdfe9f2), smoke: lin(0x4a4658), soot: lin(0x1d1a24), ash: lin(0x9a948c), ashDark: lin(0x5b5650), dust: lin(0xb5a08c), bat: lin(0x1a1024), fur: lin(0x6e5a4e), black: lin(0x07060c), ink: lin(0x0a1836), ivory: lin(C.ivory), citrus: lin(0xffa03c), lime: lin(0xc8f060), badText: lin(0xff8a72),
};
export const GOOD = Object.fromEntries(Object.keys(GOODS).map(k => [k, lin(GOODS[k].color)]));
export const SHIRTS = [lin(0xff7a62), lin(0xa9e86f), lin(0xb79cff), lin(0xffc48a), { r: 0.72, g: 0.66, b: 0.55 }, lin(0x7fb0ff), lin(0xf59ab4)];
export const ARC = { r: 0.5, g: 0.5, b: 1 };
/** What a capsule glows: the goods' colours, taken deeper so they survive the bloom. */
export const BEAD = { moonlight: { r: 0.2, g: 0.4, b: 1 }, ash: { r: 0.62, g: 0.42, b: 0.26 }, shine: { r: 0.03, g: 0.95, b: 0.6 }, cocktail: { r: 1, g: 0.2, b: 0.06 }, silver: { r: 0.78, g: 0.84, b: 1 } };
