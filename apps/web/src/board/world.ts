import { type Board, type BoardNode, isOpen, type Transport } from '@lj/engine';
import * as THREE from 'three';
import { engine } from '../lib/engine.ts';
import { Kit, seeded } from './kit.ts';
import { DETAILS } from './details.ts';
import { LANDMARKS } from './landmarks.ts';
import type { Detail } from './quality.ts';
import { type Biome, LAND, THEMES, TILE_COLORS } from './themes.ts';

export interface BuiltWorld {
  id: string; terrain: THREE.BufferGeometry | null; sea: THREE.BufferGeometry | null; solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null; greens: THREE.BufferGeometry | null; greensGlow: THREE.BufferGeometry | null; cover: THREE.BufferGeometry | null; icons: THREE.BufferGeometry;
  nodes: BoardNode[]; at: Map<string, THREE.Vector3>; center: THREE.Vector3; span: number; tops: Map<string, number>;
}
export const SEA_Y = -0.3;
const LIFT: Record<string, number> = { floating: 1.7, skykingdom: 2.7 };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (t: number) => t * t * (3 - 2 * t);
const step = (a: number, b: number, v: number) => smooth(Math.min(1, Math.max(0, (v - a) / (b - a))));
function noise(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; }
const wobble = (x: number, y: number) => noise(x * 0.45, y * 0.45) * 0.65 + noise(x * 1.3, y * 1.3) * 0.35;

const cache = new Map<string, BuiltWorld>();
/** All still parts of one board, melted into a handful of meshes. `found` decides which hidden places exist yet. */
export function buildWorld(id: string, found: string[], detail: Detail): BuiltWorld {
  const board = engine.x.boards.get(id)!, hidden = board.world.locations.filter((l) => l.hidden && found.includes(l.id)).map((l) => l.id).join();
  const key = `${id}:${detail}:${hidden}`;
  let w = cache.get(key);
  if (!w) {
    w = make(board, found, detail); cache.set(key, w);
    // two boards are kept: the one being looked at and the last one
    if (cache.size > 3) { const [old, g] = cache.entries().next().value!; cache.delete(old); for (const k of ['terrain', 'sea', 'solid', 'glow', 'greens', 'greensGlow', 'cover', 'icons'] as const) g[k]?.dispose(); }
  }
  return w;
}

