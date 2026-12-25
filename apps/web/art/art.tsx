import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import * as THREE from 'three';
import { TIERS } from '../src/board/quality.ts';
import { Kit, seeded } from '../src/board/kit.ts';
import { Air, Land, Lights } from '../src/board/Scenery.tsx';
import { THEMES } from '../src/board/themes.ts';
import { buildWorld } from '../src/board/world.ts';

// One world as a still picture, for the pages outside the board. Not part of the game: shoot.mjs opens this page and saves what it shows.
// ?w=<world>&at=<x,y,z of the camera>&to=<x,y,z it looks at>&fov=<degrees>&t=<seconds to let pass>
const q = new URLSearchParams(location.search), world = q.get('w') ?? 'thailand', nums = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number) as [number, number, number];
const at = nums('at', '0,14,26'), to = nums('to', '0,0,0'), theme = THEMES[world]!, tier = { ...TIERS[2]!, shadow: 4096, drift: 220 };

/** Where sea and sky meet, as a part of the height of the picture. The sky has the colour of the far sea there. */
const fov = Number(q.get('fov') ?? 38), tilt = Math.atan2(at[1] - to[1], Math.hypot(at[0] - to[0], at[2] - to[2])), horizon = 50 - (Math.tan(tilt) / Math.tan((fov * Math.PI) / 360)) * 50, SUN: Record<string, string> = { thailand: '#fff3c4', japan: '#fff0d8', global: '#fff7dc', mystery: '#ffd9ee' };
document.body.style.background = theme.sea
  ? `radial-gradient(46vmax 34vmax at ${q.get('sun') ?? 74}% ${horizon - 6}%, ${SUN[world]}f2, ${SUN[world]}66 34%, transparent 72%), linear-gradient(${theme.sky[0]}, ${theme.sky[1]} ${horizon + 1}%)`
  : 'radial-gradient(60% 55% at 18% 16%, #7a48c4cc, transparent 70%), radial-gradient(55% 60% at 86% 30%, #1f8fb8bb, transparent 70%), radial-gradient(70% 45% at 55% 100%, #b8468c88, transparent 75%), linear-gradient(#070b22, #1c1a4a)';

/** Banks of clouds along the horizon, or stars on every side. */
function Sky({ center }: { center: THREE.Vector3 }) {
  const clouds = useMemo(() => {
    const r = seeded(31), k = new Kit(1);
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, d = 62 + r() * 34, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 3 + r() * 11, size = 1.6 + r() * 2.6; for (let j = 0; j < 7; j++) { const u = (j - 3) / 3; k.ball(size * (1.05 - Math.abs(u) * 0.6) * (0.8 + r() * 0.4), '#ffffff', x - Math.sin(a) * u * size * 2.5, y + (1 - Math.abs(u)) * size * 0.35, z + Math.cos(a) * u * size * 2.5, { sy: 0.62, glow: true }); } }
    return k.build().glow!;
  }, []);
  const stars = useMemo(() => { const r = seeded(9), p: number[] = []; for (let i = 0; i < 2600; i++) { const u = r() * 2 - 1, a = r() * 6.283, d = 110 + r() * 60, s = Math.sqrt(1 - u * u); p.push(Math.cos(a) * s * d, u * d, Math.sin(a) * s * d); } return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); }, []);
  return theme.sea ? <mesh geometry={clouds} position={[center.x, 0, center.z]}><meshBasicMaterial vertexColors color={{ mystery: '#d9b3e6', japan: '#fff6f6' }[world] ?? '#ffffff'} fog={false} /></mesh> : <points geometry={stars}><pointsMaterial size={2.2} sizeAttenuation={false} color="#dfe6ff" transparent opacity={0.85} /></points>;
}

function Eye({ focus }: { focus: THREE.Vector3 }) {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useFrame((s) => {
    cam.fov = fov; cam.position.set(...at); cam.lookAt(...to); cam.updateProjectionMatrix(); focus.set(to[0], 0, to[2]);
    if (s.clock.elapsedTime > Number(q.get('t') ?? 2)) document.body.dataset.ready = '1';
  });
  return null;
}
function Picture() {
  const w = useMemo(() => buildWorld(world, [], 1), []), focus = useMemo(() => new THREE.Vector3(), []);
  document.body.dataset.info = JSON.stringify({ span: w.span, center: w.center, places: w.nodes.filter((n) => n.kind === 'place').map((n) => [n.id, ...w.at.get(n.id)!.toArray().map((v) => +v.toFixed(1))]) });
  return (
    <Canvas flat shadows="percentage" dpr={2} gl={{ antialias: true, alpha: true }} camera={{ near: 0.5, far: 260 }}>
      {theme.fog > 0 && <fogExp2 attach="fog" args={[theme.sky[1], theme.fog * 0.9]} />}
      <Lights theme={theme} tier={tier} focus={focus} /><Land w={w} theme={theme} shadows /><Air theme={theme} w={w} count={tier.drift} /><Sky center={w.center} /><Eye focus={focus} />
    </Canvas>
  );
}
createRoot(document.getElementById('root')!).render(<Picture />);
