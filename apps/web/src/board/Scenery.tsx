import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSettings } from '../lib/settings.ts';
import { ride } from './figure.ts';
import { Kit, seeded } from './kit.ts';
import type { Tier } from './quality.ts';
import type { Theme } from './themes.ts';
import { type BuiltWorld, iconSheet } from './world.ts';

const WAVES = /* glsl */ `
  attribute float shore; varying float vShore; varying vec3 vAt; uniform float time;
  void main() { vShore = shore; vec4 p = modelMatrix * vec4(position, 1.); float calm = smoothstep(.0, -.5, shore);
    p.y += (sin(p.x * .55 + time * .9) + sin(p.z * .7 + time * .7 + p.x * .2)) * .035 * calm; vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const WATER = /* glsl */ `
  varying float vShore; varying vec3 vAt; uniform float time; uniform vec3 deep, shallow, foam, far;
  float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  void main() {
    vec3 c = mix(deep, shallow, smoothstep(-.95, -.02, vShore));
    float a = n(vAt.xz * .9 + time * .22), b = n(vAt.xz * 1.3 - time * .17 + 9.);
    c += (a - .5) * .07 * (shallow - deep) * 3.;
    float glint = smoothstep(.03, .0, abs(a - b)) * smoothstep(.45, .8, n(vAt.xz * .35 + 3.)); c = mix(c, foam, glint * .32);
    float edge = vShore + (n(vAt.xz * 2.2) - .5) * .05;
    float wash = smoothstep(.022, .0, abs(edge + .065 + .02 * sin(time * .9 + vAt.x * .5))); 
    float back = smoothstep(.016, .0, abs(edge + .15 + .035 * sin(time * .6 + vAt.z * .4))) * .45;
    c = mix(c, foam, max(wash, back) * .85);
    c = mix(c, far, smoothstep(26., 80., length(vAt.xz - cameraPosition.xz)));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;

export function Sea({ geo, theme }: { geo: THREE.BufferGeometry; theme: Theme }) {
  const mat = useMemo(() => { const [deep, shallow, foam] = theme.sea!; return new THREE.ShaderMaterial({ vertexShader: WAVES, fragmentShader: WATER, uniforms: { time: { value: 0 }, deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) }, foam: { value: new THREE.Color(foam) }, far: { value: new THREE.Color(theme.sky[1]) } } }); }, [theme]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => { mat.uniforms.time!.value = s.clock.elapsedTime; });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/** The still parts of a board. */
export function Land({ w, theme, shadows }: { w: BuiltWorld; theme: Theme; shadows: boolean }) {
  const icons = useMemo(() => iconSheet(), []);
  return (
    <group dispose={null}>
      {w.terrain && <mesh geometry={w.terrain} receiveShadow={shadows}><meshLambertMaterial vertexColors /></mesh>}
      {w.sea && <Sea geo={w.sea} theme={theme} />}
      {w.solid && <mesh geometry={w.solid} castShadow={shadows} receiveShadow={shadows}><meshLambertMaterial vertexColors /></mesh>}
      {w.greens && <mesh geometry={w.greens} castShadow={shadows} receiveShadow={shadows}><meshLambertMaterial vertexColors /></mesh>}
      {w.glow && <mesh geometry={w.glow}><meshBasicMaterial vertexColors /></mesh>}
      {w.greensGlow && <mesh geometry={w.greensGlow}><meshBasicMaterial vertexColors /></mesh>}
      <mesh geometry={w.icons}><meshBasicMaterial map={icons} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>
    </group>
  );
}

export function Lights({ theme, tier, focus }: { theme: Theme; tier: Tier; focus: THREE.Vector3 }) {
  const sun = useRef<THREE.DirectionalLight>(null), scene = useThree((s) => s.scene);
  useEffect(() => { const l = sun.current!; scene.add(l.target); return () => { scene.remove(l.target); }; }, [scene]);
  // the shadow picture follows the view in whole steps, otherwise its edges shimmer
  useFrame(() => { const l = sun.current!, x = Math.round(focus.x / 2) * 2, z = Math.round(focus.z / 2) * 2; l.target.position.set(x, 0, z); l.position.set(x + 9, 19, z + 9); });
  return (
    <>
      <hemisphereLight args={theme.ambient} />
      <directionalLight ref={sun} key={tier.shadow} color={theme.sun} intensity={theme.sunPower} castShadow={tier.shadow > 0} shadow-mapSize={[tier.shadow || 1, tier.shadow || 1]} shadow-bias={-0.0006} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 1, 50]} />
      </directionalLight>
    </>
  );
}

const spot = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const el = document.createElement('canvas'); el.width = el.height = 64; const c = el.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffffd0'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(el); return t; }; })();
const COLORS = { petal: '#ffb3cf', spark: '#ffe9a8', leaf: '#9ad27a', star: '#ffffff', cloud: '#ffffff' };

