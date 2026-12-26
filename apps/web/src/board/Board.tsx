import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { useGame } from '../game/store.ts';
import { useSettings } from '../lib/settings.ts';
import { Person, whereabouts } from './People.tsx';
import { Finish } from './finish.ts';
import { useQuality } from './quality.ts';
import { Air, Land, Lights } from './Scenery.tsx';
import { THEMES } from './themes.ts';
import { type BuiltWorld, buildWorld } from './world.ts';

export type CameraOrder = 'in' | 'out' | 'all' | 'me';
const orders = new Set<(o: CameraOrder) => void>();
/** Moves the camera from a button, a key or a gamepad. */
export const camera = (o: CameraOrder) => orders.forEach((f) => f(o));
const pans = new Set<(x: number, z: number) => void>();
export const pan = (x: number, z: number) => pans.forEach((f) => f(x, z));

export interface Pad { l: number; r: number; t: number; b: number }
const ZERO: Pad = { l: 0, r: 0, t: 0, b: 0 };

/** Follows the piece that matters, until the player drags the map. `show` is the slow flight behind the menu. */
/** From how far, and over which point, the whole board fits in the part of the screen that no panel covers. */
function overview(w: BuiltWorld, width: number, height: number, pad: Pad) {
  const ty = Math.tan((38 * Math.PI) / 360), kx = (ty * width) / height * Math.max(0.2, (width - pad.l - pad.r) / width), ky = ty * Math.max(0.2, (height - pad.t - pad.b) / height), sin = Math.sin(0.86), cos = Math.cos(0.86), pts = w.nodes.map((n) => w.at.get(n.id)!);
  const fits = (d: number, z0: number) => pts.every((p) => { const x = Math.abs(p.x - w.center.x) + 2.3, z = p.z - z0, depth = d - z * cos - p.y * sin; return depth > 1 && x <= kx * depth && Math.abs(p.y * cos - z * sin) + 1.5 <= ky * depth; });
  let best = { d: 150, z: w.center.z };
  for (let dz = -6; dz <= 6; dz += 0.75) { let lo = 8, hi = 150; if (!fits(hi, w.center.z + dz)) continue; while (hi - lo > 0.4) { const m = (lo + hi) / 2; if (fits(m, w.center.z + dz)) hi = m; else lo = m; } if (hi < best.d) best = { d: hi, z: w.center.z + dz }; }
  return best;
}
function Rig({ w, pad, focus, show }: { w: BuiltWorld; pad: Pad; focus: THREE.Vector3; show: boolean }) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, el = useThree((s) => s.gl.domElement), size = useThree((s) => s.size);
  const free = useRef(false), goal = useRef({ d: 15, node: null as string | null, on: true }), controls = useRef<MapControls>(null), calm = useSettings((s) => s.calm);
  const roomy = Math.max(1, size.width - pad.l - pad.r) / Math.max(1, size.height - pad.t - pad.b), near = roomy < 0.75 ? 19 : roomy < 1.1 ? 16 : 13.5, wide = useMemo(() => overview(w, size.width, size.height, pad), [w, size.width, size.height, pad.l, pad.r, pad.t, pad.b]), all = wide.d;
  useEffect(() => {
    cam.fov = 38; cam.near = 0.5; cam.far = 220; cam.setViewOffset(size.width, size.height, (pad.r - pad.l) / 2, (pad.b - pad.t) / 2, size.width, size.height); cam.updateProjectionMatrix();
  }, [cam, size, pad.l, pad.r, pad.t, pad.b]);
  useEffect(() => {
    if (show) return;
    const c = new MapControls(cam, el); controls.current = c;
    c.enableDamping = true; c.dampingFactor = 0.12; c.screenSpacePanning = false; c.minDistance = 7; c.maxDistance = Math.max(52, all + 6); c.minPolarAngle = 0.35; c.maxPolarAngle = 1.12; c.zoomToCursor = false; c.rotateSpeed = 0.5;
    c.addEventListener('start', () => { free.current = true; goal.current.on = false; });
    return () => { c.dispose(); controls.current = null; };
  }, [cam, el, show, all]);
  // a new board, or the first one: jump there instead of flying
  useEffect(() => {
    const at = w.at.get(useGame.getState().lookAt.node ?? '') ?? w.center; focus.copy(show ? w.center : at); free.current = false; goal.current = { d: near, node: null, on: true };
    const d = show ? w.span * 0.95 : near * 1.7; cam.position.set(focus.x, focus.y + Math.sin(0.86) * d, focus.z + Math.cos(0.86) * d); controls.current?.target.copy(focus); cam.lookAt(focus);
  }, [w.id, cam, focus, show]); // eslint-disable-line
  useEffect(() => useGame.subscribe((s, old) => { if (s.lookAt.n !== old.lookAt.n && s.lookAt.world === w.id && s.lookAt.node) { free.current = false; goal.current = { d: Math.min(near * 1.15, Math.max(near * 0.8, goal.current.d)), node: s.lookAt.node, on: true }; } }), [w.id, near]);
  useEffect(() => {
    const f = (o: CameraOrder) => {
      const c = controls.current; if (!c) return; const now = cam.position.distanceTo(c.target);
      if (o === 'in' || o === 'out') { goal.current = { d: THREE.MathUtils.clamp(now * (o === 'in' ? 0.72 : 1.38), c.minDistance, c.maxDistance), node: null, on: true }; free.current = true; }
      if (o === 'all') { goal.current = { d: all, node: '*', on: true }; free.current = false; }
      if (o === 'me') { const { me, shown } = useGame.getState(), at = me && shown[me]; if (at) useGame.setState({ boardWorld: at.world, lookAt: { world: at.world, node: at.node, n: performance.now() } }); }
    };
    const p = (x: number, z: number) => { const c = controls.current; if (!c) return; free.current = true; goal.current.on = false; const k = cam.position.distanceTo(c.target) * 0.02; c.target.x += x * k; c.target.z += z * k; cam.position.x += x * k; cam.position.z += z * k; };
    orders.add(f); pans.add(p); return () => { orders.delete(f); pans.delete(p); };
  }, [cam, all]);
  const want = useMemo(() => new THREE.Vector3(), []), dir = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    if (show) { const a = calm ? 0.3 : s.clock.elapsedTime * 0.045, d = w.span * (roomy < 1 ? 1.25 : 0.8); cam.position.set(w.center.x + Math.sin(a) * d * 0.75, d * 0.55, w.center.z + Math.cos(a) * d * 0.75); cam.lookAt(w.center.x, 0, w.center.z); return; }
    const c = controls.current; if (!c) return; const k = 1 - Math.exp(-Math.min(dt, 0.1) * (calm ? 20 : 4.2)), g = goal.current, { walk } = useGame.getState();
    if (!free.current) {
      const mover = walk && whereabouts.get(walk.p); if (mover && w.at.has(walk.path[0]!)) want.copy(mover); else if (g.node === '*') want.set(w.center.x, 0, wide.z); else if (g.node && w.at.has(g.node)) want.copy(w.at.get(g.node)!); else want.copy(c.target);
      want.y = Math.min(want.y, 3) * 0.6; dir.copy(want).sub(c.target).multiplyScalar(k); c.target.add(dir); cam.position.add(dir);
    }
    if (g.on) { const d = cam.position.distanceTo(c.target), next = d + (g.d - d) * k; dir.copy(cam.position).sub(c.target).setLength(next); cam.position.copy(c.target).add(dir); if (Math.abs(g.d - d) < 0.05) g.on = false; }
    // stay over the board
    const half = w.span / 2 + 2, cx = THREE.MathUtils.clamp(c.target.x, w.center.x - half, w.center.x + half) - c.target.x, cz = THREE.MathUtils.clamp(c.target.z, w.center.z - half, w.center.z + half) - c.target.z; c.target.x += cx; c.target.z += cz; cam.position.x += cx; cam.position.z += cz;
    c.update(); focus.copy(c.target);
    // the haze thins out from far away, or the map would turn white
    if (s.scene.fog instanceof THREE.FogExp2) s.scene.fog.density = THEMES[w.id]!.fog * Math.min(1, 26 / cam.position.distanceTo(c.target));
  });
  return null;
}

