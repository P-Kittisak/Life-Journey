import type { Look } from '@lj/engine';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGame } from '../game/store.ts';
import { figure, ride } from './figure.ts';
import { surface } from './surface.ts';
import type { BuiltWorld } from './world.ts';
import { playerColor } from '../lib/look.ts';

/** Where each figure is right now, for the camera and the name labels. */
export const whereabouts = new Map<string, THREE.Vector3>();
const A = new THREE.Vector3(), B = new THREE.Vector3();

/** Several people on one tile stand in a circle, with you at the front; one alone stands in the middle. */
function stand(w: BuiltWorld, node: string, id: string, out: THREE.Vector3): THREE.Vector3 | null {
  const at = w.at.get(node); if (!at) return null;
  const { shown, walk, me } = useGame.getState(), here = Object.keys(shown).filter((k) => shown[k]!.node === node && shown[k]!.world === w.id && k !== walk?.p).sort((a, b) => (a === me ? -1 : b === me ? 1 : a < b ? -1 : 1)), n = here.length, i = here.indexOf(id);
  out.copy(at); out.y += w.tops.get(node) ?? 0.15;
  if (n > 1 && i >= 0) { const r = node.includes('~') ? 0.33 : 0.42, a = (i / n) * Math.PI * 2 + (n === 2 ? Math.PI / 7 : Math.PI / 2); out.x += Math.cos(a) * r; out.z += Math.sin(a) * r; }
  return out;
}

export function Person({ id, look, w, shadows, index, rich = false }: { id: string; look: Look; w: BuiltWorld; shadows: boolean; index: number; rich?: boolean }) {
  const skin = rich ? <primitive object={surface()} attach="material" dispose={null} /> : <meshLambertMaterial vertexColors />;
  const parts = useMemo(() => figure(look, rich), [look, rich]), root = useRef<THREE.Group>(null), body = useRef<THREE.Group>(null), arms = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)] as const, legs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)] as const, cars = useRef<THREE.Group>(null);
  const seen = useRef({ n: 0, t0: 0, yaw: 0, via: '' }), pos = useMemo(() => new THREE.Vector3(), []);
  useFrame((s, dt) => {
    const g = root.current; if (!g) return;
    const { walk, shown, state } = useGame.getState(), me = seen.current, now = performance.now(), t = s.clock.elapsedTime;
    let hop = 0, stride = 0, yaw = 0, seat = 0, via = '';
    if (walk?.p === id) {
      if (me.n !== walk.n) { me.n = walk.n; me.t0 = now; }
      const last = walk.path.length - 1, u = Math.min(last - 1e-4, (now - me.t0) / walk.ms), i = Math.max(0, Math.floor(u)), f = u - i, a = w.at.get(walk.path[i]!), b = w.at.get(walk.path[i + 1]!);
      if (!a || !b) { g.visible = false; return; }
      A.copy(a); A.y += w.tops.get(walk.path[i]!) ?? 0; B.copy(b); B.y += w.tops.get(walk.path[i + 1]!) ?? 0;
      yaw = Math.atan2(b.x - a.x, b.z - a.z);
      const r = ride(walk.via);
      if (r) { pos.lerpVectors(A, B, f); seat = r.seat; via = walk.via; if (via === 'plane' || via === 'spacecraft') pos.y += Math.sin((Math.max(0, u) / last) * Math.PI) * 1.6; }
      else { const e = f * f * (3 - 2 * f); pos.lerpVectors(A, B, e); hop = Math.sin(f * Math.PI) * 0.42; stride = Math.sin(f * Math.PI) * 0.9 * (i % 2 ? 1 : -1); }
      g.position.copy(pos);
    } else {
      const at = shown[id]; if (!at || at.world !== w.id || !stand(w, at.node, id, pos)) { g.visible = false; whereabouts.delete(id); return; }
      if (g.visible) g.position.lerp(pos, Math.min(1, dt * 9)); else g.position.copy(pos);
      if (state?.phase === 'turn' && state.order[state.turn] === id) hop = Math.abs(Math.sin(t * 3)) * 0.07;
    }
    g.visible = true;
    me.yaw += Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)) * Math.min(1, dt * 12); g.rotation.y = me.yaw;
    if (body.current) { body.current.position.y = hop + seat; body.current.scale.set(1 - hop * 0.08, 1 + hop * 0.12 + Math.sin(t * 2 + index) * 0.008, 1 - hop * 0.08); }
    const swing = stride || Math.sin(t * 1.8 + index) * 0.05;
    arms[0].current?.rotation.set(swing, 0, -0.22 - hop); arms[1].current?.rotation.set(-swing, 0, 0.22 + hop); legs[0].current?.rotation.set(seat ? -1.3 : -stride, 0, 0); legs[1].current?.rotation.set(seat ? -1.3 : stride, 0, 0);
    if (cars.current) cars.current.children.forEach((c) => { c.visible = c.name === via; });
    let v = whereabouts.get(id); if (!v) whereabouts.set(id, (v = new THREE.Vector3())); v.copy(g.position); v.y += hop + seat;
  });
  return (
    <group ref={root} visible={false} dispose={null}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}><ringGeometry args={[0.2, 0.33, 28]} /><meshBasicMaterial color={playerColor(index)} transparent opacity={0.92} polygonOffset polygonOffsetFactor={-4} /></mesh>
      <group ref={body}>
        <mesh geometry={parts.body} castShadow={shadows}>{skin}</mesh>
        {[-1, 1].map((s, i) => <mesh key={`a${s}`} ref={arms[i]} geometry={parts.arm} position={[s * 0.19, parts.shoulder, 0]} castShadow={shadows}>{skin}</mesh>)}
        {[-1, 1].map((s, i) => <mesh key={`l${s}`} ref={legs[i]} geometry={parts.leg} position={[s * 0.085, parts.hip, 0]} castShadow={shadows}>{skin}</mesh>)}
      </group>
      <group ref={cars}>{(['bus', 'train', 'ship', 'plane', 'spacecraft'] as const).map((v) => <mesh key={v} name={v} geometry={ride(v, rich)!.geo} visible={false} castShadow={shadows}>{skin}</mesh>)}</group>
    </group>
  );
}
