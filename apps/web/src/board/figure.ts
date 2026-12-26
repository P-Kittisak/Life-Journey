import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Look, Transport } from '@lj/engine';
import type * as THREE from 'three';
import { CLOTH, HAIR, SKIN } from '../lib/look.ts';
import { Kit } from './kit.ts';

export interface FigureParts { body: THREE.BufferGeometry; arm: THREE.BufferGeometry; leg: THREE.BufferGeometry; shoulder: number; hip: number; height: number }
const cache = new Map<string, FigureParts>();
const dark = (c: string, k = 0.78) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

/** A small person with a big head, made from the same choices as the portrait. Stands on y = 0, looks towards +z. */
export function figure(l: Look, rich = false): FigureParts {
  const key = JSON.stringify(l) + rich, old = cache.get(key); if (old) return old;
  const skin = SKIN[l.skin] ?? SKIN[0]!, hair = HAIR[l.hairColor] ?? HAIR[0]!, cloth = CLOTH[l.outfitColor] ?? CLOTH[0]!, robot = l.skin === 7, alien = l.skin === 8;
  const wide = { a: 1.1, b: 0.94, c: 1 }[l.body], k = new Kit(rich ? 2 : 1), white = '#fdfaf4', ink = '#22303c';
  const pants = l.outfit === 1 || l.outfit === 5 ? '#3a4657' : l.outfit === 6 ? '#e9eef4' : dark(cloth, 0.55), sleeve = l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : l.outfit === 1 ? white : cloth;
  const LIFT = 0.55; // the kit darkens things close to the ground; people should not be
  const y0 = (y: number) => y + LIFT;
  const S = robot ? 'metal' : 'skin', C = 'cloth';
  // torso
  if (l.outfit === 3) k.cyl(0.13 * wide, 0.27, 0.36, cloth, 0, y0(0.2), 0, { m: C }); else k.cyl(0.15 * wide, 0.19 * wide, 0.33, l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : cloth, 0, y0(0.23), 0, { m: C });
  if (rich) {
    // shoulders, a neck, a collar, a belt, buttons and pockets
    k.ball(0.15 * wide, l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : cloth, 0, y0(0.545), 0, { sy: 0.42, m: C }).cyl(0.06, 0.07, 0.1, skin, 0, y0(0.54), 0, { m: S }).ring(0.085, 0.018, l.outfit === 1 ? white : dark(cloth, 0.86), 0, y0(0.585), 0.004, { rx: Math.PI / 2, m: C });
    if (l.outfit !== 3) k.cyl(0.193 * wide, 0.195 * wide, 0.035, '#4a3426', 0, y0(0.235), 0).box(0.05, 0.036, 0.02, '#ffc63d', 0, y0(0.235), 0.19 * wide); else for (let i = 0; i < 12; i++) k.cyl(0.012, 0.026, 0.3, dark(cloth, 0.93), Math.cos(i * 0.5236) * 0.215, y0(0.2), Math.sin(i * 0.5236) * 0.215, { rz: Math.cos(i * 0.5236) * 0.33, rx: -Math.sin(i * 0.5236) * 0.33, m: C });
    if (l.outfit !== 1 && l.outfit !== 3) for (let i = 0; i < 3; i++) k.ball(0.011, l.outfit === 4 ? '#ffc63d' : dark(cloth, 0.6), 0, y0(0.34 + i * 0.075), 0.187 * wide - i * 0.008, { sz: 0.5 });
    if (l.outfit === 1) for (const s of [-1, 1]) k.box(0.06, 0.2, 0.024, dark(cloth, 0.84), s * 0.075, y0(0.36), 0.152, { rz: s * 0.24, rx: -0.12, m: C }); if (l.outfit === 0 || l.outfit === 5) k.box(0.07, 0.06, 0.02, dark(cloth, 0.88), 0.085, y0(0.42), 0.148, { ry: 0.45, m: C });
  }
  if (l.outfit === 1) k.box(0.13, 0.25, 0.04, white, 0, y0(0.29), 0.145, { rx: -0.1 }).box(0.045, 0.2, 0.03, '#b32640', 0, y0(0.31), 0.17, { rx: -0.1 });
  if (l.outfit === 2) k.ring(0.13, 0.05, dark(cloth, 0.88), 0, y0(0.55), -0.02, { rx: 1.5 }).box(0.17, 0.09, 0.04, dark(cloth, 0.88), 0, y0(0.29), 0.16);
  if (l.outfit === 4) k.box(0.1, 0.3, 0.04, white, 0, y0(0.26), 0.15, { rx: -0.1 });
  if (l.outfit === 5) k.box(0.08, 0.3, 0.03, cloth, 0, y0(0.25), 0.165, { rx: -0.08 });
  if (l.outfit === 6) k.box(0.16, 0.12, 0.05, cloth, 0, y0(0.34), 0.15).box(0.24, 0.3, 0.12, '#cfd9e4', 0, y0(0.26), -0.18);
  // head
  const hy = y0(0.8), R = 0.3;
  k.ball(R, skin, 0, hy, 0, { sx: 1.02, sy: 0.96, sz: 0.95, m: S });
  if (rich && !robot) { k.ball(0.026, skin, 0, hy - 0.045, 0.288, { sz: 0.8, m: S }); for (const s of [-1, 1]) if (!alien) k.ball(0.032, dark(skin, 0.82), s * (R + 0.018), hy - 0.032, 0.014, { sx: 0.6, m: S }); for (const s of [-1, 1]) if (l.eyes !== 3 && !alien) k.box(0.075, 0.014, 0.016, dark(hair, 0.85), s * 0.105, hy + 0.082, 0.262, { rz: -s * 0.12, m: 'hair' }); }
  if (rich && robot) { k.ring(0.29, 0.012, '#7b8794', 0, hy, 0).box(0.34, 0.1, 0.03, '#22303c', 0, hy - 0.035, 0.248); for (const s of [-1, 1]) k.cyl(0.05, 0.05, 0.04, '#7b8794', s * 0.31, hy - 0.05, 0, { rz: Math.PI / 2 }); }
  for (const s of [-1, 1]) if (!alien) k.ball(0.055, skin, s * R, hy - 0.03, 0, { m: S }); else k.cone(0.07, 0.2, skin, s * 0.33, hy - 0.08, 0, { rz: -s * 1.2, m: S });
  for (const s of [-1, 1]) {
    const ex = s * 0.105, big = alien ? 1.7 : 1;
    if (robot) k.ball(0.05, '#4fe0ff', ex, hy + 0.01, 0.262, { sz: 0.5, glow: true });
    else if (l.eyes === 1) k.box(0.085, 0.022, 0.02, ink, ex, hy + 0.005, 0.27, { rz: s * 0.12 });
    else if (l.eyes === 2) k.ball(0.052, '#ffffff', ex, hy + 0.01, 0.258, { sz: 0.45 }).ball(0.033, ink, ex, hy + 0.01, 0.28, { sz: 0.4 });
    else k.ball(0.04 * big, ink, ex, hy + 0.01, 0.262 - (alien ? 0.02 : 0), { sy: 1.25, sz: 0.5 }).ball(0.013, '#ffffff', ex + 0.012, hy + 0.035, 0.288, { glow: true });
    if (l.eyes === 3) k.box(0.075, 0.018, 0.02, hair, ex, hy + 0.075, 0.262, { rz: -s * 0.25 });
    if (!robot) k.ball(0.035, '#f28b82', s * 0.175, hy - 0.075, 0.222, { sy: 0.6, sz: 0.4 });
  }
  k.box(0.07, 0.016, 0.02, '#a3423c', 0, hy - 0.11, 0.264);
  // hair
  const cap = (h = 0.02) => k.dome(R * 1.07, hair, 0, hy + h, -0.015, { rx: -0.22, m: 'hair' });
  // locks along the edge break up the smooth cap
  if (rich && l.hair !== 6 && l.hair !== 5 && l.extra !== 2) for (let i = 0; i < 26; i++) { const a = -0.5 + (i / 25) * (Math.PI + 1), t = i % 3; k.ball(0.05 + t * 0.008, i % 2 ? hair : dark(hair, 0.86), Math.cos(a) * -0.292, hy + 0.055 - t * 0.016 - Math.max(0, Math.sin(a)) * 0.06, -Math.sin(a) * 0.292 - 0.02, { sy: 1.5, sz: 0.8, m: 'hair' }); }
  if (l.hair !== 6) cap();
  if (l.hair === 0) k.box(0.36, 0.09, 0.09, hair, 0, hy + 0.15, 0.2, { rx: -0.35 });
  if (l.hair === 1) k.ball(0.17, hair, 0.11, hy + 0.21, 0.13, { sx: 1.25, sy: 0.6 }).ball(0.1, hair, -0.16, hy + 0.2, 0.12, { sy: 0.7 });
  if (l.hair === 2) k.ball(R * 1.08, hair, 0, hy - 0.03, -0.07, { sx: 1.06, sz: 0.88 }).box(0.42, 0.09, 0.07, hair, 0, hy + 0.12, 0.215, { rx: -0.3 });
  if (l.hair === 3) k.box(0.5, 0.52, 0.17, hair, 0, hy - 0.4, -0.18).ball(0.15, hair, 0.12, hy + 0.2, 0.14, { sx: 1.3, sy: 0.6 }).ball(0.12, hair, -0.15, hy + 0.18, 0.13, { sy: 0.8 });
  if (l.hair === 4) k.ball(0.14, hair, 0, hy + 0.36, -0.08).ball(0.15, hair, 0, hy + 0.2, 0.15, { sx: 1.5, sy: 0.5 });
  if (l.hair === 5) for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; k.ball(0.115, hair, Math.cos(a) * 0.25, hy + 0.13 + (i % 2) * 0.07, Math.sin(a) * 0.22 - 0.04); }
  if (l.hair === 5) k.ball(0.2, hair, 0, hy + 0.24, -0.02);
  if (l.hair === 6) { if (robot) k.cyl(0.012, 0.012, 0.14, '#8494a8', 0, hy + 0.27, 0).ball(0.045, '#ff5d73', 0, hy + 0.43, 0, { glow: true }); if (alien) for (const s of [-1, 1]) k.cyl(0.012, 0.016, 0.17, skin, s * 0.1, hy + 0.24, 0, { rz: -s * 0.3 }).ball(0.04, '#ffe28a', s * 0.13, hy + 0.43, 0, { glow: true }); }
  // something extra
  if (l.extra === 1) for (const s of [-1, 1]) k.ring(0.075, 0.012, ink, s * 0.105, hy + 0.01, 0.285); if (l.extra === 1) k.box(0.07, 0.014, 0.014, ink, 0, hy + 0.01, 0.292);
  const under = rich && l.hair === 5 ? 0.075 : 0; // room for curls under the cap
  if (l.extra === 2) k.dome(0.325 + under, cloth === '#f4f1ea' ? '#2f7fd1' : dark(cloth, 0.9), 0, hy + 0.08, -0.01).cyl(0.2, 0.2, 0.025, dark(cloth, 0.7), 0, hy + 0.08, 0.22 + under, { sx: 1.1, sz: 0.85 });
  if (l.extra === 3) k.ring(0.155, 0.055, '#ffb52e', 0, y0(0.545), 0, { rx: Math.PI / 2 }).box(0.09, 0.2, 0.05, '#ffb52e', 0.1, y0(0.33), 0.15);
  if (rich && l.extra !== 2) hairy(k, l.hair, hair, hy);
  const arm = new Kit(rich ? 2 : 1), leg = new Kit(rich ? 2 : 1);
  arm.cyl(0.055, 0.05, 0.22, sleeve, 0, LIFT - 0.2, 0, { n: 10, m: C }).ball(0.055, skin, 0, LIFT - 0.22, 0, { m: S });
  if (rich) { arm.ball(0.062, sleeve, 0, LIFT + 0.012, 0, { m: C }).ring(0.05, 0.012, dark(sleeve, 0.85), 0, LIFT - 0.185, 0, { rx: Math.PI / 2, m: C }).ball(0.021, skin, 0, LIFT - 0.215, 0.05, { sy: 1.4, m: S }); for (let i = 0; i < 3; i++) arm.ball(0.02, skin, 0, LIFT - 0.262, 0.026 - i * 0.026, { sy: 1.3, m: S }); }
  leg.cyl(0.07, 0.06, 0.2, l.outfit === 3 ? skin : pants, 0, LIFT - 0.18, 0, { n: 10, m: l.outfit === 3 ? S : C }).ball(0.075, l.outfit === 6 ? '#aebccb' : '#41352f', 0, LIFT - 0.185, 0.02, { sy: 0.65, sz: 1.35 });
  if (rich) { leg.box(0.13, 0.022, 0.21, '#f4efe4', 0, LIFT - 0.235, 0.022).ring(0.062, 0.012, dark(pants, 0.85), 0, LIFT - 0.15, 0, { rx: Math.PI / 2, m: C }); for (let i = 0; i < 3; i++) leg.box(0.05, 0.008, 0.008, '#ffffff', 0, LIFT - 0.147 - i * 0.01, 0.062 + i * 0.018); }
  const done = (kit: Kit) => { const { solid, glow } = kit.build(), g = solid!; if (glow) return joined(g, glow); return g; };
  const down = (g: THREE.BufferGeometry) => { g.translate(0, -LIFT, 0); return g; };
  const parts: FigureParts = { body: down(done(k)), arm: down(done(arm)), leg: down(done(leg)), shoulder: 0.5, hip: 0.235, height: 1.2 };
  cache.set(key, parts); if (cache.size > 40) { const [o, p] = cache.entries().next().value!; cache.delete(o); p.body.dispose(); p.arm.dispose(); p.leg.dispose(); }
  return parts;
}
function joined(a: THREE.BufferGeometry, b: THREE.BufferGeometry) { const g = mergeGeometries([a, b]); a.dispose(); b.dispose(); return g; }

