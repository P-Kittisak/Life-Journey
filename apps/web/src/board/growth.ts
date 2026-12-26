import * as THREE from 'three';
import { seeded } from './seeded.ts';

/** Small plant shapes that are drawn once and then stamped many times. `tone` makes single leaves lighter or darker. */
function shape(pos: number[], nor: number[], tone: number[]) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tone, 1)); return g;
}
const made = new Map<string, THREE.BufferGeometry>();
const once = (key: string, f: () => THREE.BufferGeometry) => { let g = made.get(key); if (!g) made.set(key, (g = f())); return g.clone(); };

/** A ball of leaves with radius one. */
export const crown = (leaves: number, variant = 0) => once(`crown${leaves}/${variant}`, () => {
  const r = seeded(911 + variant * 77 + leaves), pos: number[] = [], nor: number[] = [], tone: number[] = [], d = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const lumps = Array.from({ length: 6 }, () => new THREE.Vector3(r() * 2 - 1, r() * 1.6 - 0.6, r() * 2 - 1).normalize());
  const core = new THREE.IcosahedronGeometry(0.8, 1), cp = core.getAttribute('position'); for (let i = 0; i < cp.count; i++) { d.fromBufferAttribute(cp, i); pos.push(d.x, d.y, d.z); d.normalize(); nor.push(d.x, d.y, d.z); tone.push(0.52 + d.y * 0.12); } core.dispose();
  const size = 1.55 / Math.sqrt(leaves / 6);
  for (let i = 0; i < leaves; i++) {
    const y = 1 - (2 * (i + 0.5)) / leaves, a = i * 2.39996 + r() * 0.7, s = Math.sqrt(1 - y * y); d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    const lump = Math.max(...lumps.map((l) => l.dot(d))), out = 0.82 + 0.24 * THREE.MathUtils.smoothstep(lump, 0.35, 0.95) + (r() - 0.5) * 0.14;
    n.copy(d).addScaledVector(u.set(r() - 0.5, r() - 0.2, r() - 0.5), 0.5).normalize(); u.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); v.crossVectors(n, u); c.copy(d).multiplyScalar(out);
    const l = size * (0.8 + r() * 0.5), w = l * 0.52, bend = l * 0.22, t = (0.72 + 0.2 * d.y + r() * 0.32) * (0.9 + 0.12 * (out - 0.8) * 4);
    const at = (x: number, z: number, h: number) => [c.x + u.x * x + v.x * z + n.x * h, c.y + u.y * x + v.y * z + n.y * h, c.z + u.z * x + v.z * z + n.z * h];
    const A = at(-l, 0, -bend), B = at(0, w, 0), C = at(l, 0, -bend), D = at(0, -w, 0); pos.push(...A, ...D, ...C, ...A, ...C, ...B);
    for (let j = 0; j < 6; j++) { nor.push(d.x * 0.8 + n.x * 0.35, d.y * 0.8 + n.y * 0.35 + 0.15, d.z * 0.8 + n.z * 0.35); tone.push(j === 2 || j === 4 ? t * 1.1 : t); }
  }
  const g = shape(pos, nor, tone); g.normalizeNormals(); return g;
});

/** One layer of a fir tree: a ragged skirt with radius one and height one, standing on y = 0. */
export const skirt = () => once('skirt', () => {
  const r = seeded(37), pos: number[] = [], nor: number[] = [], tone: number[] = [], n = 26, rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, out = (i % 2 ? 0.7 : 1) * (0.9 + r() * 0.2); return [Math.cos(a) * out, i % 2 ? 0.2 : -0.04 - r() * 0.1, Math.sin(a) * out] as const; });
  for (let i = 0; i < n; i++) { const a = rim[i]!, b = rim[(i + 1) % n]!, t = 0.8 + r() * 0.25; for (const [p, k] of [[[0, 1, 0], 0.75], [b, i % 2 ? 1.2 : 0.9], [a, i % 2 ? 0.9 : 1.2]] as const) { pos.push(p[0]!, p[1]!, p[2]!); const l = Math.hypot(p[0]!, 0.75, p[2]!); nor.push(p[0]! / l, 0.75 / l, p[2]! / l); tone.push(t * k); } pos.push(...a, ...b, 0, 0.35, 0); for (let j = 0; j < 3; j++) { nor.push(0, -1, 0); tone.push(0.45); } }
  return shape(pos, nor, tone);
});

