import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Look, Transport } from '@lj/engine';
import type * as THREE from 'three';
import { CLOTH, HAIR, SKIN } from '../lib/look.ts';
import { Kit } from './kit.ts';

export interface FigureParts { body: THREE.BufferGeometry; arm: THREE.BufferGeometry; leg: THREE.BufferGeometry; shoulder: number; hip: number; height: number }
const cache = new Map<string, FigureParts>();
const dark = (c: string, k = 0.78) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

/** A small person with a big head, made from the same choices as the portrait. Stands on y = 0, looks towards +z. */
export function figure(l: Look): FigureParts {
  const key = JSON.stringify(l), old = cache.get(key); if (old) return old;
  const skin = SKIN[l.skin] ?? SKIN[0]!, hair = HAIR[l.hairColor] ?? HAIR[0]!, cloth = CLOTH[l.outfitColor] ?? CLOTH[0]!, robot = l.skin === 7, alien = l.skin === 8;
  const wide = { a: 1.1, b: 0.94, c: 1 }[l.body], k = new Kit(1), white = '#fdfaf4', ink = '#22303c';
  const pants = l.outfit === 1 || l.outfit === 5 ? '#3a4657' : l.outfit === 6 ? '#e9eef4' : dark(cloth, 0.55), sleeve = l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : l.outfit === 1 ? white : cloth;
  const LIFT = 0.55; // the kit darkens things close to the ground; people should not be
  const y0 = (y: number) => y + LIFT;
  // torso
  if (l.outfit === 3) k.cyl(0.13 * wide, 0.27, 0.36, cloth, 0, y0(0.2), 0); else k.cyl(0.15 * wide, 0.19 * wide, 0.33, l.outfit === 5 || l.outfit === 6 ? '#f4f7fa' : cloth, 0, y0(0.23), 0);
  if (l.outfit === 1) k.box(0.13, 0.25, 0.04, white, 0, y0(0.29), 0.145, { rx: -0.1 }).box(0.045, 0.2, 0.03, '#b32640', 0, y0(0.31), 0.17, { rx: -0.1 });
  if (l.outfit === 2) k.ring(0.13, 0.05, dark(cloth, 0.88), 0, y0(0.55), -0.02, { rx: 1.5 }).box(0.17, 0.09, 0.04, dark(cloth, 0.88), 0, y0(0.29), 0.16);
  if (l.outfit === 4) k.box(0.1, 0.3, 0.04, white, 0, y0(0.26), 0.15, { rx: -0.1 });
  if (l.outfit === 5) k.box(0.08, 0.3, 0.03, cloth, 0, y0(0.25), 0.165, { rx: -0.08 });
  if (l.outfit === 6) k.box(0.16, 0.12, 0.05, cloth, 0, y0(0.34), 0.15).box(0.24, 0.3, 0.12, '#cfd9e4', 0, y0(0.26), -0.18);
  // head
  const hy = y0(0.8), R = 0.3;
  k.ball(R, skin, 0, hy, 0, { sx: 1.02, sy: 0.96, sz: 0.95 });
  for (const s of [-1, 1]) if (!alien) k.ball(0.055, skin, s * R, hy - 0.03, 0); else k.cone(0.07, 0.2, skin, s * 0.33, hy - 0.08, 0, { rz: -s * 1.2 });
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
  const cap = (h = 0.02) => k.dome(R * 1.07, hair, 0, hy + h, -0.015, { rx: -0.22 });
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
  if (l.extra === 2) k.dome(0.325, cloth === '#f4f1ea' ? '#2f7fd1' : dark(cloth, 0.9), 0, hy + 0.08, -0.01).cyl(0.2, 0.2, 0.025, dark(cloth, 0.7), 0, hy + 0.08, 0.22, { sx: 1.1, sz: 0.85 });
  if (l.extra === 3) k.ring(0.155, 0.055, '#ffb52e', 0, y0(0.545), 0, { rx: Math.PI / 2 }).box(0.09, 0.2, 0.05, '#ffb52e', 0.1, y0(0.33), 0.15);
  const arm = new Kit(1), leg = new Kit(1);
  arm.cyl(0.055, 0.05, 0.22, sleeve, 0, LIFT - 0.2, 0, { n: 10 }).ball(0.055, skin, 0, LIFT - 0.22, 0);
  leg.cyl(0.07, 0.06, 0.2, l.outfit === 3 ? skin : pants, 0, LIFT - 0.18, 0, { n: 10 }).ball(0.075, l.outfit === 6 ? '#aebccb' : '#41352f', 0, LIFT - 0.185, 0.02, { sy: 0.65, sz: 1.35 });
  const done = (kit: Kit) => { const { solid, glow } = kit.build(), g = solid!; if (glow) return joined(g, glow); return g; };
  const down = (g: THREE.BufferGeometry) => { g.translate(0, -LIFT, 0); return g; };
  const parts: FigureParts = { body: down(done(k)), arm: down(done(arm)), leg: down(done(leg)), shoulder: 0.5, hip: 0.235, height: 1.2 };
  cache.set(key, parts); if (cache.size > 40) { const [o, p] = cache.entries().next().value!; cache.delete(o); p.body.dispose(); p.arm.dispose(); p.leg.dispose(); }
  return parts;
}
function joined(a: THREE.BufferGeometry, b: THREE.BufferGeometry) { const g = mergeGeometries([a, b]); a.dispose(); b.dispose(); return g; }