/** Loose locks over the plain shape of a haircut. */
function hairy(k: Kit, style: number, c: string, y: number) {
  const lock = (x: number, dy: number, z: number, s: number, i: number, sy = 1.3) => k.ball(s, i % 2 ? c : dark(c, 0.88), x, y + dy, z, { sy, m: 'hair' });
  if (style === 0) for (let i = 0; i < 7; i++) lock(-0.18 + i * 0.06, 0.17 - Math.abs(i - 3) * 0.012, 0.225 - Math.abs(i - 3) * 0.018, 0.045, i);
  if (style === 1) for (let i = 0; i < 9; i++) lock(-0.14 + i * 0.045, 0.24 + Math.sin(i * 0.8) * 0.035, 0.16 - Math.abs(i - 5) * 0.012, 0.06, i, 0.9);
  if (style === 2) for (let i = 0; i < 13; i++) { const a = -0.25 + (i / 12) * (Math.PI + 0.5); lock(Math.cos(a) * 0.3, -0.19 + (i % 2) * 0.02, -Math.sin(a) * 0.25 - 0.06, 0.055, i, 1.5); }
  if (style === 3) for (let i = 0; i < 9; i++) lock(-0.22 + i * 0.055, -0.36 - (i % 3) * 0.03, -0.2 + (i % 2) * 0.03, 0.05, i, 2.2);
  if (style === 4) for (let i = 0; i < 10; i++) lock(Math.cos(i * 0.628) * 0.1, 0.36 + Math.sin(i * 0.628) * 0.09, -0.03, 0.05, i, 1); if (style === 4) k.ring(0.075, 0.018, '#ff6b86', 0, y + 0.27, -0.06, { rx: 1.4, m: 'cloth' });
  if (style === 5) for (let i = 0; i < 46; i++) { const u = 1 - (i / 45) * 0.95, a = i * 2.4, s = Math.sqrt(1 - u * u); if (Math.sin(a) * s > 0.55 && u < 0.45) continue; lock(Math.cos(a) * s * 0.33, 0.06 + u * 0.33, Math.sin(a) * s * 0.3 - 0.03, 0.062, i, 1); }
}

