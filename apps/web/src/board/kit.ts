import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { crown, frond, hill, skirt, slope, tuft } from './growth.ts';
import { seeded } from './seeded.ts';
import { SURF, type Surf, surfOf } from './surface.ts';

interface Place { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; glow?: boolean; m?: Surf }

/** Builds toy models out of simple shapes and melts them into one mesh with coloured vertices. With detail 2 every shape is finer, plants get leaves and each part knows what it is made of. */
export class Kit {
  private solid: THREE.BufferGeometry[] = [];
  private lit: THREE.BufferGeometry[] = [];
  private at0 = new THREE.Matrix4();
  readonly detail: number;
  readonly rich: boolean;
  private rnd = seeded(4177);
  constructor(detail = 1) { this.detail = detail; this.rich = detail > 1; }

  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) {
    const flat = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    flat.applyMatrix4(m.premultiply(this.at0)); const tone = flat.getAttribute('tone');
    for (const k of Object.keys(flat.attributes)) if (k !== 'position' && k !== 'normal') flat.deleteAttribute(k);
    const c = new THREE.Color(color), pos = flat.getAttribute('position'), nor = flat.getAttribute('normal'), col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // a little darkness near the ground and under things makes the shapes sit on the board
      const shade = o.glow ? 1 : (0.8 + 0.2 * Math.min(1, Math.max(0, (pos.getY(i) - 0.3) / 0.9))) * (nor.getY(i) < -0.4 ? 0.82 : 1) * (tone ? tone.getX(i) : 1);
      col[i * 3] = c.r * shade; col[i * 3 + 1] = c.g * shade; col[i * 3 + 2] = c.b * shade;
    }
    flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (this.rich) flat.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(pos.count).fill(SURF[o.glow ? 'light' : o.m ?? surfOf(color)]), 1));
    (o.glow ? this.lit : this.solid).push(flat);
    return this;
  }
  /** Everything drawn inside `f` is moved and turned together. */
  group(x: number, y: number, z: number, f: () => void, ry = 0, s = 1) {
    const old = this.at0; this.at0 = old.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)));
    f(); this.at0 = old; return this;
  }
  /** Boxes, cylinders and cones stand on `y`; balls are centred on it. */
  box(w: number, h: number, d: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) {
    const r = Math.min(w, h, d) * 0.16;
    if (this.rich) { const e = Math.min(r, 0.028); return this.add(e > 0.009 ? new RoundedBoxGeometry(w, h, d, e > 0.02 ? 2 : 1, e) : new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o); }
    return this.add(this.detail && r > 0.02 ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
  }
  cyl(top: number, bottom: number, h: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place & { n?: number } = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, h, this.round(o.n, Math.max(top, bottom))), c, x, y + h / 2, z, o); }
  cone(r: number, h: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place & { n?: number } = {}) { return this.add(new THREE.ConeGeometry(r, h, this.round(o.n, r)), c, x, y + h / 2, z, o); }
  /** Corners of a round shape: few ones are meant that way, the others are only there to save work. */
  private round(n: number | undefined, r: number) { if (!this.rich) return n ?? (this.detail ? 14 : 8); return n !== undefined && n < 9 ? n : r > 0.5 ? 56 : r > 0.12 ? 30 : 14; }
  /** A four-sided roof. */
  hip(w: number, h: number, d: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); g.rotateY(Math.PI / 4); this.add(g, c, x, y + h / 2, z, { sx: w, sy: h, sz: d, m: surfOf(c) === 'plain' ? 'roof' : surfOf(c) }); if (this.rich && surfOf(c) === 'plain') this.box(w * 0.94, 0.05, d * 0.94, '#5b4a3f', x, y - 0.045, z); return this; }
  /** A roof with a ridge from left to right. */
  gable(w: number, h: number, d: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 1 / 1.5, 1 / Math.sqrt(3)); g.translate(0, 1 / 3, 0); this.add(g, c, x, y, z, { m: 'roof', ...o, sx: w, sy: h, sz: d });
    // ridge tiles, and boards along the sloping edges
    if (this.rich) { const l = Math.hypot(h, d / 2), a = Math.atan2(h, d / 2), t = Math.min(0.05, h * 0.12), rim = new THREE.Color(c).multiplyScalar(0.72); this.cyl(t * 0.8, t * 0.8, w * 1.03, rim, x, y + h - (w * 1.03) / 2, z, { rz: Math.PI / 2, n: 8 }); for (const s of [-1, 1]) for (const e of [-1, 1]) this.box(t * 0.9, t * 1.5, l * 1.02, rim, x + s * (w / 2), y + h / 2 - t * 0.75, z + (e * d) / 4, { rx: e * a, m: 'wood' }); }
    return this; }
  ball(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(this.rich ? new THREE.SphereGeometry(r, r > 0.25 ? 36 : r > 0.09 ? 22 : 12, r > 0.25 ? 24 : r > 0.09 ? 15 : 8) : new THREE.SphereGeometry(r, this.detail ? 14 : 8, this.detail ? 10 : 6), c, x, y, z, o); }
  dome(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.SphereGeometry(r, this.rich ? 40 : 16, this.rich ? 18 : 8, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o); }
  rock(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.rich ? this.add(boulder(r, this.rnd()), c, x, y, z, { m: 'rock', ...o }) : this.add(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, o); }
  ring(r: number, t: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.TorusGeometry(r, t, this.rich ? 12 : 6, this.rich ? (r > 0.4 ? 72 : 36) : this.detail ? 26 : 14), c, x, y, z, o); }

  // ---- things found on more than one board
  tree(x: number, z: number, s = 1, c = '#3f9a52') {
    if (this.rich) return this.group(x, 0, z, () => {
      const v = Math.floor(this.rnd() * 3), up = new THREE.Color(c).offsetHSL(0.012, 0, 0.045);
      this.cyl(0.036, 0.075, 0.46, '#80583c', 0, 0, 0, { n: 10 }); for (const [a, l] of [[0.5, 0.24], [2.6, 0.2], [4.6, 0.22]] as const) this.cyl(0.014, 0.026, l, '#80583c', Math.cos(a) * 0.07, 0.33, -Math.sin(a) * 0.07, { ry: a, rz: -0.7, n: 6 }); for (const a of [0.4, 2.4, 4.4]) this.cone(0.035, 0.12, '#80583c', Math.cos(a) * 0.065, -0.01, Math.sin(a) * 0.065, { n: 6 });
      this.leaves(0.31, c, -0.02, 0.63, 0, 170, v).leaves(0.22, up, 0.16, 0.8, 0.09, 110, v + 1).leaves(0.2, c, -0.17, 0.76, -0.08, 100, v + 2).leaves(0.17, up, 0.01, 0.96, -0.03, 90, v);
    }, x * 7, s);
    return this.group(x, 0, z, () => { this.cyl(0.05, 0.08, 0.4, '#80583c'); this.ball(0.3, c, 0, 0.6, 0); this.ball(0.22, new THREE.Color(c).offsetHSL(0.01, 0, 0.05), 0.14, 0.78, 0.08); }, x * 7, s);
  }
  leaves(r: number, c: THREE.ColorRepresentation, x: number, y: number, z: number, n = 120, variant = 0, sy = 0.92) { return this.add(crown(n, variant % 3), c, x, y, z, { m: 'leaf', sx: r, sy: r * sy, sz: r, ry: variant * 2.1 }); }
  pine(x: number, z: number, s = 1, c = '#2f7a56', snow = false) {
    if (this.rich) return this.group(x, 0, z, () => { this.cyl(0.03, 0.06, 0.3, '#76523a', 0, 0, 0, { n: 9 }); for (let i = 0; i < 6; i++) { const u = i / 5, r = 0.35 - u * 0.25; this.add(skirt(), snow && i > 1 ? new THREE.Color(c).lerp(new THREE.Color('#f6fbff'), 0.3 + u * 0.5) : new THREE.Color(c).offsetHSL(0, 0, u * 0.05), 0, 0.17 + i * 0.13, 0, { m: 'leaf', sx: r, sy: 0.27 - u * 0.03, sz: r, ry: i * 1.3 }); if (snow) this.add(skirt(), '#f6fbff', 0, 0.2 + i * 0.13, 0, { m: 'snow', sx: r * 0.72, sy: 0.25 - u * 0.03, sz: r * 0.72, ry: i * 1.3 + 0.4 }); } }, x * 5, s);
    return this.group(x, 0, z, () => { this.cyl(0.05, 0.07, 0.25, '#76523a'); this.cone(0.32, 0.45, c, 0, 0.18, 0, { n: 8 }); this.cone(0.24, 0.4, c, 0, 0.45, 0, { n: 8 }); this.cone(0.15, 0.34, snow ? '#f6fbff' : c, 0, 0.7, 0, { n: 8 }); }, 0, s);
  }
  palm(x: number, z: number, s = 1) {
    if (this.rich) return this.group(x, 0, z, () => {
      for (let i = 0; i < 9; i++) { const u = i / 9; this.cyl(0.043 - u * 0.012, 0.05 - u * 0.012 + (i ? 0 : 0.018), 0.112, i % 2 ? '#a67c52' : new THREE.Color('#a67c52').multiplyScalar(0.88), 0.16 * u * u, i * 0.102, 0, { rz: -0.32 * u, n: 10, m: 'wood' }); }
      for (let i = 0; i < 13; i++) { const a = (i / 13) * Math.PI * 2 + (i % 3) * 0.12, low = i % 3 === 0; this.add(frond(), ['#3fa65a', '#55b768', '#4aa84f'][i % 3]!, 0.16, 0.93, 0, { ry: a, rz: low ? -0.42 : 0.12 + (i % 2) * 0.22, sx: 0.58, sy: 0.55, sz: 0.62, m: 'leaf' }); }
      for (const [a, c] of [[0.3, '#8a5a33'], [2.3, '#7a9a3c'], [4.2, '#8a5a33']] as const) this.ball(0.042, c, 0.16 + Math.cos(a) * 0.05, 0.87, Math.sin(a) * 0.05, { sy: 1.15 });
    }, x * 3, s);
    return this.group(x, 0, z, () => {
      this.cyl(0.04, 0.07, 0.9, '#a67c52', 0.05, 0, 0, { rz: -0.12 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.ball(0.3, i % 2 ? '#3fa65a' : '#55b768', 0.12 + Math.cos(a) * 0.24, 0.88, Math.sin(a) * 0.24, { ry: -a, rz: -0.35, sx: 1, sy: 0.14, sz: 0.34 }); }
      this.ball(0.06, '#8a5a33', 0.14, 0.82, 0.06);
    }, x * 3, s);
  }
  house(x: number, z: number, wall: string, roof: string, s = 1, ry = 0) {
    if (this.rich) return this.group(x, 0, z, () => {
      this.box(0.76, 0.06, 0.61, '#a5948c', 0, 0, 0).box(0.7, 0.42, 0.55, wall, 0, 0.05, 0, { m: 'wall' }).gable(0.88, 0.38, 0.76, roof, 0, 0.45, 0).add(gableEnd(0.69, 0.33, 0.55), wall, 0, 0.46, 0, { m: 'wall' });
      for (const e of [-0.36, 0.36]) for (const f of [-0.28, 0.28]) this.box(0.035, 0.42, 0.035, '#ffffff', e * 0.97, 0.05, f * 0.98);
      this.box(0.2, 0.33, 0.03, '#ffffff', 0, 0.04, 0.275).box(0.145, 0.28, 0.03, '#6b4a35', 0, 0.05, 0.285).ball(0.011, '#ffc63d', 0.045, 0.19, 0.305).box(0.26, 0.035, 0.12, '#a5948c', 0, 0, 0.35).box(0.27, 0.025, 0.12, roof, 0, 0.39, 0.32, { rx: 0.35 });
      this.window(-0.215, 0.18, 0.277, 0.15, 0.16, 0.6).window(0.215, 0.18, 0.277, 0.15, 0.16, 0.2); for (const e of [-1, 1]) this.group(e * 0.352, 0, 0, () => this.window(0, 0.18, 0, 0.17, 0.16, 0.7), (e * Math.PI) / 2);
      this.box(0.1, 0.3, 0.1, '#a9603f', 0.2, 0.66, -0.12).box(0.13, 0.03, 0.13, '#8b909c', 0.2, 0.95, -0.12); for (const f of [-0.215, 0.215]) { this.box(0.18, 0.035, 0.05, '#8a5a3c', f, 0.135, 0.31); this.flowers(f, 0.165, 0.315, 0.075, 5); }
    }, ry, s);
    return this.group(x, 0, z, () => { this.box(0.7, 0.45, 0.55, wall); this.gable(0.84, 0.36, 0.72, roof, 0, 0.44, 0); this.box(0.14, 0.26, 0.04, '#6b4a35', 0, 0, 0.28); this.box(0.12, 0.12, 0.03, '#ffe9a8', 0.22, 0.2, 0.28, { glow: true }); }, ry, s);
  }
  /** A framed pane with a sill, on a wall that looks towards +z. The lower `dark`, the more likely somebody is at home. */
  window(x: number, y: number, z: number, w: number, h: number, dark = 0.7, frame: THREE.ColorRepresentation = '#ffffff') {
    this.box(w + 0.03, h + 0.03, 0.016, frame, x, y - 0.015, z); if (this.rnd() > dark) this.box(w, h, 0.02, '#ffdf9a', x, y, z + 0.002, { glow: true }); else this.box(w, h, 0.02, '#5f8296', x, y, z + 0.002, { m: 'glass' });
    return this.box(0.01, h, 0.026, frame, x, y, z + 0.002).box(w, 0.01, 0.026, frame, x, y + h * 0.55, z + 0.002).box(w + 0.05, 0.016, 0.04, frame, x, y - 0.028, z + 0.012);
  }
  blades(x: number, y: number, z: number, s: number, c: THREE.ColorRepresentation) { return this.add(tuft(Math.floor(this.rnd() * 3)), c, x, y, z, { m: 'leaf', sx: s, sy: s, sz: s, ry: this.rnd() * 6.283 }); }
  /** A handful of small blossoms with some green under them. */
  flowers(x: number, y: number, z: number, r: number, n: number, colors = ['#ff6b86', '#ffd04a', '#ffffff', '#d77bff']) {
    this.add(crown(40, 1), '#4f9a48', x, y, z, { m: 'leaf', sx: r, sy: r * 0.5, sz: r * 0.6 });
    for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * r; this.add(new THREE.IcosahedronGeometry(0.017, 0), colors[Math.floor(this.rnd() * colors.length)]!, x + Math.cos(a) * d, y + r * 0.42, z + Math.sin(a) * d * 0.6, { sy: 0.7 }); }
    return this;
  }
  /** A wooded or bare hill; the plain levels get a cone. */
  hill(r: number, h: number, c: string, x: number, y: number, z: number, n: number, o: { snow?: boolean; wood?: number; m?: Surf } = {}) {
    if (!this.rich) { this.cone(r, h, c, x, y, z, { n }); if (o.snow) this.cone(r * 0.41, h * 0.415, '#ffffff', x, y + h * 0.594, z, { n }); return this; }
    const g = hill(n % 4), p = g.getAttribute('position'), t = g.getAttribute('tone') as THREE.BufferAttribute;
    this.add(g, c, x, y, z, { sx: r, sy: h, sz: r, m: o.m ?? 'rock' });
    if (o.snow) { const cap = hill(n % 4), q = cap.getAttribute('position') as THREE.BufferAttribute, ct = cap.getAttribute('tone') as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) { const e = 0.6 + (ct.getX(i) - 0.93) * 0.55; if (p.getY(i) < e) q.setXYZ(i, q.getX(i) * 0.9, q.getY(i) - 0.03, q.getZ(i) * 0.9); else q.setXYZ(i, q.getX(i) * 1.03 + 0, q.getY(i) + 0.012, q.getZ(i) * 1.03); ct.setX(i, 0.94 + (t.getX(i) - 0.93) * 0.25); } this.add(cap, '#ffffff', x, y, z, { sx: r, sy: h, sz: r, m: 'snow' }); }
    for (let i = 0; i < (o.wood ?? 0); i++) { const u = 0.04 + this.rnd() * 0.72, a = this.rnd() * Math.PI * 1.3 - 0.45, d = slope(u) * r, s = 0.13 + this.rnd() * 0.1; this.leaves(s, new THREE.Color(c).offsetHSL((this.rnd() - 0.5) * 0.04, 0, (this.rnd() - 0.5) * 0.09), x + Math.cos(a) * d * 0.95, y + u * h + s * 0.45, z + Math.sin(a) * d * 0.95, 46, i, 1.1); }
    return this;
  }
  /** A tower with rows of windows. */
  tower(x: number, z: number, w: number, h: number, c: string, o: { d?: number; win?: string; cap?: string } = {}) {
    const d = o.d ?? w;
    if (this.rich) return this.highrise(x, z, w, h, d, c, o);
    this.box(w, h, d, c, x, 0, z);
    for (let y = 0.28; y < h - 0.18; y += 0.3) this.box(w * 0.78, 0.13, 0.02, o.win ?? '#cfeefa', x, y, z + d / 2 + 0.005, { glow: true });
    if (o.cap) this.box(w * 0.7, 0.12, d * 0.7, o.cap, x, h, z); return this;
  }

  /** Glass between floors and pillars, some rooms with the light on, machines on the roof. */
  private highrise(x: number, z: number, w: number, h: number, d: number, c: string, o: { win?: string; cap?: string }) {
    const top = h, floors = Math.max(3, Math.round((h - 0.24) / 0.2)), fh = (h - 0.24) / floors, bays = Math.max(3, Math.round(w / 0.15)), deep = Math.max(3, Math.round(d / 0.15)), pale = new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35), glass = new THREE.Color(o.win ?? '#cfeefa').multiplyScalar(0.36);
    this.box(w * 0.93, h - 0.03, d * 0.93, glass, x, 0, z, { m: 'glass' }).box(w * 1.06, 0.05, d * 1.06, '#a5948c', x, 0, z, { m: 'paving' }).box(w * 1.02, 0.05, d * 1.02, pale, x, 0.2, z, { m: 'wall' });
    for (let i = 1; i <= floors; i++) this.box(w, 0.05, d, i % 2 ? c : pale, x, 0.2 + i * fh, z, { m: 'wall' });
    for (let i = 0; i <= bays; i++) for (const s of [-1, 1]) this.box(i % bays ? 0.022 : 0.07, h - 0.2, i % bays ? 0.03 : 0.07, i % bays ? pale : c, x + (i / bays - 0.5) * (w * 0.93), 0.2, z + s * d * 0.475, { m: 'wall' });
    for (let i = 1; i < deep; i++) for (const s of [-1, 1]) this.box(0.03, h - 0.2, 0.022, pale, x + s * w * 0.475, 0.2, z + (i / deep - 0.5) * (d * 0.93), { m: 'wall' });
    for (let f = 0; f < floors; f++) for (let i = 0; i < bays; i++) if (this.rnd() < 0.24) this.box((w * 0.93) / bays - 0.03, fh - 0.06, 0.012, o.win ?? '#ffe6a8', x + ((i + 0.5) / bays - 0.5) * w * 0.93, 0.255 + f * fh, z + d * 0.467, { glow: true });
    for (let f = 0; f < floors; f++) for (let i = 0; i < deep; i++) if (this.rnd() < 0.2) this.box(0.012, fh - 0.06, (d * 0.93) / deep - 0.03, '#ffe6a8', x + w * 0.467, 0.255 + f * fh, z + ((i + 0.5) / deep - 0.5) * d * 0.93, { glow: true });
    // the way in
    this.box(w * 0.34, 0.03, 0.14, o.cap ?? c, x, 0.15, z + d * 0.55).box(w * 0.22, 0.13, 0.02, '#ffe9b8', x, 0.03, z + d * 0.475, { glow: true });
    // the roof
    for (const s of [-1, 1]) this.box(w, 0.07, 0.03, pale, x, top - 0.02, z + s * (d / 2 - 0.015)).box(0.03, 0.07, d, pale, x + s * (w / 2 - 0.015), top - 0.02, z);
    this.box(w * 0.9, 0.02, d * 0.9, '#8d949c', x, top - 0.02, z, { m: 'road' });
    if (o.cap) this.box(w * 0.7, 0.12, d * 0.7, o.cap, x, top, z).box(w * 0.5, 0.05, d * 0.5, pale, x, top + 0.12, z); const y = top + (o.cap ? 0.17 : 0);
    for (const [a, b] of [[-0.18, -0.12], [0.14, 0.14]] as const) this.box(w * 0.2, 0.08, d * 0.16, '#dfe7ea', x + a * w, y, z + b * d).cyl(w * 0.06, w * 0.06, 0.015, '#4b5566', x + a * w, y + 0.08, z + b * d);
    this.cyl(0.05, 0.05, 0.11, '#8494a8', x + w * 0.16, y + 0.03, z - d * 0.16).cone(0.055, 0.04, '#7b8794', x + w * 0.16, y + 0.14, z - d * 0.16); if (h > 2) this.cyl(0.006, 0.012, 0.42, '#dfe7ea', x - w * 0.08, y, z + 0.02).ball(0.018, '#ff4d4d', x - w * 0.08, y + 0.43, z + 0.02, { glow: true });
    return this;
  }

  build(): { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null } {
    const join = (l: THREE.BufferGeometry[]) => { if (!l.length) return null; const g = mergeGeometries(l); l.forEach((p) => p.dispose()); g.computeBoundingSphere(); return g; };
    return { solid: join(this.solid), glow: join(this.lit) };
  }
}
/** The upright triangle under a roof, seen from the sides. */
function gableEnd(w: number, h: number, d: number) { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(w, h / 1.5, d / Math.sqrt(3)); g.translate(0, h / 3, 0); return g; }
/** A stone with worn corners; every one is a little different. */
function boulder(r: number, k: number) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3(), o = k * 40;
  const dent = (a: THREE.Vector3) => 1 - 0.2 * Math.abs(Math.sin(a.x * 2.7 + o) * Math.cos(a.z * 3.1 - o)) - 0.12 * Math.abs(Math.sin(a.y * 4.3 + a.x * 2 + o)) - (a.y < -0.3 ? 0.1 : 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const s = dent(v) * r; p.setXYZ(i, v.x * s, v.y * s, v.z * s); } g.computeVertexNormals(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize().multiplyScalar(0.45); n.setXYZ(i, n.getX(i) + v.x, n.getY(i) + v.y, n.getZ(i) + v.z); } g.normalizeNormals(); return g;
}
export { seeded };