interface Road { pts: THREE.Vector3[]; via: Transport }
function make(board: Board, found: string[], detail: Detail): BuiltWorld {
  const { world } = board, theme = THEMES[world.id]!, space = !!world.space, open = (id: string) => isOpen(board, id, found);
  const nodes = [...board.nodes.values()].filter((n) => open(n.id)), places = nodes.filter((n) => n.kind === 'place'), tiles = nodes.filter((n) => n.kind !== 'place');
  const at = new Map<string, THREE.Vector3>(), tops = new Map<string, number>();
  for (const p of places) at.set(p.id, new THREE.Vector3(p.x, LIFT[p.id] ?? 0, p.z));
  const roads: Road[] = [];
  for (const r of world.roads) {
    if (!open(r.a) || !open(r.b)) continue;
    const a = at.get(r.a)!, b = at.get(r.b)!, chain = [a];
    for (let i = 1; i <= r.tiles; i++) { const n = board.nodes.get(`${r.a}~${r.b}~${i}`)!, v = new THREE.Vector3(n.x, a.y + (b.y - a.y) * smooth(i / (r.tiles + 1)), n.z); at.set(n.id, v); chain.push(v); }
    chain.push(b);
    roads.push({ pts: new THREE.CatmullRomCurve3(chain, false, 'centripetal').getSpacedPoints(Math.ceil(a.distanceTo(b) * 3)), via: r.via });
  }
  const biomeOf = (id: string): Biome => (space ? 'none' : theme.biomes[id] ?? 'grass');

  // each place's buildings go to the side with the most room, so that no road runs through them
  const spots = new Map<string, { x: number; z: number }>(), fixed = (id: string) => biomeOf(id) === 'none';
  for (const p of places) {
    if (fixed(p.id)) { spots.set(p.id, { x: 0, z: 0 }); continue; }
    let best = -1e9, pick = 0;
    for (let a = -1.75; a <= 1.76; a += 0.125) {
      const cx = p.x + Math.sin(a) * 2.9, cz = p.z - 0.15 - Math.max(0, Math.cos(a)) * 1.75;
      let room = 9;
      for (const q of [...tiles.map((t) => at.get(t.id)!), ...roads.flatMap((r) => r.pts.filter((_v, i) => i % 3 === 0))]) if (Math.hypot(q.x - p.x, q.z - p.z) > 0.9) room = Math.min(room, Math.hypot(Math.max(0, Math.abs(q.x - cx) - 1.75), Math.max(0, Math.abs(q.z - cz) - 0.8)));
      const score = Math.min(room, 0.9) * 4 - Math.abs(a) * 0.55;
      if (score > best) { best = score; pick = a; }
    }
    spots.set(p.id, { x: Math.sin(pick) * 2.9, z: 1.65 - Math.max(0, Math.cos(pick)) * 1.75 });
  }

  // ---- shape of the land: how far inside the coast a point is. Above zero is land.
  const pads = places.filter((p) => !fixed(p.id)).map((p) => ({ x: p.x + spots.get(p.id)!.x * 0.5, z: p.z - 0.8 + spots.get(p.id)!.z * 0.4, px: p.x, pz: p.z, id: p.id }));
  const trails = roads.filter((r) => ['bus', 'train', 'walk'].includes(r.via)).flatMap((r) => r.pts.filter((v, i) => i % 2 === 0 && v.y < 0.4));
  const inside = (x: number, z: number) => {
    let f = -1;
    for (const p of pads) f = Math.max(f, 1 - Math.hypot((x - p.x) / 4.7, (z - p.z) / 4.1), 1 - Math.hypot(x - p.px, z - p.pz) / 3.1);
    for (const v of trails) f = Math.max(f, 0.72 - Math.hypot(x - v.x, z - v.z) / 2.6);
    return f + (wobble(x, z) - 0.5) * 0.34 - 0.06;
  };
  const clear = (x: number, z: number) => { let d = 9; for (const n of nodes) { const v = at.get(n.id)!; d = Math.min(d, Math.hypot(v.x - x, v.z - z)); } return d; };
  const height = (x: number, z: number, f = inside(x, z)) => -1 + step(-0.35, 0.13, f) * 1 + step(0.3, 0.7, f) * wobble(x + 40, z) * 0.3 * step(1, 2.4, clear(x, z)) - 0.012;
  const xs = places.map((p) => p.x), zs = places.map((p) => p.z), center = new THREE.Vector3((Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2 - 0.6);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 9;

  const land = (x: number, z: number) => {
    let total = 0; const top = new THREE.Color(0, 0, 0), edge = new THREE.Color(0, 0, 0);
    for (const p of pads) { const w = 1 / (0.15 + Math.hypot(x - p.px, z - p.pz)) ** 5, c = LAND[biomeOf(p.id)]; total += w; top.add(new THREE.Color(c[0]).multiplyScalar(w)); edge.add(new THREE.Color(c[1]).multiplyScalar(w)); }
    return [top.multiplyScalar(1 / total), edge.multiplyScalar(1 / total)] as const;
  };
  let terrain: THREE.BufferGeometry | null = null, sea: THREE.BufferGeometry | null = null;
  if (theme.sea) {
    const n = detail > 1 ? 230 : detail ? 150 : 104, half = span / 2 + 3; terrain = new THREE.PlaneGeometry(half * 2, half * 2, n, n).rotateX(-Math.PI / 2).translate(center.x, 0, center.z); terrain.deleteAttribute('uv');
    const pos = terrain.getAttribute('position') as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), f = inside(x, z), h = f > -0.4 ? height(x, z, f) : -1; pos.setY(i, h);
      const [top, edge] = land(x, z), c = edge.lerp(top, step(0.1, 0.24, f)).multiplyScalar(0.9 + wobble(x * 2, z * 2) * 0.2); c.toArray(col, i * 3);
    }
    terrain.setAttribute('color', new THREE.BufferAttribute(col, 3)); terrain.computeVertexNormals();

    const m = detail ? 170 : 110, reach = 95; sea = new THREE.PlaneGeometry(2, 2, m, m).rotateX(-Math.PI / 2); sea.deleteAttribute('uv');
    const sp = sea.getAttribute('position') as THREE.BufferAttribute, shore = new Float32Array(sp.count), curve = (u: number) => reach * (0.24 * u + 0.76 * u ** 3 * Math.abs(u));
    for (let i = 0; i < sp.count; i++) { const x = center.x + curve(sp.getX(i)), z = center.z + curve(sp.getZ(i)); sp.setXYZ(i, x, SEA_Y, z); shore[i] = Math.abs(x - center.x) < half && Math.abs(z - center.z) < half ? inside(x, z) : -1; }
    sea.setAttribute('shore', new THREE.BufferAttribute(shore, 1));
  }

  // ---- buildings, tiles, roads
  const k = new Kit(detail), rich = detail > 1, green = new Kit(rich ? 2 : 0), cover = new Kit(rich ? 2 : 0);
  for (const p of places) {
    const v = at.get(p.id)!, s = spots.get(p.id)!, scale = fixed(p.id) ? 1 : 0.88;
    k.group(v.x + s.x, v.y, v.z + s.z, () => { LANDMARKS[p.id]!(k); if (rich) DETAILS[p.id]?.(k); }, 0, scale);
    green.group(v.x, v.y, v.z, () => { green.cyl(1.02, 1.1, 0.1, '#ffffff', 0, 0, 0, { n: 32 }).cyl(0.86, 0.86, 0.03, theme.accent, 0, 0.1, 0, { n: 32 }).cyl(0.72, 0.72, 0.02, '#ffffff', 0, 0.13, 0, { n: 32, m: 'paving' }); if (rich) { green.ring(1.02, 0.022, '#ffffff', 0, 0.095, 0, { rx: Math.PI / 2 }).ring(0.79, 0.012, '#ffd260', 0, 0.133, 0, { rx: Math.PI / 2 }).cyl(1.13, 1.17, 0.045, '#b9b4ab', 0, 0, 0, { m: 'brick' }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.39; green.ball(0.026, '#fff0b8', Math.cos(a) * 0.94, 0.112, Math.sin(a) * 0.94, { sy: 0.6, glow: true }); } } });
    tops.set(p.id, 0.15);
  }
  for (const n of tiles) {
    const v = at.get(n.id)!, wet = !space && v.y < 0.2 && inside(v.x, v.z) < 0.1, c = TILE_COLORS[n.kind]!;
    green.group(v.x, v.y, v.z, () => {
      if (wet) { green.cyl(0.66, 0.7, 0.2, '#e8d3ac', 0, -0.26, 0, { n: 16 }); if (rich) { for (let i = 0; i < 9; i++) green.rock(0.12 + (i % 3) * 0.04, '#b9ab90', Math.cos(i * 0.7) * 0.69, -0.24, Math.sin(i * 0.7) * 0.69); for (let i = 0; i < 4; i++) green.cyl(0.035, 0.04, 0.34, '#8a5f43', Math.cos(i * 1.571 + 0.5) * 0.61, -0.24, Math.sin(i * 1.571 + 0.5) * 0.61); } }
      if (space) green.ring(0.62, 0.035, c, 0, 0.02, 0, { rx: Math.PI / 2, glow: true });
      if (v.y > 0.3) green.ball(0.6, '#ffffff', 0, -0.28, 0, { sy: 0.45 }).ball(0.4, '#ffffff', 0.4, -0.3, 0.1, { sy: 0.45 });
      green.cyl(0.54, 0.58, 0.13, '#ffffff', 0, -0.02, 0, { n: 24 }).cyl(0.47, 0.47, 0.03, c, 0, 0.11, 0, { n: 24 }); if (rich) green.ring(0.545, 0.018, '#ffffff', 0, 0.108, 0, { rx: Math.PI / 2 }).ring(0.475, 0.008, '#ffe9b0', 0, 0.139, 0, { rx: Math.PI / 2, m: 'gold' });
    });
    tops.set(n.id, 0.145);
  }
  for (const r of roads) for (const [i, v] of r.pts.entries()) {
    const next = r.pts[i + 1] ?? r.pts[i - 1]!, ry = -Math.atan2(next.z - v.z, next.x - v.x) + (r.pts[i + 1] ? 0 : Math.PI);
    green.group(v.x, v.y, v.z, () => {
      if (rich && roadside(green, r.via, i, v.y, clear(v.x, v.z) < 0.95 || i < 3 || i > r.pts.length - 4)) return;
      if (r.via === 'bus') { green.box(0.42, 0.03, 0.5, '#8b909c', 0, 0, 0); if (i % 2) green.box(0.2, 0.035, 0.04, '#fff3c4', 0, 0, 0); }
      else if (r.via === 'train') { green.box(0.1, 0.03, 0.5, '#8a5f43', 0, 0, 0); for (const s of [-0.16, 0.16]) green.box(0.4, 0.05, 0.035, '#9aa7b4', 0, 0.01, s); }
      else if (r.via === 'walk') { if (v.y < 0.2) green.box(0.42, 0.025, 0.36, '#dcc9a8', 0, 0, 0); else if (i % 2) green.ball(0.16, '#ffffff', 0, -0.05, 0, { sy: 0.5 }); }
      else if (r.via === 'ship') { if (i % 2) green.ball(0.07, i % 4 === 1 ? '#ff5d73' : '#ffffff', 0, SEA_Y + 0.04, 0); }
      else if (r.via === 'plane') { if (i % 2) green.box(0.24, 0.03, 0.07, '#ffffff', 0, inside(v.x, v.z) > 0.1 ? 0 : SEA_Y + 0.03, 0); }
      else if (i % 2) green.ball(0.055, '#8fd8ff', 0, 0, 0, { glow: true });
    }, ry);
  }
  // ---- plants, wherever nothing else stands
  if (theme.sea) {
    const rnd = seeded(world.id.length * 7919 + 13), taken: [number, number][] = [], want = detail ? 170 : 85;
    const built = places.filter((p) => !fixed(p.id)).map((p) => ({ x: p.x + spots.get(p.id)!.x, z: p.z + spots.get(p.id)!.z - 1.85 }));
    for (let tries = 0; tries < 3200 && taken.length < want; tries++) {
      const x = center.x + (rnd() - 0.5) * span, z = center.z + (rnd() - 0.5) * span, f = inside(x, z);
      if (f < 0.17 || clear(x, z) < 1.25 || built.some((b) => Math.abs(b.x - x) < 2.5 && Math.abs(b.z - z) < 1.6) || trails.some((v) => Math.hypot(v.x - x, v.z - z) < 0.78) || taken.some(([a, b]) => Math.hypot(a - x, b - z) < 0.55)) continue;
      // nothing tall right in front of a pad: it would hide the pieces standing there
      if (places.some((p) => Math.abs(p.x - x) < 1.1 && z > p.z && z - p.z < 2.4)) continue;
      taken.push([x, z]);
      const p = pads.reduce((a, b) => (Math.hypot(a.px - x, a.pz - z) < Math.hypot(b.px - x, b.pz - z) ? a : b)), y = height(x, z, f), s = 0.7 + rnd() * 0.55, v = rnd();
      green.group(x, y, z, () => plant(green, biomeOf(p.id), s, v, f));
    }
    // ---- grass, flowers, shells and pebbles close to the ground: too small to throw a shadow worth its price
    if (rich) for (let i = 0; i < 9000; i++) {
      const x = center.x + (rnd() - 0.5) * span, z = center.z + (rnd() - 0.5) * span, f = inside(x, z), v = rnd(), u = rnd();
      if (f < 0.09 || clear(x, z) < 1.2 * (0.6 + 0.4 * Number(v < 0.9)) || trails.some((t) => Math.abs(t.x - x) < 0.42 && Math.abs(t.z - z) < 0.42) || noise(x * 1.1 + 7, z * 1.1) < 0.36) continue;
      const p = pads.reduce((a, b) => (Math.hypot(a.px - x, a.pz - z) < Math.hypot(b.px - x, b.pz - z) ? a : b)), y = height(x, z, f) - 0.005;
      undergrowth(cover, biomeOf(p.id), x, y, z, v, u, f);
    }
  }
  const built = k.build(), g = green.build();
  return { id: world.id, terrain, sea, solid: built.solid, glow: built.glow, greens: g.solid, greensGlow: g.glow, cover: cover.build().solid, icons: iconQuads(tiles, at), nodes, at, center, span, tops };
}