const rides = new Map<string, { geo: THREE.BufferGeometry; seat: number }>();
/** What people sit in while they cross a road, a rail, the sea or the sky. Drives towards +z. */
export function ride(via: Transport, rich = false): { geo: THREE.BufferGeometry; seat: number } | null {
  if (via === 'walk') return null;
  const old = rides.get(via + rich); if (old) return old;
  const k = new Kit(rich ? 2 : 1), L = 0.5; let seat = 0.2;
  const wheels = (z: number) => { for (const x of [-0.24, 0.24]) k.cyl(0.1, 0.1, 0.08, '#2d3340', x, L + 0.02, z, { rz: Math.PI / 2 }); };
  if (via === 'bus') { k.box(0.52, 0.3, 0.95, '#ffb52e', 0, L + 0.08, 0).box(0.53, 0.07, 0.96, '#ffffff', 0, L + 0.2, 0).box(0.4, 0.05, 0.02, '#fff7d0', 0, L + 0.13, 0.48, { glow: true }); wheels(-0.3); wheels(0.3); seat = 0.3; }
  if (via === 'train') { k.box(0.5, 0.32, 1.2, '#e63f56', 0, L + 0.08, 0).ball(0.24, '#e63f56', 0, L + 0.24, 0.6, { sy: 0.66, sz: 0.9 }).box(0.51, 0.06, 1.2, '#ffffff', 0, L + 0.18, 0); wheels(-0.4); wheels(0.35); seat = 0.32; }
  if (via === 'ship') { k.box(0.5, 0.2, 1.1, '#a8653c', 0, L - 0.08, 0).cone(0.24, 0.5, '#a8653c', 0, L - 0.2, 0.62, { rx: 1.35 }).box(0.56, 0.05, 1.14, '#f3dda3', 0, L + 0.1, 0); seat = 0.06; }
  if (via === 'plane') { k.ball(0.27, '#ffffff', 0, L + 0.2, 0, { sz: 2.4 }).box(1.7, 0.06, 0.32, '#2f7fd1', 0, L + 0.16, 0.05).box(0.6, 0.05, 0.2, '#2f7fd1', 0, L + 0.26, -0.55).box(0.05, 0.3, 0.22, '#2f7fd1', 0, L + 0.3, -0.56).ball(0.1, '#ffb52e', 0, L + 0.2, 0.66); seat = 0.32; }
  if (via === 'spacecraft') { k.ball(0.34, '#e6edf5', 0, L + 0.18, 0, { sz: 1.7, sy: 0.7 }).cone(0.2, 0.36, '#ff7a3c', 0, L, -0.72, { rx: -Math.PI / 2, glow: true }).box(1.1, 0.06, 0.34, '#6d43a8', 0, L + 0.12, -0.2).ring(0.2, 0.03, '#7fe9ff', 0, L + 0.36, 0.05, { rx: Math.PI / 2, glow: true }); seat = 0.32; }
  if (rich) outfit(k, via, L);
  const { solid, glow } = k.build(), geo = glow ? joined(solid!, glow) : solid!; geo.translate(0, -L, 0);
  const r = { geo, seat }; rides.set(via + rich, r); return r;
}
/** Windows, lights, rails and wheels for the vehicles of the finer pictures. */
function outfit(k: Kit, via: Transport, L: number) {
  const hub = (z: number) => { for (const s of [-1, 1]) k.cyl(0.055, 0.055, 0.02, '#c8d3de', s * 0.285, L + 0.055, z, { rz: Math.PI / 2 }).cyl(0.02, 0.02, 0.026, '#4b5566', s * 0.288, L + 0.09, z, { rz: Math.PI / 2 }); };
  if (via === 'bus') { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) k.box(0.012, 0.09, 0.11, '#5f8296', s * 0.262, L + 0.275, -0.36 + i * 0.145, { m: 'glass' }); k.box(0.42, 0.11, 0.012, '#5f8296', 0, L + 0.27, 0.478, { m: 'glass' }); for (const s of [-1, 1]) k.ball(0.032, '#fff3c4', s * 0.19, L + 0.14, 0.475, { sz: 0.4, glow: true }).box(0.05, 0.03, 0.012, '#ff4d4d', s * 0.19, L + 0.14, -0.478, { glow: true }).box(0.03, 0.05, 0.015, '#23272e', s * 0.29, L + 0.3, 0.44); k.box(0.5, 0.04, 0.03, '#c8d3de', 0, L + 0.07, 0.485).box(0.36, 0.02, 0.6, '#ffd98a', 0, L + 0.378, -0.05); hub(-0.3); hub(0.3); }
  if (via === 'train') { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(0.012, 0.09, 0.1, '#5f8296', s * 0.252, L + 0.275, -0.5 + i * 0.145, { m: 'glass' }); k.ball(0.17, '#33475a', 0, L + 0.31, 0.68, { sy: 0.5, sz: 0.8, m: 'glass' }); for (const s of [-1, 1]) k.ball(0.028, '#fff3c4', s * 0.13, L + 0.17, 0.79, { glow: true }).box(0.02, 0.02, 1.2, '#ffc63d', s * 0.253, L + 0.13, 0); k.box(0.3, 0.03, 0.9, '#c8d3de', 0, L + 0.395, -0.08).cyl(0.007, 0.007, 0.16, '#4b5566', 0, L + 0.42, -0.2, { rz: 0.5, n: 6 }).cyl(0.007, 0.007, 0.16, '#4b5566', 0, L + 0.5, -0.2, { rz: -0.5, n: 6 }).box(0.34, 0.012, 0.03, '#4b5566', 0, L + 0.62, -0.2); hub(-0.4); hub(0.35); }
  if (via === 'ship') { for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) k.cyl(0.007, 0.007, 0.09, '#6b4a35', s * 0.265, L + 0.14, -0.5 + i * 0.14, { n: 6 }); k.box(0.012, 0.012, 1.02, '#6b4a35', s * 0.265, L + 0.23, 0).box(0.012, 0.03, 1.12, '#ffffff', s * 0.254, L + 0.03, 0); } k.cyl(0.014, 0.02, 0.9, '#6b4a35', 0, L + 0.12, -0.22).box(0.012, 0.52, 0.62, '#ffffff', 0, L + 0.4, -0.2, { m: 'cloth', rx: -0.05 }).box(0.014, 0.1, 0.62, '#ff5d73', 0, L + 0.6, -0.21, { m: 'cloth', rx: -0.05 }).box(0.008, 0.07, 0.15, '#ffc63d', 0, L + 0.98, -0.3, { m: 'cloth' }).box(0.22, 0.16, 0.22, '#fff6e2', 0, L + 0.15, -0.42).box(0.25, 0.025, 0.25, '#2f7fd1', 0, L + 0.31, -0.42).box(0.12, 0.07, 0.012, '#5f8296', 0, L + 0.2, -0.306, { m: 'glass' }).ring(0.05, 0.016, '#ff7a3c', 0.255, L + 0.1, 0.25, { ry: Math.PI / 2 }); }
  if (via === 'plane') { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) k.box(0.012, 0.045, 0.04, '#33475a', s * 0.262, L + 0.24, -0.27 + i * 0.09, { m: 'glass' }); k.ball(0.14, '#33475a', 0, L + 0.33, 0.44, { sy: 0.6, m: 'glass' }).box(0.03, 0.03, 1.1, '#2f7fd1', 0, L + 0.45, -0.05); for (const s of [-1, 1]) k.cyl(0.07, 0.06, 0.26, '#e6edf5', s * 0.48, L - 0.02, 0.14, { rx: Math.PI / 2 }).cyl(0.05, 0.05, 0.02, '#23272e', s * 0.48, L + 0.1, 0.275, { rx: Math.PI / 2 }).box(0.07, 0.07, 0.24, '#ffb52e', s * 0.83, L + 0.17, 0.02).ball(0.02, s > 0 ? '#5fe08a' : '#ff4d4d', s * 0.88, L + 0.2, 0.12, { glow: true }).box(0.5, 0.012, 0.03, '#ffffff', s * 0.55, L + 0.225, -0.07); for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [0, 0.4]] as const) k.cyl(0.04, 0.04, 0.03, '#23272e', x, L - 0.1, z, { rz: Math.PI / 2 }).cyl(0.01, 0.01, 0.1, '#c8d3de', x, L - 0.08, z, { n: 6 }); }
  if (via === 'spacecraft') { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.ball(0.032, '#bff3ff', s * 0.32, L + 0.2, -0.2 + i * 0.12, { glow: true }); k.ball(0.2, '#33475a', 0, L + 0.32, 0.26, { sy: 0.6, m: 'glass' }).cyl(0.15, 0.2, 0.14, '#7b8794', 0, L + 0.11, -0.6, { rx: Math.PI / 2 }); for (const s of [-1, 1]) k.cyl(0.05, 0.06, 0.4, '#c8d3de', s * 0.55, L - 0.05, -0.25, { rx: Math.PI / 2 }).cone(0.05, 0.14, '#ff9a4a', s * 0.55, L + 0.08, -0.52, { rx: -Math.PI / 2, glow: true }).box(0.03, 0.2, 0.2, '#8f6fd1', s * 0.3, L + 0.3, -0.42, { rz: -s * 0.4 }); k.ring(0.345, 0.012, '#7b8794', 0, L + 0.18, 0.15, { sy: 0.7 }); }
}
