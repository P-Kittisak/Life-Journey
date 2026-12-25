import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

interface Place { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; glow?: boolean }

/** Builds toy models out of simple shapes and melts them into one mesh with coloured vertices. */
export class Kit {
  private solid: THREE.BufferGeometry[] = [];
  private lit: THREE.BufferGeometry[] = [];
  private at0 = new THREE.Matrix4();
  readonly detail: number;
  constructor(detail = 1) { this.detail = detail; }

  add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) {
    const flat = g.index ? g.toNonIndexed() : g, m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    flat.applyMatrix4(m.premultiply(this.at0));
    for (const k of Object.keys(flat.attributes)) if (k !== 'position' && k !== 'normal') flat.deleteAttribute(k);
    const c = new THREE.Color(color), pos = flat.getAttribute('position'), nor = flat.getAttribute('normal'), col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // a little darkness near the ground and under things makes the shapes sit on the board
      const shade = o.glow ? 1 : (0.8 + 0.2 * Math.min(1, Math.max(0, (pos.getY(i) - 0.3) / 0.9))) * (nor.getY(i) < -0.4 ? 0.82 : 1);
      col[i * 3] = c.r * shade; col[i * 3 + 1] = c.g * shade; col[i * 3 + 2] = c.b * shade;
    }
    flat.setAttribute('color', new THREE.BufferAttribute(col, 3));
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
    return this.add(this.detail && r > 0.02 ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o);
  }
  cyl(top: number, bottom: number, h: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place & { n?: number } = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, h, o.n ?? (this.detail ? 14 : 8)), c, x, y + h / 2, z, o); }
  cone(r: number, h: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place & { n?: number } = {}) { return this.add(new THREE.ConeGeometry(r, h, o.n ?? (this.detail ? 14 : 8)), c, x, y + h / 2, z, o); }
  /** A four-sided roof. */
  hip(w: number, h: number, d: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0) { const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4); g.rotateY(Math.PI / 4); return this.add(g, c, x, y + h / 2, z, { sx: w, sy: h, sz: d }); }
  /** A roof with a ridge from left to right. */
  gable(w: number, h: number, d: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { const g = new THREE.CylinderGeometry(1, 1, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, 1 / 1.5, 1 / Math.sqrt(3)); g.translate(0, 1 / 3, 0); return this.add(g, c, x, y, z, { ...o, sx: w, sy: h, sz: d }); }
  ball(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.SphereGeometry(r, this.detail ? 14 : 8, this.detail ? 10 : 6), c, x, y, z, o); }
  dome(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y, z, o); }
  rock(r: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.IcosahedronGeometry(r, 0), c, x, y, z, o); }
  ring(r: number, t: number, c: THREE.ColorRepresentation, x = 0, y = 0, z = 0, o: Place = {}) { return this.add(new THREE.TorusGeometry(r, t, 6, this.detail ? 26 : 14), c, x, y, z, o); }

  // ---- things found on more than one board
  tree(x: number, z: number, s = 1, c = '#3f9a52') { return this.group(x, 0, z, () => { this.cyl(0.05, 0.08, 0.4, '#80583c'); this.ball(0.3, c, 0, 0.6, 0); this.ball(0.22, new THREE.Color(c).offsetHSL(0.01, 0, 0.05), 0.14, 0.78, 0.08); }, x * 7, s); }
  pine(x: number, z: number, s = 1, c = '#2f7a56', snow = false) { return this.group(x, 0, z, () => { this.cyl(0.05, 0.07, 0.25, '#76523a'); this.cone(0.32, 0.45, c, 0, 0.18, 0, { n: 8 }); this.cone(0.24, 0.4, c, 0, 0.45, 0, { n: 8 }); this.cone(0.15, 0.34, snow ? '#f6fbff' : c, 0, 0.7, 0, { n: 8 }); }, 0, s); }
  palm(x: number, z: number, s = 1) {
    return this.group(x, 0, z, () => {
      this.cyl(0.04, 0.07, 0.9, '#a67c52', 0.05, 0, 0, { rz: -0.12 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; this.ball(0.3, i % 2 ? '#3fa65a' : '#55b768', 0.12 + Math.cos(a) * 0.24, 0.88, Math.sin(a) * 0.24, { ry: -a, rz: -0.35, sx: 1, sy: 0.14, sz: 0.34 }); }
      this.ball(0.06, '#8a5a33', 0.14, 0.82, 0.06);
    }, x * 3, s);
  }
  house(x: number, z: number, wall: string, roof: string, s = 1, ry = 0) { return this.group(x, 0, z, () => { this.box(0.7, 0.45, 0.55, wall); this.gable(0.84, 0.36, 0.72, roof, 0, 0.44, 0); this.box(0.14, 0.26, 0.04, '#6b4a35', 0, 0, 0.28); this.box(0.12, 0.12, 0.03, '#ffe9a8', 0.22, 0.2, 0.28, { glow: true }); }, ry, s); }
  /** A tower with rows of windows. */
  tower(x: number, z: number, w: number, h: number, c: string, o: { d?: number; win?: string; cap?: string } = {}) {
    const d = o.d ?? w; this.box(w, h, d, c, x, 0, z);
    for (let y = 0.28; y < h - 0.18; y += 0.3) this.box(w * 0.78, 0.13, 0.02, o.win ?? '#cfeefa', x, y, z + d / 2 + 0.005, { glow: true });
    if (o.cap) this.box(w * 0.7, 0.12, d * 0.7, o.cap, x, h, z); return this;
  }

  build(): { solid: THREE.BufferGeometry | null; glow: THREE.BufferGeometry | null } {
    const join = (l: THREE.BufferGeometry[]) => { if (!l.length) return null; const g = mergeGeometries(l); l.forEach((p) => p.dispose()); g.computeBoundingSphere(); return g; };
    return { solid: join(this.solid), glow: join(this.lit) };
  }
}
export const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