const rides = new Map<string, { geo: THREE.BufferGeometry; seat: number }>();
/** What people sit in while they cross a road, a rail, the sea or the sky. Drives towards +z. */
export function ride(via: Transport): { geo: THREE.BufferGeometry; seat: number } | null {
  if (via === 'walk') return null;
  const old = rides.get(via); if (old) return old;
  const k = new Kit(1), L = 0.5; let seat = 0.2;
  const wheels = (z: number) => { for (const x of [-0.24, 0.24]) k.cyl(0.1, 0.1, 0.08, '#2d3340', x, L + 0.02, z, { rz: Math.PI / 2 }); };
  if (via === 'bus') { k.box(0.52, 0.3, 0.95, '#ffb52e', 0, L + 0.08, 0).box(0.53, 0.07, 0.96, '#ffffff', 0, L + 0.2, 0).box(0.4, 0.05, 0.02, '#fff7d0', 0, L + 0.13, 0.48, { glow: true }); wheels(-0.3); wheels(0.3); seat = 0.3; }
  if (via === 'train') { k.box(0.5, 0.32, 1.2, '#e63f56', 0, L + 0.08, 0).ball(0.24, '#e63f56', 0, L + 0.24, 0.6, { sy: 0.66, sz: 0.9 }).box(0.51, 0.06, 1.2, '#ffffff', 0, L + 0.18, 0); wheels(-0.4); wheels(0.35); seat = 0.32; }
  if (via === 'ship') { k.box(0.5, 0.2, 1.1, '#a8653c', 0, L - 0.08, 0).cone(0.24, 0.5, '#a8653c', 0, L - 0.2, 0.62, { rx: 1.35 }).box(0.56, 0.05, 1.14, '#f3dda3', 0, L + 0.1, 0); seat = 0.06; }
  if (via === 'plane') { k.ball(0.27, '#ffffff', 0, L + 0.2, 0, { sz: 2.4 }).box(1.7, 0.06, 0.32, '#2f7fd1', 0, L + 0.16, 0.05).box(0.6, 0.05, 0.2, '#2f7fd1', 0, L + 0.26, -0.55).box(0.05, 0.3, 0.22, '#2f7fd1', 0, L + 0.3, -0.56).ball(0.1, '#ffb52e', 0, L + 0.2, 0.66); seat = 0.32; }
  if (via === 'spacecraft') { k.ball(0.34, '#e6edf5', 0, L + 0.18, 0, { sz: 1.7, sy: 0.7 }).cone(0.2, 0.36, '#ff7a3c', 0, L, -0.72, { rx: -Math.PI / 2, glow: true }).box(1.1, 0.06, 0.34, '#6d43a8', 0, L + 0.12, -0.2).ring(0.2, 0.03, '#7fe9ff', 0, L + 0.36, 0.05, { rx: Math.PI / 2, glow: true }); seat = 0.32; }
  const { solid, glow } = k.build(), geo = glow ? joined(solid!, glow) : solid!; geo.translate(0, -L, 0);
  const r = { geo, seat }; rides.set(via, r); return r;
}