/** A palm leaf: a bent rib of length one towards +x, with narrow leaflets on both sides. */
export const frond = () => once('frond', () => {
  const pos: number[] = [], nor: number[] = [], tone: number[] = [], r = seeded(5), rib = (t: number) => [t, 0.42 * t - 0.95 * t * t, 0] as const, n = 13;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const t = 0.1 + (i / n) * 0.88, [x, y] = rib(t), [x2, y2] = rib(t + 0.07), l = 0.34 * Math.sin(Math.PI * (0.16 + 0.8 * t)) + 0.05, k = 0.8 + r() * 0.35, tip = [x + l * 0.62, y - l * 0.42, s * l] as const;
    pos.push(x, y, 0, x2, y2, 0, ...tip); for (let j = 0; j < 3; j++) { nor.push(0.12, 0.9, s * 0.35); tone.push(j === 2 ? k * 1.12 : k * 0.86); }
  }
  for (let i = 0; i < 6; i++) { const [x, y] = rib(i / 6), [x2, y2] = rib((i + 1) / 6), w = 0.022 * (1 - i / 7); pos.push(x, y, -w, x, y, w, x2, y2, w, x, y, -w, x2, y2, w, x2, y2, -w); for (let j = 0; j < 6; j++) { nor.push(0, 1, 0); tone.push(1.25); } }
  return shape(pos, nor, tone);
});

/** A few blades of grass, about one high. */
export const tuft = (variant = 0) => once(`tuft${variant}`, () => {
  const r = seeded(61 + variant), pos: number[] = [], nor: number[] = [], tone: number[] = [];
  for (let i = 0; i < 7; i++) { const a = r() * 6.283, w = 0.075, h = 0.55 + r() * 0.5, lean = 0.2 + r() * 0.35, bx = Math.cos(a) * 0.16 * r(), bz = Math.sin(a) * 0.16 * r(), px = -Math.sin(a) * w, pz = Math.cos(a) * w, t = 0.85 + r() * 0.3; pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean); for (let j = 0; j < 3; j++) { nor.push(0, 1, 0); tone.push(j === 2 ? t * 1.25 : t * 0.7); } }
  return shape(pos, nor, tone);
});

/** Ragged hill with radius one and height one. `tone` holds the folds. */
export const hill = (variant: number) => once(`hill${variant}`, () => {
  const N = 72, M = 26, g = new THREE.CylinderGeometry(0, 1, 1, N, M, true).toNonIndexed(), p = g.getAttribute('position'), v = new THREE.Vector3(), tone = new Float32Array(p.count), o = variant * 3.7;
  const fold = (a: number, h: number) => 0.5 * Math.abs(Math.sin(a * 3.5 + o + h * 1.6)) + 0.3 * Math.abs(Math.sin(a * 8 + o * 2 - h * 3)) + 0.2 * Math.abs(Math.sin(a * 17 + h * 9 + o));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = v.y + 0.5, a = Math.atan2(v.z, v.x), f = fold(a, h), r = (1 - h) ** 1.22 * (0.86 + 0.2 * f) + 0.012; p.setXYZ(i, Math.cos(a) * r, h * (1 - 0.05 * f * (h > 0.9 ? 1 : 0)), Math.sin(a) * r); tone[i] = 0.72 + 0.42 * f; }
  g.setAttribute('tone', new THREE.BufferAttribute(tone, 1)); g.deleteAttribute('uv');
  // smooth normals over the shared corners of the grid
  g.computeVertexNormals(); const n = g.getAttribute('normal'), sum = new Map<string, THREE.Vector3>(), key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), s = sum.get(k); v.fromBufferAttribute(n, i); if (s) s.add(v); else sum.set(k, v.clone()); } for (let i = 0; i < p.count; i++) { v.copy(sum.get(key(i))!).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
});
/** How far out the slope of `hill` is at a height, for things that stand on it. */
export const slope = (h: number) => (1 - h) ** 1.22 * 0.96;