/** One step of a road with kerbs, gravel, bolts and lamps; nothing tall where it is `busy`. False when the plain version will do. */
function roadside(k: Kit, via: Transport, i: number, y: number, busy: boolean) {
  if (via === 'bus') {
    k.box(0.44, 0.03, 0.46, '#747a86', 0, 0, 0, { m: 'road' }); for (const s of [-1, 1]) k.box(0.44, 0.045, 0.045, i % 2 ? '#d9dde2' : '#b9c0c8', 0, 0, s * 0.25, { m: 'paving' }).box(0.44, 0.032, 0.014, '#f4f4ee', 0, 0, s * 0.205); if (i % 2) k.box(0.2, 0.033, 0.026, '#ffdf7a', 0, 0, 0);
    if (i % 5 === 3 && !busy) { k.cyl(0.012, 0.018, 0.56, '#4b5566', 0, 0, 0.32, { m: 'metal' }).box(0.018, 0.014, 0.15, '#4b5566', 0, 0.55, 0.26).box(0.04, 0.016, 0.07, '#ffeab8', 0, 0.538, 0.2, { glow: true }); }
    return true;
  }
  if (via === 'train') {
    k.cyl(0.27, 0.34, 0.03, '#a39c93', 0, -0.012, 0, { n: 8, m: 'rock', sx: 0.72 }); for (const d of [-0.11, 0.06]) { k.box(0.06, 0.032, 0.48, '#7d5639', d, 0.01, 0); for (const s of [-0.16, 0.16]) k.box(0.045, 0.012, 0.07, '#4b5566', d, 0.038, s); }
    for (const s of [-0.16, 0.16]) k.box(0.42, 0.012, 0.04, '#7b8794', 0, 0.044, s).box(0.42, 0.03, 0.012, '#7b8794', 0, 0.05, s).box(0.42, 0.012, 0.028, '#dfe7ea', 0, 0.076, s);
    if (i % 7 === 5 && !busy) k.cyl(0.012, 0.016, 0.5, '#4b5566', 0, 0, 0.36, { m: 'metal' }).box(0.05, 0.13, 0.05, '#2b2f3a', 0, 0.44, 0.36).ball(0.018, '#ff4d4d', 0.026, 0.54, 0.36, { glow: true }).ball(0.018, '#5fe08a', 0.026, 0.48, 0.36, { glow: true });
    return true;
  }
  if (via === 'walk' && y < 0.2) { k.box(0.42, 0.025, 0.34, '#dcc9a8', 0, 0, 0, { m: 'paving' }); for (const s of [-1, 1]) if ((i + s) % 2) k.rock(0.05, '#b9ab90', 0.05 * s, 0.01, s * 0.2); return true; }
  if (via === 'ship') { if (i % 2) { const c = i % 4 === 1 ? '#ff5d73' : '#ffffff'; k.cyl(0.05, 0.075, 0.08, c, 0, SEA_Y, 0).ring(0.07, 0.014, '#2b2f3a', 0, SEA_Y + 0.03, 0, { rx: Math.PI / 2 }).cyl(0.008, 0.008, 0.09, '#4b5566', 0, SEA_Y + 0.08, 0).ball(0.018, '#fff0b8', 0, SEA_Y + 0.18, 0, { glow: true }); } return true; }
  return false;
}
/** Something small for one spot of open ground. */
function undergrowth(k: Kit, b: Biome, x: number, y: number, z: number, v: number, u: number, f: number) {
  const beach = f < 0.2 || b === 'sand';
  if (b === 'snow' || b === 'ice') { if (v > 0.93) k.ball(0.09 + u * 0.12, '#ffffff', x, y, z, { sy: 0.35, m: 'snow' }); else if (v < 0.05) k.blades(x, y, z, 0.12 + u * 0.05, '#b7c9a8'); return; }
  if (b === 'cave' || b === 'crystal') { if (v > 0.88) k.rock(0.035 + u * 0.06, b === 'cave' ? '#75655f' : '#8a80c4', x, y + 0.01, z); else if (v < 0.07) k.cone(0.02, 0.09 + u * 0.09, b === 'cave' ? '#7fd8c8' : '#c9b8ff', x, y, z, { n: 5, rz: u - 0.5, m: 'glass' }); return; }
  if (beach) { if (v > 0.93) k.rock(0.025 + u * 0.05, '#cdb994', x, y + 0.008, z); else if (v > 0.9) k.ball(0.022, u < 0.5 ? '#ffd9c9' : '#fff6e8', x, y + 0.01, z, { sy: 0.5, sx: 1.3 }); else if (v < 0.09) k.blades(x, y, z, 0.13 + u * 0.09, '#b9bf6a'); return; }
  if (b === 'city' && v > 0.45) return;
  const c = b === 'field' ? (u < 0.5 ? '#c9cf5a' : '#a3bf4c') : b === 'mist' ? '#6f9a8c' : b === 'jungle' ? (u < 0.5 ? '#3f9a4c' : '#58b05a') : u < 0.5 ? '#6db352' : '#86c564';
  if (v < 0.86) k.blades(x, y, z, 0.1 + u * 0.1, c);
  else if (v < 0.93) { const petal = (b === 'blossom' ? ['#ff9fc4', '#ffffff', '#ffc4dc'] : ['#ffffff', '#ffd04a', '#ff7f9a', '#b58bff'])[Math.floor(u * 3.99) % (b === 'blossom' ? 3 : 4)]!; k.blades(x, y, z, 0.1, c); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + u * 6; k.box(0.026, 0.006, 0.018, petal, x + Math.cos(a) * 0.018, y + 0.1, z + Math.sin(a) * 0.018, { ry: -a, m: 'leaf' }); } k.box(0.014, 0.012, 0.014, '#ffb52e', x, y + 0.1, z); }
  else if (v < 0.965) k.leaves(0.08 + u * 0.08, c, x, y + 0.05, z, 46, i3(u), 0.8); else k.rock(0.035 + u * 0.06, '#a9a79c', x, y + 0.01, z);
}
const i3 = (u: number) => Math.floor(u * 3);

