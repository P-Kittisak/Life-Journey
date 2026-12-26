import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSettings } from '../lib/settings.ts';
import { ride } from './figure.ts';
import { Kit, seeded } from './kit.ts';
import type { Tier } from './quality.ts';
import type { Theme } from './themes.ts';
import { groundSurface, surface, wind } from './surface.ts';
import { type BuiltWorld, iconSheet } from './world.ts';

const WAVES = /* glsl */ `
  attribute float shore; varying float vShore; varying vec3 vAt; uniform float time;
  void main() { vShore = shore; vec4 p = modelMatrix * vec4(position, 1.); float calm = smoothstep(.0, -.5, shore);
    p.y += (sin(p.x * .55 + time * .9) + sin(p.z * .7 + time * .7 + p.x * .2)) * .035 * calm; vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const WATER = /* glsl */ `
  varying float vShore; varying vec3 vAt; uniform float time; uniform vec3 deep, shallow, foam, far, sky, sun;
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
    #ifdef RICH
      // ripples that catch the sun and mirror the sky, sand shining through close to the beach
      vec2 q = vAt.xz; float e = .03; vec3 toEye = normalize(cameraPosition - vAt);
      #define WAVE(p) (n((p) * 1.6 + vec2(time * .35, time * .2)) * .5 + n((p) * 3.9 - vec2(time * .5, -time * .3)) * .3 + n((p) * 9.3 + vec2(-time * .7, time * .6)) * .14)
      float w0 = WAVE(q), wx = WAVE(q + vec2(e, 0.)), wz = WAVE(q + vec2(0., e)), soft = 1. - smoothstep(14., 60., length(vAt - cameraPosition)); vec3 nn = normalize(vec3((w0 - wx) / e * .11 * soft, 1., (w0 - wz) / e * .11 * soft));
      float shallows = smoothstep(-.3, .0, vShore); c = mix(c, vec3(.93, .86, .68), shallows * .28); c *= 1. + (w0 - .47) * .34;
      float caustic = pow(1. - abs(n(q * 3.1 + time * .3) - n(q * 3.4 - time * .27 + 4.)), 14.); c += caustic * .2 * smoothstep(-.6, -.05, vShore) * soft;
      float fres = .03 + .97 * pow(1. - max(dot(nn, toEye), 0.), 5.); c = mix(c, sky, clamp(fres, 0., .75));
      float sparkle = pow(max(dot(reflect(-sun, nn), toEye), 0.), 240.); c += sparkle * 1.5 * vec3(1., .95, .82);
    #endif
    c = mix(c, foam, max(wash, back) * .85);
    c = mix(c, far, smoothstep(26., 80., length(vAt.xz - cameraPosition.xz)));
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
  }`;

const SUN = new THREE.Vector3(9, 19, 9).normalize();
export function Sea({ geo, theme, rich = false }: { geo: THREE.BufferGeometry; theme: Theme; rich?: boolean }) {
  const mat = useMemo(() => { const [deep, shallow, foam] = theme.sea!; return new THREE.ShaderMaterial({ defines: rich ? { RICH: 1 } : {}, vertexShader: WAVES, fragmentShader: WATER, uniforms: { time: { value: 0 }, deep: { value: new THREE.Color(deep) }, shallow: { value: new THREE.Color(shallow) }, foam: { value: new THREE.Color(foam) }, far: { value: new THREE.Color(theme.sky[1]) }, sky: { value: new THREE.Color(theme.sky[0]).lerp(new THREE.Color(theme.sky[1]), 0.5) }, sun: { value: SUN } } }); }, [theme, rich]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((s) => { mat.uniforms.time!.value = s.clock.elapsedTime; });
  return <mesh geometry={geo} material={mat} frustumCulled={false} />;
}

/** A little brighter than white, so that the glow of the best quality finds the lamps. */
const LIT = new THREE.Color(1.7, 1.6, 1.4);
/** Paints a small sky and hangs it around the board: polished and wet things have something to mirror. */
export function Sky({ theme }: { theme: Theme }) {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl), room = new THREE.Scene(), space = !theme.sea, c = (v: string) => new THREE.Color(v);
    const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: c(theme.sky[0]) }, rim: { value: c(theme.sky[1]) }, low: { value: c(space ? '#2a2350' : theme.ambient[1]).multiplyScalar(0.6) }, sun: { value: c(theme.sun) }, at: { value: SUN }, more: { value: space ? 1 : 0 } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */ `varying vec3 d; uniform vec3 top, rim, low, sun, at; uniform float more; void main() { vec3 n = normalize(d); vec3 c = n.y > 0. ? mix(rim, top, pow(n.y, .6)) : mix(rim, low, smoothstep(0., -.25, n.y)); c += sun * (7. * smoothstep(.93, .985, dot(n, at)) + .5 * pow(max(dot(n, at), 0.), 6.)); c += more * (vec3(.45, .3, .9) * pow(max(dot(n, normalize(vec3(-1, .4, .6))), 0.), 4.) + vec3(.1, .5, .7) * pow(max(dot(n, normalize(vec3(.8, .2, -1.))), 0.), 4.)); gl_FragColor = vec4(c, 1.); }` });
    const ball = new THREE.SphereGeometry(20, 32, 20); room.add(new THREE.Mesh(ball, mat)); const map = maker.fromScene(room, 0.02); scene.environment = map.texture; scene.environmentIntensity = space ? 0.6 : 0.26;
    return () => { scene.environment = null; map.dispose(); mat.dispose(); ball.dispose(); maker.dispose(); };
  }, [gl, scene, theme]);
  return null;
}

/** The still parts of a board. */
export function Land({ w, theme, shadows, rich = false }: { w: BuiltWorld; theme: Theme; shadows: boolean; rich?: boolean }) {
  const icons = useMemo(() => iconSheet(), []), calm = useSettings((s) => s.calm);
  useFrame((s) => { if (rich) wind.value = calm ? 0 : s.clock.elapsedTime; });
  if (rich) return (
    <group dispose={null}>
      {w.terrain && <mesh geometry={w.terrain} material={groundSurface()} receiveShadow={shadows} />}
      {w.sea && <Sea geo={w.sea} theme={theme} rich />}
      {[w.solid, w.greens].map((g, i) => g && <mesh key={i} geometry={g} material={surface()} castShadow={shadows} receiveShadow={shadows} />)}
      {w.cover && <mesh geometry={w.cover} material={surface()} receiveShadow={shadows} />}
      {[w.glow, w.greensGlow].map((g, i) => g && <mesh key={i} geometry={g}><meshBasicMaterial vertexColors color={LIT} /></mesh>)}
      <mesh geometry={w.icons}><meshBasicMaterial map={icons} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>
    </group>
  );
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
  const [up, down, power] = theme.ambient, rich = tier.detail > 1;
  // the shadow picture follows the view in whole steps, otherwise its edges shimmer
  useFrame(() => { const l = sun.current!, x = Math.round(focus.x / 2) * 2, z = Math.round(focus.z / 2) * 2; l.target.position.set(x, 0, z); l.position.set(x + 9, 19, z + 9); });
  return (
    <>
      <hemisphereLight args={[up, down, rich ? power * 0.5 : power]} />
      {rich && <Sky theme={theme} />}
      <directionalLight ref={sun} key={tier.shadow} color={theme.sun} intensity={theme.sunPower} castShadow={tier.shadow > 0} shadow-mapSize={[tier.shadow || 1, tier.shadow || 1]} shadow-bias={-0.0006} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-17, 17, 17, -17, 1, 50]} />
      </directionalLight>
    </>
  );
}

const spot = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const el = document.createElement('canvas'); el.width = el.height = 64; const c = el.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffffffd0'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); t = new THREE.CanvasTexture(el); return t; }; })();
const COLORS = { petal: '#ffb3cf', spark: '#ffe9a8', leaf: '#9ad27a', star: '#ffffff', cloud: '#ffffff' };

/** Petals, sparks, clouds, stars, a passing plane and boats: whatever fits the world. */
export function Air({ theme, w, count, rich = false }: { theme: Theme; w: BuiltWorld; count: number; rich?: boolean }) {
  const calm = useSettings((s) => s.calm), points = useRef<THREE.Points>(null), clouds = useRef<THREE.InstancedMesh>(null), boats = useRef<THREE.Group>(null), plane = useRef<THREE.Mesh>(null);
  const kind = theme.drift, n = kind === 'star' ? 900 : kind === 'cloud' ? 0 : count;
  const dots = useMemo(() => {
    const r = seeded(77), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) if (kind === 'star') { const a = r() * Math.PI * 2, d = 45 + r() * 60; pos.set([Math.cos(a) * d * r(), -14 - r() * 40, Math.sin(a) * d * r()], i * 3); } else pos.set([(r() - 0.5) * 34, r() * 8, (r() - 0.5) * 30], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g;
  }, [n, kind]);
  const cloud = useMemo(() => {
    const k = new Kit(rich ? 2 : 1); for (const [x, y, z, r] of [[0, 1, 0, 0.9], [0.9, 0.85, 0.1, 0.65], [-0.9, 0.8, 0, 0.6], [0.3, 1.3, -0.2, 0.6]] as const) k.ball(r, '#ffffff', x, y, z, { sy: 0.7, glow: true });
    if (rich) for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.35 + (i % 5) * 0.24; k.ball(0.28 + (i % 4) * 0.08, '#ffffff', Math.cos(a) * d * 1.25, 0.82 + (i % 3) * 0.2 - d * 0.1, Math.sin(a) * d * 0.6, { sy: 0.8, glow: true }); }
    const g = k.build().glow!; if (rich) { const n = g.getAttribute('normal'), c = g.getAttribute('color') as THREE.BufferAttribute; for (let i = 0; i < c.count; i++) { const l = 0.5 + 0.5 * n.getY(i); c.setXYZ(i, 0.72 + 0.28 * l, 0.78 + 0.22 * l, 0.88 + 0.12 * l); } } return g;
  }, [rich]);
  useEffect(() => () => { dots.dispose(); }, [dots]); useEffect(() => () => cloud.dispose(), [cloud]);
  const spots = useMemo(() => { const r = seeded(5); return Array.from({ length: 9 }, (_, i) => ({ x: r() * 90, z: i < 6 ? -w.span / 2 - 4 - r() * 16 : w.span / 2 + 3 + r() * 5, y: i < 6 ? 0.5 + r() * 3 : -0.2, s: 0.8 + r() * 1.5, v: 0.25 + r() * 0.3 })); }, [w.span]);
  const ship = ride('ship', rich)!.geo, jet = ride('plane', rich)!.geo, m = useMemo(() => new THREE.Matrix4(), []);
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
      {theme.sea && <group ref={boats}>{[0, 1, 2].map((i) => <mesh key={i} geometry={ship} dispose={null} {...(rich && { material: surface() })}>{!rich && <meshLambertMaterial vertexColors />}</mesh>)}</group>}
      {kind === 'cloud' && count > 0 && <mesh ref={plane} geometry={jet} scale={0.9} dispose={null} {...(rich && { material: surface() })}>{!rich && <meshLambertMaterial vertexColors />}</mesh>}
    </>
  );
}