/** Petals, sparks, clouds, stars, a passing plane and boats: whatever fits the world. */
export function Air({ theme, w, count }: { theme: Theme; w: BuiltWorld; count: number }) {
  const calm = useSettings((s) => s.calm), points = useRef<THREE.Points>(null), clouds = useRef<THREE.InstancedMesh>(null), boats = useRef<THREE.Group>(null), plane = useRef<THREE.Mesh>(null);
  const kind = theme.drift, n = kind === 'star' ? 900 : kind === 'cloud' ? 0 : count;
  const dots = useMemo(() => {
    const r = seeded(77), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) if (kind === 'star') { const a = r() * Math.PI * 2, d = 45 + r() * 60; pos.set([Math.cos(a) * d * r(), -14 - r() * 40, Math.sin(a) * d * r()], i * 3); } else pos.set([(r() - 0.5) * 34, r() * 8, (r() - 0.5) * 30], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [n, kind]);
  const cloud = useMemo(() => { const k = new Kit(1); for (const [x, y, z, r] of [[0, 1, 0, 0.9], [0.9, 0.85, 0.1, 0.65], [-0.9, 0.8, 0, 0.6], [0.3, 1.3, -0.2, 0.6]] as const) k.ball(r, '#ffffff', x, y, z, { sy: 0.7, glow: true }); return k.build().glow!; }, []);
  useEffect(() => () => { dots.dispose(); }, [dots]); useEffect(() => () => cloud.dispose(), [cloud]);
  const spots = useMemo(() => { const r = seeded(5); return Array.from({ length: 9 }, (_, i) => ({ x: r() * 90, z: i < 6 ? -w.span / 2 - 4 - r() * 16 : w.span / 2 + 3 + r() * 5, y: i < 6 ? 0.5 + r() * 3 : -0.2, s: 0.8 + r() * 1.5, v: 0.25 + r() * 0.3 })); }, [w.span]);
  const ship = ride('ship')!.geo, jet = ride('plane')!.geo, m = useMemo(() => new THREE.Matrix4(), []);
  useFrame((s, dt) => {
    const t = s.clock.elapsedTime, step = Math.min(dt, 0.1);
    if (points.current && kind !== 'star' && !calm) {
      const p = dots.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { let y = p.getY(i) + (kind === 'spark' ? 0.25 : -0.55) * step, x = p.getX(i) + Math.sin(t * 0.8 + i) * step * 0.5 + (kind === 'petal' ? step * 0.4 : 0); if (y < -0.2) y = 8; if (y > 8) y = 0; if (x > 17) x = -17; p.setXYZ(i, x, y, p.getZ(i)); }
      p.needsUpdate = true;
    }
    if (clouds.current) { spots.forEach((c, i) => { const x = ((c.x + (calm ? 0 : t * c.v)) % 90) - 45; clouds.current!.setMatrixAt(i, m.makeScale(c.s, c.s * 0.8, c.s).setPosition(w.center.x + x, c.y, w.center.z + c.z)); }); clouds.current.instanceMatrix.needsUpdate = true; }
    boats.current?.children.forEach((b, i) => { const a = (calm ? 0 : t * 0.035) + i * 2.4, r = w.span * (0.6 + i * 0.05); b.position.set(w.center.x + Math.cos(a) * r, -0.24 + Math.sin(t * 1.3 + i) * 0.03, w.center.z + Math.sin(a) * r * 0.85); b.rotation.set(0, -a + (i % 2 ? 0 : 0), Math.sin(t + i) * 0.04); });
    if (plane.current) { const u = ((t * 0.02) % 1) * 2 - 1; plane.current.position.set(w.center.x + u * 48, 6.5, w.center.z - w.span * 0.42 - u * 7); plane.current.rotation.y = Math.PI / 2 - 0.1; }
  });
  return (
    <>
      {n > 0 && <points ref={points} geometry={dots} position={kind === 'star' ? [w.center.x, 0, w.center.z] : [w.center.x, 0, w.center.z]} frustumCulled={false}><pointsMaterial size={kind === 'star' ? 0.55 : kind === 'spark' ? 0.2 : 0.17} color={COLORS[kind]} map={spot()} transparent depthWrite={false} fog={false} blending={kind === 'petal' || kind === 'leaf' ? THREE.NormalBlending : THREE.AdditiveBlending} /></points>}
      {theme.sea && count > 0 && <instancedMesh ref={clouds} args={[cloud, undefined, spots.length]} frustumCulled={false} dispose={null}><meshBasicMaterial vertexColors color={kind === 'spark' ? '#d9b8ea' : '#ffffff'} transparent opacity={0.88} /></instancedMesh>}
      {theme.sea && <group ref={boats}>{[0, 1, 2].map((i) => <mesh key={i} geometry={ship} dispose={null}><meshLambertMaterial vertexColors /></mesh>)}</group>}
      {kind === 'cloud' && count > 0 && <mesh ref={plane} geometry={jet} scale={0.9} dispose={null}><meshLambertMaterial vertexColors /></mesh>}
    </>
  );
}
