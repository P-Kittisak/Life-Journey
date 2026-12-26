import type { Look, Transport } from '@lj/engine';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { memo, type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { figure, ride } from '../src/board/figure.ts';
import { Finish } from '../src/board/finish.ts';
import { Kit, seeded } from '../src/board/kit.ts';
import { TIERS } from '../src/board/quality.ts';
import { Air, Land, Lights } from '../src/board/Scenery.tsx';
import { surface } from '../src/board/surface.ts';
import { THEMES } from '../src/board/themes.ts';
import { type BuiltWorld, buildWorld } from '../src/board/world.ts';
import { type Cam, now, type V3 } from './time.ts';

const tier = { ...TIERS[3]!, drift: 240 }, SUN: Record<string, string> = { thailand: '#fff3c4', japan: '#fff0d8', global: '#fff7dc', mystery: '#ffd9ee' };
/** The sky has the colour of the far sea at the horizon, wherever the camera looks. */
export function skyOf(world: string, [at, to, fov]: Cam, sun = 72) {
  const theme = THEMES[world]!; if (!theme.sea) return 'radial-gradient(60% 55% at 18% 16%, #7a48c4cc, transparent 70%), radial-gradient(55% 60% at 86% 30%, #1f8fb8bb, transparent 70%), radial-gradient(70% 45% at 55% 100%, #b8468c88, transparent 75%), linear-gradient(#070b22, #1c1a4a)';
  const h = Math.max(-40, Math.min(160, 50 - (Math.tan(Math.atan2(at[1] - to[1], Math.hypot(at[0] - to[0], at[2] - to[2]))) / Math.tan((fov * Math.PI) / 360)) * 50));
  return `radial-gradient(46vmax 34vmax at ${sun}% ${h - 6}%, ${SUN[world]}f2, ${SUN[world]}66 34%, transparent 72%), linear-gradient(${theme.sky[0]} ${Math.min(0, h - 60)}%, ${theme.sky[1]} ${h + 1}%)`;
}
function Sky({ world, center }: { world: string; center: THREE.Vector3 }) {
  const sea = !!THEMES[world]!.sea;
  const clouds = useMemo(() => {
    const r = seeded(31), k = new Kit(1), bank = (x: number, y: number, z: number, a: number, size: number) => { for (let j = 0; j < 7; j++) { const u = (j - 3) / 3; k.ball(size * (1.05 - Math.abs(u) * 0.6) * (0.8 + r() * 0.4), '#ffffff', x - Math.sin(a) * u * size * 2.5, y + (1 - Math.abs(u)) * size * 0.35, z + Math.cos(a) * u * size * 2.5, { sy: 0.62, glow: true }); } };
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 62 + r() * 34; bank(Math.cos(a) * d, 3 + r() * 11, Math.sin(a) * d, a, 1.6 + r() * 2.6); }
    return k.build().glow!;
  }, []);
  const stars = useMemo(() => { const r = seeded(9), p: number[] = []; for (let i = 0; i < 2600; i++) { const u = r() * 2 - 1, a = r() * 6.283, d = 110 + r() * 60, s = Math.sqrt(1 - u * u); p.push(Math.cos(a) * s * d, u * d, Math.sin(a) * s * d); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }, []);
  return sea ? <mesh geometry={clouds} position={[center.x, 0, center.z]}><meshBasicMaterial vertexColors color={{ mystery: '#d9b3e6', japan: '#fff6f6' }[world] ?? '#ffffff'} fog={false} /></mesh> : <points geometry={stars}><pointsMaterial size={2.6} sizeAttenuation={false} color="#dfe6ff" transparent opacity={0.85} /></points>;
}
function Eye({ cam, focus, shake }: { cam: (t: number) => Cam; focus: THREE.Vector3; shake?: ((t: number) => number) | undefined }) {
  const c = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useFrame(() => {
    const [at, to, fov] = cam(now.t), k = shake?.(now.t) ?? 0, n = (f: number) => Math.sin(now.t * f) * k;
    c.fov = fov; c.position.set(at[0] + n(71), at[1] + n(93), at[2] + n(57)); c.lookAt(to[0] + n(83) * 0.6, to[1] + n(61) * 0.6, to[2]); c.updateProjectionMatrix(); focus.set(to[0], 0, to[2]);
  }, -1);
  return null;
}
/** The same last steps as the game's best quality. */
function Polish() {
  const f = useMemo(() => new Finish(), []); useEffect(() => () => f.dispose(), [f]);
  useFrame((s, dt) => f.render(s.gl, s.scene, s.camera, dt), 1); return null;
}
export const World = memo(function World({ world, cam, shake, children }: { world: string; cam: (t: number) => Cam; shake?: (t: number) => number; children?: (w: BuiltWorld) => ReactNode }) {
  const w = useMemo(() => buildWorld(world, [], 2), [world]), theme = THEMES[world]!, focus = useMemo(() => new THREE.Vector3(), []);
  return (
    <Canvas flat frameloop="never" shadows="percentage" dpr={1.5} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }} camera={{ near: 0.1, far: 260 }}>
      {theme.fog > 0 && <fogExp2 attach="fog" args={[theme.sky[1], theme.fog * 0.9]} />}
      <Lights theme={theme} tier={tier} focus={focus} /><Land w={w} theme={theme} shadows rich /><Air theme={theme} w={w} count={tier.drift} rich /><Sky world={world} center={w.center} /><Eye cam={cam} focus={focus} shake={shake} />{children?.(w)}<Polish />
    </Canvas>
  );
});