/** A small block of flats: coloured walls, rows of windows and a roof. */
function flats(k: Kit, s: number, v: number) {
  const w = 0.46 * s, n = 1 + Math.floor((v - 0.55) * 7), i = Math.floor(v * 100), wall = ['#f6d9b8', '#f2b8a2', '#bfe0dc', '#f7e6a6', '#d8cdf0'][i % 5]!, roof = ['#c8553d', '#3f7f8c', '#8a5a7c'][i % 3]!;
  if (k.rich) {
    const h = n * 0.24 + 0.06; k.box(w, h, w, wall, 0, 0, 0, { m: 'wall' }).box(w * 1.07, 0.035, w * 1.07, '#a5948c', 0, 0, 0).box(w * 1.08, 0.045, w * 1.08, roof, 0, h - 0.02, 0).box(w * 0.94, 0.05, w * 0.94, '#8d949c', 0, h - 0.012, 0, { m: 'road' });
    for (let j = 0; j < n; j++) for (let e = 0; e < 4; e++) k.group(0, 0.07 + j * 0.24, 0, () => { for (const x of [-0.27, 0.27]) if (!(j === 0 && e === 0 && x > 0)) k.window(x * w, 0.02, w / 2 + 0.002, w * 0.27, 0.115, 0.72); if (e === 0 && j) { k.box(w * 0.42, 0.016, 0.075, '#dfe3e6', -0.27 * w, -0.012, w / 2 + 0.035); for (let q = 0; q < 6; q++) k.box(0.006, 0.06, 0.006, '#4b5566', -0.27 * w + (q / 5 - 0.5) * w * 0.4, 0, w / 2 + 0.068); k.box(w * 0.42, 0.007, 0.008, '#4b5566', -0.27 * w, 0.058, w / 2 + 0.068); } if (e === 1 && j % 2) k.box(0.07, 0.045, 0.04, '#e6eaed', 0, 0.01, w / 2 + 0.02); }, (e * Math.PI) / 2);
    k.box(w * 0.27, 0.15, 0.02, '#6b4a35', w * 0.27, 0.035, w / 2 + 0.004).box(w * 0.4, 0.014, 0.1, roof, w * 0.27, 0.195, w / 2 + 0.05, { rx: 0.25, m: 'cloth' }).cyl(0.05, 0.05, 0.09, '#dfe7ea', w * 0.2, h + 0.06, -w * 0.18).box(0.08, 0.05, 0.06, '#c8d3de', -w * 0.2, h + 0.04, w * 0.1).cyl(0.004, 0.004, 0.17, '#7b8794', -w * 0.25, h + 0.04, -w * 0.25, { n: 5 });
    return;
  }
  k.box(w, n * 0.24 + 0.06, w, wall).box(w * 1.12, 0.06, w * 1.12, roof, 0, n * 0.24 + 0.06, 0);
  for (let j = 0; j < n; j++) k.box(w * 0.76, 0.1, w * 1.03, '#4d7389', 0, 0.09 + j * 0.24, 0).box(w * 1.03, 0.1, w * 0.76, '#4d7389', 0, 0.09 + j * 0.24, 0);
}
function plant(k: Kit, b: Biome, s: number, v: number, f: number) {
  if (b === 'sand' || (f < 0.24 && b !== 'snow' && b !== 'ice' && b !== 'mist' && b !== 'cave')) return void (v < 0.7 ? k.palm(0, 0, s * 0.95) : k.rock(0.16 * s, '#cdb994', 0, 0.05, 0));
  if (b === 'snow') return void k.pine(0, 0, s, '#4d8a74', true);
  if (b === 'blossom') return void k.tree(0, 0, s, v < 0.6 ? '#f4a9c4' : '#6fae58');
  if (b === 'city') return void (v < 0.55 ? k.tree(0, 0, s * 0.9, '#5fae6a') : flats(k, s, v));
  if (b === 'field') return void (v < 0.35 ? k.palm(0, 0, s) : v < 0.6 ? k.tree(0, 0, s * 0.9, '#6b9f3f') : k.cone(0.2 * s, 0.34 * s, '#e0c25a', 0, 0, 0, { n: 7 }));
  if (b === 'ice') return void k.cone(0.16 * s, 0.6 * s + v * 0.4, '#e2f8ff', 0, 0, 0, { n: 5, rz: v - 0.5 });
  if (b === 'crystal') return void k.cone(0.13 * s, 0.5 + v * 0.6, ['#a58bff', '#7fd8ff', '#ff9ee0'][Math.floor(v * 3)]!, 0, 0, 0, { n: 5, rz: (v - 0.5) * 0.5, glow: v > 0.4 });
  if (b === 'cave') return void (v < 0.5 ? k.rock(0.3 * s, '#75655f', 0, 0.1, 0) : (k.cyl(0.05, 0.07, 0.3 * s, '#efe2d2'), k.ball(0.18 * s, v < 0.75 ? '#e0567a' : '#7fd8c8', 0, 0.32 * s, 0, { sy: 0.6 })));
  if (b === 'mist') return void (v < 0.7 ? k.pine(0, 0, s, '#4f7f79') : k.rock(0.22 * s, '#8b93a0', 0, 0.06, 0));
  return void (v < 0.72 ? k.tree(0, 0, s, b === 'jungle' ? (v < 0.36 ? '#2f8f4e' : '#43a55c') : v < 0.36 ? '#4fa556' : '#6dbb5c') : v < 0.86 ? k.pine(0, 0, s) : k.ball(0.16 * s, '#5fae4e', 0, 0.08, 0));
}