/** Bright, bobbing rings on every tile that can be reached. */
function Rings({ w, dests, picked }: { w: BuiltWorld; dests: string[]; picked: string | null }) {
  const small = useRef<THREE.InstancedMesh>(null), m = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), []), p = useMemo(() => new THREE.Vector3(), []), z = useMemo(() => new THREE.Vector3(), []), c = useMemo(() => new THREE.Color(), []);
  const list = dests.filter((d) => w.at.has(d));
  useFrame((s) => {
    const mesh = small.current; if (!mesh) return; const t = s.clock.elapsedTime;
    list.forEach((id, i) => { const big = !id.includes('~'), on = id === picked, r = (big ? 1.17 : 0.66) * (1 + Math.sin(t * 4 - i * 0.35) * 0.05) * (on ? 1.16 : 1); p.copy(w.at.get(id)!); p.y += 0.17 + (on ? 0.12 : 0); mesh.setMatrixAt(i, m.compose(p, q, z.set(r, r, r * 1.4))); mesh.setColorAt(i, c.set(on ? '#ffffff' : big ? '#ff4f6b' : '#ffc62e')); });
    mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={small} args={[undefined, undefined, 90]} frustumCulled={false}><torusGeometry args={[1, 0.075, 6, 36]} /><meshBasicMaterial toneMapped={false} /></instancedMesh>;
}

/** Turns a tap on the picture into the tile that was meant. The aim is wide, so fingers hit it too. */
function Aim({ w, onPick, dests }: { w: BuiltWorld; onPick: (id: string | null) => void; dests: string[] }) {
  const cam = useThree((s) => s.camera), el = useThree((s) => s.gl.domElement), v = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    const find = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(); let best: string | null = null, d = e.pointerType === 'mouse' ? 34 : 42;
      for (const n of w.nodes) { v.copy(w.at.get(n.id)!).project(cam); if (v.z > 1) continue; const px = r.left + ((v.x + 1) / 2) * r.width, py = r.top + ((1 - v.y) / 2) * r.height, k = Math.hypot(px - e.clientX, py - e.clientY) * (dests.includes(n.id) ? 0.8 : 1.15) * (n.kind === 'place' ? 0.75 : 1); if (k < d) { d = k; best = n.id; } }
      return best;
    };
    let down: { x: number; y: number; t: number } | null = null;
    const pd = (e: PointerEvent) => { down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; };
    const pu = (e: PointerEvent) => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 9 && e.timeStamp - down.t < 700) onPick(find(e)); down = null; };
    const pm = (e: PointerEvent) => { if (e.pointerType === 'mouse' && !e.buttons) el.style.cursor = find(e) ? 'pointer' : 'grab'; };
    el.addEventListener('pointerdown', pd); el.addEventListener('pointerup', pu); el.addEventListener('pointermove', pm);
    return () => { el.removeEventListener('pointerdown', pd); el.removeEventListener('pointerup', pu); el.removeEventListener('pointermove', pm); };
  }, [cam, el, w, onPick, dests, v]);
  return null;
}