export interface Pose { at: V3; yaw?: number; hop?: number; stride?: number; wave?: number; size?: number; show?: boolean; seat?: number }
/** One person of the game, posed by a function of the time. */
export function Fig({ look, pose, via }: { look: Look; pose: (t: number) => Pose; via?: Transport }) {
  const parts = useMemo(() => figure(look, true), [look]), root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), l = useRef<THREE.Mesh>(null), r = useRef<THREE.Mesh>(null), ll = useRef<THREE.Mesh>(null), lr = useRef<THREE.Mesh>(null), car = via ? ride(via, true) : null;
  useFrame(() => {
    const { at, yaw = 0, hop = 0, stride = 0, wave = 0, size = 1, show = true, seat = car?.seat ?? 0 } = pose(now.t), g = root.current!; g.visible = show && size > 0.01; g.position.set(...at); g.rotation.y = yaw; g.scale.setScalar(Math.max(0.01, size));
    body.current!.position.y = hop + seat; body.current!.scale.set(1 - hop * 0.08, 1 + hop * 0.12 + Math.sin(now.t * 4) * 0.012, 1 - hop * 0.08);
    l.current!.rotation.set(stride, 0, -0.22 - hop); r.current!.rotation.set(-stride, 0, 0.22 + hop + wave * (1.75 + Math.sin(now.t * 14) * 0.42)); ll.current!.rotation.set(car ? -1.3 : -stride, 0, 0); lr.current!.rotation.set(car ? -1.3 : stride, 0, 0);
  });
  const m = <primitive object={surface()} attach="material" dispose={null} />;
  return (
    <group ref={root} dispose={null}>
      <group ref={body}><mesh geometry={parts.body} castShadow>{m}</mesh><mesh ref={l} geometry={parts.arm} position={[-0.19, parts.shoulder, 0]} castShadow>{m}</mesh><mesh ref={r} geometry={parts.arm} position={[0.19, parts.shoulder, 0]} castShadow>{m}</mesh><mesh ref={ll} geometry={parts.leg} position={[-0.085, parts.hip, 0]} castShadow>{m}</mesh><mesh ref={lr} geometry={parts.leg} position={[0.085, parts.hip, 0]} castShadow>{m}</mesh></group>
      {car && <mesh geometry={car.geo} castShadow>{m}</mesh>}
    </group>
  );
}

const PIPS: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]], 6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]] };
let faces: THREE.Material[] | null = null;
const dieFaces = () => (faces ??= [3, 4, 6, 1, 2, 5].map((n) => {
  const el = document.createElement('canvas'); el.width = el.height = 512; const c = el.getContext('2d')!; c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 512, 512);
  for (const [a, b] of PIPS[n]!) { const x = 130 + a * 126, y = 130 + b * 126, r = n === 1 ? 74 : 50, g = c.createRadialGradient(x, y - r * 0.3, r * 0.2, x, y, r); g.addColorStop(0, n === 1 ? '#c22f48' : '#0d2536'); g.addColorStop(1, n === 1 ? '#e63f56' : '#1d425e'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshLambertMaterial({ map: t });
}));
const dieShape = new RoundedBoxGeometry(1, 1, 1, 6, 0.14);
/** A real die. A turn of zero leaves the six on top. */
export function Die({ pose }: { pose: (t: number) => { at: V3; turn: V3; size: number } }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => { const p = pose(now.t), m = ref.current!; m.position.set(...p.at); m.rotation.set(...p.turn); m.scale.setScalar(Math.max(0.001, p.size)); m.visible = p.size > 0.002; });
  return <mesh ref={ref} geometry={dieShape} material={dieFaces()} castShadow receiveShadow dispose={null} />;
}
/** Many small things that fly: confetti, coins. `f` places number i at a time. */
export function Bits({ n, shape, colors, f, glow }: { n: number; shape: 'coin' | 'paper' | 'puff'; colors: string[]; f: (i: number, t: number) => { at: V3; turn: V3; size: number } | null; glow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null), tmp = useMemo(() => new THREE.Object3D(), []), geo = useMemo(() => (shape === 'coin' ? new THREE.CylinderGeometry(0.5, 0.5, 0.14, 28) : shape === 'paper' ? new THREE.BoxGeometry(1, 0.05, 0.6) : new THREE.IcosahedronGeometry(0.5, 2)), [shape]);
  useFrame(() => { const m = ref.current!; for (let i = 0; i < n; i++) { const p = f(i, now.t); if (p) { tmp.position.set(...p.at); tmp.rotation.set(...p.turn); tmp.scale.setScalar(p.size); } else tmp.scale.setScalar(0); tmp.updateMatrix(); m.setMatrixAt(i, tmp.matrix); m.setColorAt(i, new THREE.Color(colors[i % colors.length]!)); } m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false} castShadow={!glow}>{glow ? <meshBasicMaterial fog={false} /> : <meshLambertMaterial />}</instancedMesh>;
}
export { seeded };