// ---- icons on the small tiles: one picture sheet, one mesh
const ORDER = ['event', 'bonus', 'card', 'risk', 'friend', 'quest', 'calm'];
function iconQuads(tiles: BoardNode[], at: Map<string, THREE.Vector3>) {
  const pos: number[] = [], uv: number[] = [], S = 0.34;
  for (const t of tiles) {
    const v = at.get(t.id)!, i = ORDER.indexOf(t.kind), u = (i % 4) / 4, w = 1 - Math.floor(i / 4) / 2, y = v.y + 0.146;
    const c = [[-S, -S, u, w], [-S, S, u, w - 0.5], [S, S, u + 0.25, w - 0.5], [S, -S, u + 0.25, w]] as const;
    for (const j of [0, 1, 2, 0, 2, 3]) { const [a, b, tu, tv] = c[j]!; pos.push(v.x + a, y, v.z + b); uv.push(tu, tv); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
let sheet: THREE.CanvasTexture | null = null;
export function iconSheet() {
  if (sheet) return sheet;
  const S = 128, el = document.createElement('canvas'); el.width = S * 4; el.height = S * 2; const c = el.getContext('2d')!;
  c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9;
  const draw: Record<string, () => void> = {
    event: () => { c.font = '700 104px Mitr, sans-serif'; c.fillText('?', 0, 6); }, risk: () => { c.font = '700 104px Mitr, sans-serif'; c.fillText('!', 0, 6); },
    bonus: () => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = (i * Math.PI) / 5 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); },
    card: () => { for (const [r, a] of [[-0.24, 0.6], [0.14, 1]] as const) { c.save(); c.rotate(r); c.globalAlpha = a; c.beginPath(); c.roundRect(-25, -38, 50, 76, 9); c.fill(); c.restore(); } },
    friend: () => { c.beginPath(); c.moveTo(0, 40); c.bezierCurveTo(-72, -8, -40, -54, 0, -20); c.bezierCurveTo(40, -54, 72, -8, 0, 40); c.fill(); },
    quest: () => { c.beginPath(); c.moveTo(-26, 44); c.lineTo(-26, -42); c.stroke(); c.beginPath(); c.moveTo(-26, -42); c.lineTo(36, -24); c.lineTo(-26, -2); c.fill(); c.stroke(); },
    calm: () => { c.beginPath(); c.moveTo(-34, 36); c.bezierCurveTo(-52, -30, 6, -50, 42, -42); c.bezierCurveTo(48, 2, 20, 46, -34, 36); c.fill(); },
  };
  ORDER.forEach((id, i) => { c.save(); c.translate(((i % 4) + 0.5) * S, (Math.floor(i / 4) + 0.5) * S); draw[id]!(); c.restore(); });
  sheet = new THREE.CanvasTexture(el); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; return sheet;
}