export interface Tag { id: string; at: { node: string } | { who: string }; up: number; children: ReactNode; z?: number }
/** Moves the ordinary page elements that belong to places and people along with the 3D picture. */
function Follow({ w, tags, layer }: { w: BuiltWorld; tags: Tag[]; layer: React.RefObject<HTMLDivElement | null> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera: cam, size }) => {
    const kids = layer.current?.children; if (!kids) return;
    for (let i = 0; i < tags.length; i++) {
      const el = kids[i] as HTMLElement | undefined, tag = tags[i]!; if (!el) continue;
      const at = 'who' in tag.at ? whereabouts.get(tag.at.who) : w.at.get(tag.at.node);
      if (!at) { el.style.visibility = 'hidden'; continue; }
      v.copy(at); v.y += tag.up; const far = v.distanceTo(cam.position); v.project(cam);
      if (v.z > 1 || Math.abs(v.x) > 1.25 || Math.abs(v.y) > 1.3) { el.style.visibility = 'hidden'; continue; }
      el.style.visibility = 'visible'; el.style.transform = `translate(${(((v.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - v.y) / 2) * size.height).toFixed(1)}px) translate(-50%, -100%) scale(${THREE.MathUtils.clamp(20 / far, 0.68, 1.08).toFixed(3)})`;
    }
  });
  return null;
}

/** Counts frames and asks for a lighter picture when they come too slowly. */
function Pace({ slower }: { slower: (() => void) | undefined }) {
  const c = useRef({ n: 0, t: 0, wait: 2 });
  useFrame((_s, dt) => {
    const r = c.current; if (!slower || dt > 0.4) return; if (r.wait > 0) { r.wait -= dt; return; }
    r.n++; r.t += dt; if (r.t < 2.5) return; const fps = r.n / r.t; r.n = r.t = 0; if (fps < 32) { r.wait = 2.5; setTimeout(slower); }
  });
  return null;
}

/** Takes over the drawing of each frame for the best quality. */
function Polish() {
  const f = useMemo(() => new Finish(), []); useEffect(() => () => f.dispose(), [f]);
  useFrame((s, dt) => f.render(s.gl, s.scene, s.camera, dt), 1); return null;
}

const NONE: string[] = [];
export function Board({ world, found = NONE, dests = NONE, picked = null, onPick, tags = [], pad = ZERO, show = false }: { world: string; found?: string[]; dests?: string[]; picked?: string | null; onPick?: (id: string | null) => void; tags?: Tag[]; pad?: Pad; show?: boolean }) {
  const { tier, slower } = useQuality(), theme = THEMES[world]!, w = useMemo(() => buildWorld(world, found, tier.detail), [world, found, tier.detail]);
  const focus = useMemo(() => new THREE.Vector3(), []), layer = useRef<HTMLDivElement>(null), players = useGame((s) => s.state?.players), shadows = tier.shadow > 0, rich = tier.detail > 1;
  const order = useMemo(() => (players && !show ? Object.keys(players).sort() : []), [players, show]);
  return (
    <div className="absolute inset-0 isolate overflow-hidden" style={{ background: theme.sea ? `linear-gradient(${theme.sky[0]}, ${theme.sky[1]} 55%)` : `radial-gradient(90% 70% at 25% 20%, #45307a88, transparent 70%), radial-gradient(70% 60% at 85% 75%, #14577a99, transparent 70%), linear-gradient(${theme.sky[0]}, ${theme.sky[1]})` }}>
      <Canvas flat shadows="percentage" dpr={[Math.min(tier.sharp, tier.dpr), tier.dpr]} gl={{ antialias: tier.name !== 'low', alpha: true, powerPreference: 'high-performance' }} camera={{ fov: 38, near: 0.5, far: 220 }} aria-hidden style={{ touchAction: 'none' }}>
        {theme.fog > 0 && <fogExp2 attach="fog" args={[theme.sky[1], theme.fog]} />}
        <Lights theme={theme} tier={tier} focus={focus} />
        <Land w={w} theme={theme} shadows={shadows} rich={rich} />
        <Air theme={theme} w={w} count={tier.drift} rich={rich} />
        {players && order.map((id, i) => <Person key={id} id={id} look={players[id]!.look} w={w} shadows={shadows} index={i} rich={rich} />)}
        {!show && <Rings w={w} dests={dests} picked={picked} />}
        <Rig w={w} pad={pad} focus={focus} show={show} />
        {onPick && <Aim w={w} onPick={onPick} dests={dests} />}
        <Follow w={w} tags={tags} layer={layer} />
        <Pace slower={slower} />
        {tier.finish && <Polish />}
      </Canvas>
      <div ref={layer} className="pointer-events-none absolute inset-0">{tags.map((t) => <div key={t.id} className="absolute top-0 left-0 origin-bottom" style={{ visibility: 'hidden', zIndex: t.z ?? 1 }}>{t.children}</div>)}</div>
    </div>
  );
}
