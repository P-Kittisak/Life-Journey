import '@fontsource/mitr/500.css';
import '@fontsource/mitr/600.css';
import '@fontsource-variable/anuphan';
import '../src/styles/index.css';
import type { Look } from '@lj/engine';
import { Airplane, Briefcase, CurrencyCircleDollar, DeviceMobile, GameController, GlobeHemisphereEast, GraduationCap, Heart, type Icon, Laptop, Planet, Sparkle, Translate, UsersThree } from '@phosphor-icons/react';
import { advance } from '@react-three/fiber';
import { type CSSProperties, type ReactNode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { THEMES } from '../src/board/themes.ts';
import qr from './qr.svg?raw';
import { score } from './score.ts';
import { both, type Cam, camMix, clamp, into, mix, now, out, pop, span, tall, type V3 } from './time.ts';
import { Bits, Die, Fig, type Pose, skyOf, World } from './world.tsx';

const SCENES = import.meta.glob<string>('../src/scenes/*.webp', { eager: true, query: '?url', import: 'default' }), still = (w: string) => SCENES[`../src/scenes/${w}-${tall ? 'tall' : 'wide'}.webp`]!;
const TAU = Math.PI * 2, rnd = (i: number, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const L = (body: Look['body'], skin: number, hair: number, hairColor: number, eyes: number, outfit: number, outfitColor: number, extra: number): Look => ({ body, skin, hair, hairColor, eyes, outfit, outfitColor, extra });
const CAST = [L('b', 1, 3, 1, 0, 0, 0, 0), L('a', 3, 1, 0, 2, 2, 1, 0), L('c', 0, 4, 3, 1, 4, 3, 3), L('a', 5, 5, 0, 0, 1, 2, 1), L('b', 2, 2, 5, 2, 3, 4, 0), L('c', 4, 0, 1, 0, 2, 5, 2)];

/** A layer that is only there between two moments. */
const During = ({ t, a, b, children, style }: { t: number; a: number; b: number; children: ReactNode; style?: CSSProperties }) => (t >= a && t < b ? <div className="absolute inset-0 overflow-hidden" style={style}>{children}</div> : null);
const EDGE = '0 .035em 0 #0a2c40, 0 .07em 0 #0a2c40, 0 .16em .3em #08222f99';
const Big = ({ children, size, style, color = '#fff' }: { children: ReactNode; size: number; style?: CSSProperties; color?: string }) => <div className="font-display" style={{ fontWeight: 600, fontSize: size, lineHeight: 1.18, color, textShadow: EDGE, letterSpacing: '-.005em', ...style }}>{children}</div>;
/** Words that jump in one after another and leave together. */
function Say({ t, words, size, gone = 1e9, align = 'center', color }: { t: number; words: [text: string, at: number][]; size: number; gone?: number; align?: 'center' | 'left'; color?: string }) {
  const off = into(span(t, gone, gone + 0.2));
  return <Big size={size} {...(color && { color })} style={{ textAlign: align, opacity: 1 - off, transform: `translateY(${-off * 60}px)` }}>{words.map(([w, at], i) => { const k = span(t, at, at + 0.34); return <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', opacity: clamp(k * 5), transform: `translateY(${(1 - pop(k)) * 0.7}em) scale(${mix(0.6, 1, pop(k))}) rotate(${(1 - k) * (i % 2 ? 7 : -7)}deg)` }}>{w}</span>; })}</Big>;
}
const Sub = ({ children, size, k = 1, style }: { children: ReactNode; size: number; k?: number; style?: CSSProperties }) => <div className="font-display" style={{ fontWeight: 500, fontSize: size, color: '#ffd27a', textShadow: '0 .05em .3em #08222fcc', opacity: k, transform: `translateY(${(1 - out(k)) * 0.8}em)`, ...style }}>{children}</div>;

// ------------------------------------------------------------------ 0-8  the dice fall, the name lands
const LAND = 4, HOME: V3 = [1, 0, 1];
const fall = (t: number) => { const k = clamp(t / LAND); return 46 * (1 - k ** 2.1); };
const bounce = (t: number, h: number) => { const u = t - LAND; if (u < 0) return 0; if (u < 0.42) return h * 4 * (u / 0.42) * (1 - u / 0.42); if (u < 0.66) return h * 0.28 * 4 * ((u - 0.42) / 0.24) * (1 - (u - 0.42) / 0.24); return 0; };
const die = (side: number) => (t: number) => { const u = clamp(t / (LAND + 0.42)), left = 1 - u, spin = left * (side > 0 ? 11 : 9.4) * (t < LAND ? 1 : 1); return { at: [HOME[0] + side * mix(1.5, 0.98, clamp(t / LAND)), 0.92 + fall(t) + bounce(t, 0.85) + Math.sin(t * 2 + side) * 0.35 * (1 - clamp(t / LAND)), HOME[2] + 1.1 + side * 0.18] as V3, turn: [spin * 0.8, spin * 0.55 + side * 0.22, spin * 0.35 * side] as V3, size: 1.5 }; };
const camDice = (t: number): Cam => {
  const y = fall(t), a: Cam = [[HOME[0] + 2.2, y + 2.6, HOME[2] + (tall ? 11 : 8.6)], [HOME[0], y + (tall ? 1.7 : 1.75), HOME[2]], tall ? 52 : 44], g: Cam = [[HOME[0] + 3.4, 5.4, HOME[2] + (tall ? 13 : 10.4)], [HOME[0], 1.1, HOME[2]], tall ? 52 : 46], z: Cam = [[HOME[0] - 5.5, 9.5, HOME[2] + (tall ? 21 : 17)], [HOME[0] - 1, 1.4, HOME[2] - 2], tall ? 54 : 46];
  return t < LAND ? camMix(a, g, into(span(t, 2.6, LAND))) : camMix(g, z, out(span(t, LAND, 9.4)) * 0.92);
};
const thud = (at: number, k = 0.22) => (t: number) => (t < at ? 0 : k * Math.exp(-(t - at) * 6));
const CONF = ['#e63f56', '#ffb52e', '#14a07a', '#2f7fd1', '#6d43a8', '#ffffff'];
const burst = (at: number, c: V3, power = 1, far = 1) => (i: number, t: number) => { const u = t - at; if (u < 0 || u > 3.6) return null; const a = rnd(i) * TAU, s = (1.5 + rnd(i, 1) * 4.6) * power, v = (5 + rnd(i, 2) * 8) * power, d = (1 - Math.exp(-u * 1.6)) / 1.6; return { at: [c[0] + Math.cos(a) * s * d * 1.5 * far, Math.max(0.06, c[1] + v * d - 2.3 * u * u * 0.9), c[2] + Math.sin(a) * s * d * 1.5] as V3, turn: [u * (3 + rnd(i, 3) * 7), u * 5 * rnd(i, 4), a] as V3, size: 0.2 * clamp((3.6 - u) * 2) }; };
/** Puffs of cloud that rush past while the dice fall. */
const puffs = (i: number): { at: V3; turn: V3; size: number } => {
  // behind the dice or well to the side of them, never between them and the camera
  const g = Math.floor(i / 5), beside = g % 3 === 0, x = beside ? (rnd(g, 1) < 0.5 ? -1 : 1) * (tall ? 5.4 + rnd(g, 4) * 2 : 7.2 + rnd(g, 4) * 3) : (rnd(g, 1) - 0.5) * 22, z = beside ? -1 + rnd(g, 5) * 3 : -5 - rnd(g, 5) * 9;
  return { at: [HOME[0] + x + (i % 5 - 2) * 0.95, 8 + rnd(g, 2) * 40 + rnd(i, 3) * 0.6, HOME[2] + z + rnd(i, 6) * 0.5], turn: [0, 0, 0], size: 1.5 + rnd(i, 5) * 1.6 };
};
function Logo({ t, at, size }: { t: number; at: number; size: number }) {
  const line = (s: string, d: number) => <div style={{ display: 'flex', justifyContent: 'center' }}>{[...s].map((c, i) => { const k = span(t, at + d + i * 0.055, at + d + i * 0.055 + 0.42); return <span key={i} style={{ display: 'inline-block', opacity: clamp(k * 6), transform: `translateY(${(1 - pop(k)) * -1.1}em) rotate(${(1 - k) * (i % 2 ? 24 : -24)}deg) scale(${mix(1.7, 1, clamp(k * 1.6))})` }}>{c}</span>; })}</div>;
  return <div style={{ fontFamily: 'Mitr', fontWeight: 600, fontSize: size, lineHeight: 0.98, color: '#fff', textShadow: '0 .02em 0 #b9cdd0, 0 .04em 0 #b9cdd0, 0 .06em 0 #9db6bb, 0 .1em .02em #0a2c40, 0 .2em .28em #08222fb0' }}>{line('LIFE', 0)}{line('JOURNEY', 0.22)}</div>;
}
function Opening({ t }: { t: number }) {
  const cam = camDice(t), s = tall ? 0.94 : 1;
  return (
    <During t={t} a={0} b={8.12} style={{ background: skyOf('thailand', cam) }}>
      <World world="thailand" cam={camDice} shake={thud(LAND, 0.3)}>{() => <><Die pose={die(-1)} /><Die pose={die(1)} /><Bits n={260} shape="paper" colors={CONF} f={burst(LAND, [HOME[0], 0.6, HOME[2] + 1.1])} /><Bits n={150} shape="puff" colors={['#ffffff']} glow f={(i, t) => (t < LAND ? puffs(i) : null)} /></>}</World>
      <div className="absolute inset-0" style={{ background: '#fff', opacity: t < LAND ? 0 : 0.85 * Math.exp(-(t - LAND) * 9) }} />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 50% 45%, #0a2c40b8, #0a2c4000)', opacity: span(t, LAND + 0.15, LAND + 0.6) }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(#0b4663d0, #0b466300 46%)', opacity: 1 - span(t, 3.7, 3.95) }} />
      <div className="absolute inset-x-0" style={{ top: tall ? '17%' : '9%' }}><Say t={t} size={112 * s} gone={1.95} words={[['ถ้าเริ่ม', 0.25], ['ชีวิตใหม่', 0.5], ['ได้', 0.75]]} /></div>
      <div className="absolute inset-x-0" style={{ top: tall ? '17%' : '9%' }}><Say t={t} size={112 * s} gone={3.7} words={[['คุณ', 2.25], ['จะเลือก', 2.5], ['แบบไหน?', 2.75]]} /></div>
      <div className="absolute inset-0 grid place-content-center justify-items-center" style={{ paddingBottom: tall ? 260 : 60, transform: `scale(${1 + span(t, LAND, 8) * 0.05})` }}><Logo t={t} at={LAND + 0.04} size={tall ? 216 : 236} /><Sub size={tall ? 64 : 66} k={span(t, 5, 5.4)} style={{ marginTop: 26 }}>Beyond the World</Sub></div>
    </During>
  );
}

// ------------------------------------------------------------------ 8-20  five worlds
interface Stop { world: string; th: string; en: string; line: string; wide: [Cam, Cam]; tall: [Cam, Cam]; rider?: { look: Look; via: 'bus' | 'train' | 'plane' | 'ship' | 'spacecraft'; path: (k: number) => V3; size?: number } }
const STOPS: Stop[] = [
  { world: 'thailand', th: 'ประเทศไทย', en: 'Thailand', line: 'บ้านเกิดแห่งรอยยิ้ม', wide: [[[-9.5, 3, 8.5], [0, 1.2, -1], 44], [[-3.5, 3.6, 10.5], [1.5, 1.2, -1], 40]], tall: [[[-4, 4.2, 13], [1, 1.6, 0], 52], [[1.5, 4.8, 12.5], [1, 1.6, 0], 48]] },
  { world: 'japan', th: 'ญี่ปุ่น', en: 'Japan', line: 'ฝันให้ไกล ทำให้สุด', wide: [[[7.5, 2.6, 11.5], [2, 1.7, 1], 44], [[1.5, 3, 12.5], [2.2, 1.7, 1], 40]], tall: [[[4.6, 4, 15.5], [1.6, 2, 1], 50], [[0.5, 4.4, 14.5], [1.6, 2, 1], 46]] },
  { world: 'global', th: 'มหานครโลก', en: 'Global Cities', line: 'เวทีใหญ่ เดิมพันใหญ่', wide: [[[-12, 3.2, 5.5], [-3, 1.8, -4], 48], [[-8, 3.6, 8], [-1.5, 2, -3], 44]], tall: [[[-9.5, 4.5, 8], [-3.5, 2, -3], 54], [[-6, 4.8, 9.5], [-2.5, 2, -3], 50]] },
  { world: 'mystery', th: 'ดินแดนลึกลับ', en: 'Mystery Lands', line: 'แผนที่หน้าสุดท้ายที่ไม่มีใครวาด', wide: [[[15, 3.6, 15], [6, 2.2, 3], 46], [[10.5, 4.2, 15.5], [5.5, 2.4, 3], 42]], tall: [[[13.5, 4.6, 17.5], [7.4, 2.6, 3], 50], [[10, 5, 17.5], [7.4, 2.6, 3], 46]] },
  { world: 'space', th: 'อวกาศ', en: 'Outer Space', line: 'บ้านหลังต่อไปของมนุษย์', wide: [[[17, 3, 13], [7, 0.4, 2], 48], [[12, 3.6, 16], [6, 0.4, 2.5], 44]], tall: [[[17, 5, 18], [9, 0.8, 3], 54], [[13, 5.4, 19], [8, 0.8, 3], 50]] },
];
const WHIP = 0.2;
/** Every new world pushes the old one out sideways. */
function whip(t: number, a: number, b: number): CSSProperties {
  const i = out(span(t, a - 0.04, a + WHIP)), o = into(span(t, b - WHIP + 0.06, b + 0.02)), x = (1 - i) * 100 - o * 60, fast = (i < 1 ? 1 - i : 0) + o; return { transform: `translate${tall ? 'Y' : 'X'}(${x}%) scale(${1 + fast * 0.06})`, filter: fast > 0.02 ? `blur(${(fast * 14).toFixed(1)}px)` : 'none' };
}
function Pass({ t, a, b, s, n }: { t: number; a: number; b: number; s: Stop; n: number }) {
  const k = pop(span(t, a + 0.1, a + 0.5)), o = into(span(t, b - 0.24, b - 0.02)), W = tall ? 900 : 900;
  return (
    <div className="absolute" style={{ left: tall ? (1080 - W) / 2 : 90, bottom: tall ? 330 : 90, width: W, transform: `translateY(${(1 - k) * 420 + o * 500}px) rotate(${mix(-9, -2.2, k) - o * 8}deg)`, filter: 'drop-shadow(0 22px 30px #08222f70)' }}>
      <div className="ticket flex items-stretch" style={{ '--n': '20px', '--at': '76%', borderRadius: 30 } as CSSProperties}>
        <div style={{ width: '76%', padding: '30px 44px 34px' }}><div className="flex items-center gap-3 text-soft" style={{ fontSize: 28 }}><Airplane weight="fill" size={32} color={THEMES[s.world]!.accent} />บัตรผ่านทาง · {s.en}</div><div className="font-display" style={{ fontWeight: 600, fontSize: 96, lineHeight: 1.2, color: THEMES[s.world]!.accent, whiteSpace: 'nowrap' }}>{s.th}</div><div style={{ fontSize: 34, whiteSpace: 'nowrap' }}>{s.line}</div></div>
        <div className="grid flex-1 place-content-center text-center" style={{ borderLeft: '5px dashed var(--color-line)' }}><div className="text-soft" style={{ fontSize: 26 }}>โลกที่</div><div className="font-display nums" style={{ fontWeight: 600, fontSize: 104, lineHeight: 1 }}>{n}</div></div>
      </div>
    </div>
  );
}
const stopCam = (s: Stop, a: number) => { const [x, y] = tall ? s.tall : s.wide; return (t: number) => camMix(x, y, span(t, a - 0.1, a + 2.1)); }, STOP_CAMS = STOPS.map((s, i) => stopCam(s, 8 + i * 2));
function Worlds({ t }: { t: number }) {
  return (
    <>
      {STOPS.map((s, i) => { const a = 8 + i * 2, b = a + 2, cam = STOP_CAMS[i]!; return <During key={s.world} t={t} a={a - 0.04} b={b + 0.06} style={{ background: skyOf(s.world, cam(t), 78), ...whip(t, a, b) }}><World world={s.world} cam={cam} /><div className="absolute inset-0" style={{ background: 'linear-gradient(#0000 55%, #08222f66)' }} /></During>; })}
      {STOPS.map((s, i) => { const a = 8 + i * 2; return <During key={s.world} t={t} a={a} b={a + 2}><Pass t={t} a={a} b={a + 2} s={s} n={i + 1} /></During>; })}
      <During t={t} a={17.86} b={20.12} style={{ background: t < 18.06 ? 'transparent' : '#0f3b52' }}>
        {STOPS.map((s, i) => { const k = out(span(t, 17.86 + i * 0.09, 18.31 + i * 0.09)), g = 14, n = 5, o = into(span(t, 19.8, 20.1)), size = tall ? (1920 - g * 6) / n : (1920 - g * 6) / n, off = (1 - k) * (i % 2 ? 110 : -110) + o * (i % 2 ? -110 : 110), box: CSSProperties = tall ? { left: g, right: g, top: g + i * (size + g), height: size, transform: `translateX(${off}%)` } : { top: g, bottom: g, left: g + i * (size + g), width: size, transform: `translateY(${off}%)` };
          return <div key={s.world} className="absolute overflow-hidden" style={{ borderRadius: 30, ...box }}><img src={SCENES[`../src/scenes/${s.world}-${tall ? 'wide' : 'tall'}.webp`]} alt="" className="absolute size-full object-cover" style={{ transform: `scale(${1.3 - span(t, 18, 20) * 0.14})` }} /></div>; })}
        <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 44% at 50% 50%, #0a2c40d0, #0a2c4020)', opacity: span(t, 18.3, 18.6) }} />
        <div className="absolute inset-0 grid place-content-center"><Say t={t} size={tall ? 210 : 230} gone={19.75} words={[['5 โลก ', 18.5], ...(tall ? [] : [['1 ชีวิต', 19] as [string, number]])]} />{tall && <Say t={t} size={210} gone={19.75} words={[['1 ชีวิต', 19]]} />}</div>
      </During>
    </>
  );
}

// ------------------------------------------------------------------ 20-34  the real game
interface Take { a: number; b: number; clip: string; from: number; th: string[]; en: string; icon: Icon; zoom: (u: number) => [scale: number, x: number, y: number]; bg: string }
const ease = (u: number, a: number, b: number) => both(span(u, a, b));
const TAKES: Take[] = [
  { a: 20, b: 23, clip: 'person', from: 0, th: ['สร้าง', 'ตัวตนของคุณ'], en: 'Create your character', icon: UsersThree, bg: 'japan', zoom: (u) => (tall ? [1 + 0.06 * u / 3, 50, 25] : [mix(1.5, 1.6, u / 3), 26, 32]) },
  { a: 23, b: 29, clip: 'turn', from: 0, th: ['ทอยเต๋า', 'เลือกทางเดิน'], en: 'Roll. Choose your path.', icon: GameController, bg: 'thailand', zoom: (u) => { const k = ease(u, 0.5, 1.1) - ease(u, 2.5, 3), j = ease(u, 3.9, 4.5); return tall ? [1 + k * 0.35 + j * 0.25, 50, mix(45, 45, k)] : [1 + k * 0.45 + j * 0.4, mix(46, 47, k), mix(40, 42, k)]; } },
  { a: 29, b: 32, clip: 'event', from: 0, th: ['เจอเรื่อง', 'ไม่คาดฝัน'], en: 'Expect the unexpected', icon: Sparkle, bg: 'mystery', zoom: (u) => (tall ? [1.06, 50, 90] : [mix(1.45, 1.55, u / 3), 50, 47]) },
  { a: 32, b: 34, clip: 'work', from: 0, th: ['ทำงาน เก็บเงิน', 'สร้างตัว'], en: 'Work, earn, grow', icon: Briefcase, bg: 'global', zoom: (u) => (tall ? [1.04, 50, 30] : [mix(1.25, 1.35, u / 2), 30, 10]) },
];
const FPS = 60, frame = (clip: string, u: number) => `/cap/${tall ? 'tall' : 'wide'}-${clip}/${String(Math.max(0, Math.floor(u * FPS + 1e-4))).padStart(4, '0')}.jpg`;
function Game({ t }: { t: number }) {
  if (t < 20 || t >= 34.1) return null; const n = Math.min(TAKES.length - 1, TAKES.findLastIndex((k) => t >= k.a)), k = TAKES[n]!, u = Math.min(t - k.a, k.b - k.a - 1 / FPS), i = out(span(t, k.a, k.a + 0.4)), start = out(span(t, 20, 20.45)), end = into(span(t, 33.8, 34.1)), [z, zx, zy] = k.zoom(u), w = tall ? 800 : 1230, h = tall ? 1422 : 692, side = n % 2 ? 1 : -1;
  return (
    <During t={t} a={20} b={34.1} style={{ background: '#0f3b52', transform: `translateX(${-end * 100}%)` }}>
      <img key={k.bg} src={still(k.bg)} alt="" className="absolute size-full object-cover" style={{ transform: `scale(${1.25 + u * 0.02})`, filter: 'blur(16px) saturate(1.15)' }} />
      <div className="absolute inset-0" style={{ background: tall ? 'linear-gradient(#0a2c40e0, #0a2c4066 40%, #0a2c4066)' : 'linear-gradient(90deg, #0a2c40e6, #0a2c4055 60%)' }} />
      <div className="absolute" style={{ perspective: 2200, ...(tall ? { left: 140, top: 420 } : { right: 70, top: (1080 - h) / 2 }) }}>
        <div className="relative overflow-hidden" style={{ width: w, height: h, borderRadius: 34, boxShadow: '0 40px 90px #08222fa0, 0 0 0 12px #fff', transform: `translateY(${(1 - start) * 1200}px) rotateY(${(tall ? 0 : -7) + (1 - i) * side * 16 + Math.sin(t * 0.7) * 1.2}deg) rotateX(${2 + Math.sin(t * 0.9) * 1}deg) rotateZ(${(1 - i) * side * 1.5}deg) scale(${mix(0.94, 1, i)})` }}>
          <img data-cap src={frame(k.clip, k.from + u)} alt="" className="absolute size-full" style={{ transform: `scale(${z})`, transformOrigin: `${zx}% ${zy}%` }} />
        </div>
      </div>
      <div className="absolute" style={tall ? { left: 60, right: 60, top: 96, textAlign: 'center' } : { left: 84, top: 330, width: 540 }}>
        <span className="inline-grid place-items-center" style={{ width: 96, height: 96, borderRadius: 28, background: '#ffb52e', color: '#3b2500', boxShadow: '0 8px 0 #d78800', transform: `scale(${pop(span(t, k.a, k.a + 0.35))}) rotate(${(1 - i) * -40}deg)`, display: tall ? 'none' : 'inline-grid' }}><k.icon weight="fill" size={58} /></span>
        <div key={n} style={{ marginTop: tall ? 0 : 30 }}>{k.th.map((w, j) => <Say key={w} t={t} align={tall ? 'center' : 'left'} size={tall ? 96 : 78} words={[[w, k.a + 0.08 + j * 0.16]]} />)}<Sub size={tall ? 44 : 42} k={span(t, k.a + 0.45, k.a + 0.75)} style={{ marginTop: 12 }}>{k.en}</Sub></div>
      </div>
    </During>
  );
}

// ------------------------------------------------------------------ 34-44  whatever life you like
interface Wish { world: string; node: string; word: string; en: string; icon: Icon; color: string; who: { look: Look; off: V3; size?: number }[]; wide: [Cam, Cam]; tall: [Cam, Cam]; bits: 'coin' | 'paper' | 'gold' | 'heart' | 'star' }
const near = (c: V3, h = 1, yaw = 0, far = 1, up = 0, side = 0.7): { wide: [Cam, Cam]; tall: [Cam, Cam] } => { const at = (d: number, y: number, a: number): V3 => [c[0] + Math.sin(a) * d * far, c[1] + y + up, c[2] + Math.cos(a) * d * far], to: V3 = [c[0], c[1] + h, c[2]]; return { wide: [[at(5.4, 1.7, yaw - 0.35), [to[0] - side, to[1], to[2]], 38], [at(4.4, 1.4, yaw + 0.05), [to[0] - side, to[1], to[2]], 36]], tall: [[at(7, 2, yaw - 0.3), [to[0], to[1] + 0.55, to[2]], 44], [at(5.8, 1.7, yaw + 0.05), [to[0], to[1] + 0.5, to[2]], 42]] }; };
const WISHES: Wish[] = [
  { world: 'global', node: 'dubai', word: 'รวย', en: 'Get rich', icon: CurrencyCircleDollar, color: '#ffb52e', bits: 'coin', who: [{ look: L('a', 3, 1, 0, 0, 1, 7, 1), off: [0, 0, 0] }], ...near([0, 0, 4], 1, -0.5, 0.92, 0.5) },
  { world: 'japan', node: 'kyoto', word: 'เรียนให้สุด', en: 'Learn everything', icon: GraduationCap, color: '#2f7fd1', bits: 'paper', who: [{ look: L('b', 1, 3, 0, 0, 2, 1, 1), off: [0, 0, 0] }], ...near([-6, 0, 0.5], 1, 0, 0.86, 0.9, 0.95) },
  { world: 'thailand', node: 'chiangmai', word: 'มีครอบครัว', en: 'Start a family', icon: Heart, color: '#e63f56', bits: 'heart', who: [{ look: L('a', 2, 0, 0, 0, 0, 2, 0), off: [-0.36, 0, 0] }, { look: L('b', 1, 2, 1, 0, 3, 0, 0), off: [0.36, 0, 0] }, { look: L('c', 1, 4, 1, 2, 2, 3, 0), off: [0, 0, 0.42], size: 0.62 }], ...near([-11, 0, -10], 0.95, 0.35, 0.92, 0.7, 1.35) },
  { world: 'mystery', node: 'floating', word: 'ล่าสมบัติ', en: 'Hunt for treasure', icon: Sparkle, color: '#8b52d6', bits: 'gold', who: [{ look: L('c', 4, 0, 1, 3, 0, 2, 2), off: [0, 0, 0] }], ...near([9, 1.7, 6], 1, 0.1) },
  { world: 'space', node: 'mars', word: 'ไปอยู่ดาวอังคาร', en: 'Move to Mars', icon: Planet, color: '#e8663a', bits: 'star', who: [{ look: L('b', 0, 1, 3, 2, 6, 5, 0), off: [0, 0, 0] }], ...near([1, 0, 8.5], 1, 0, 1.1, 0.2, 1.45) },
];
const WISH_CAMS = WISHES.map((w, i) => { const [x, y] = tall ? w.tall : w.wide, a = 34 + i * 2; return (t: number) => camMix(x, y, out(span(t, a - 0.1, a + 2.2))); });
const jump = (t: number, a: number, h = 0.5) => { const u = (t - a) / 0.5, f = u - Math.floor(u); return u < 0 ? 0 : h * 4 * f * (1 - f) * (Math.floor(u) % 2 ? 0.45 : 1); };
function Wishes({ t }: { t: number }) {
  return (
    <>
      {WISHES.map((w, i) => { const a = 34 + i * 2, b = a + 2, cam = WISH_CAMS[i]!, k = out(span(t, a, a + 0.26)), c: CSSProperties = { clipPath: `circle(${(k * 78).toFixed(2)}% at 50% 55%)` }; return (
        <During key={w.word} t={t} a={a} b={b + 0.28} style={{ background: skyOf(w.world, cam(t), 80), ...(i || t > 34.2 ? c : c) }}>
          <World world={w.world} cam={cam}>{(g) => { const p = g.at.get(w.node)!, y = p.y + (g.tops.get(w.node) ?? 0.15); return (
            <>
              {w.who.map((q, j) => <Fig key={j} look={q.look} pose={(t): Pose => ({ at: [p.x + q.off[0], y, p.z + q.off[2]], yaw: Math.sin((t - a) * 3 + j) * 0.16, hop: jump(t, a + 0.1 + j * 0.12, 0.46), wave: j === 0 ? out(span(t, a + 0.3, a + 0.6)) : 0, size: (q.size ?? 1) * pop(span(t, a - 0.05, a + 0.25)) })} />)}
              {w.bits === 'coin' && <Bits n={90} shape="coin" colors={['#ffc62e', '#ffb52e', '#ffd968']} f={(n, t) => { const u = t - a + 0.6 - rnd(n, 9) * 1.3; return u < 0 ? null : { at: [p.x + (rnd(n) < 0.5 ? -1 : 1) * (0.62 + rnd(n, 4) * 2.2), y + Math.max(0.05, 5 - u * u * 4.2), p.z + (rnd(n, 1) - 0.6) * 3.6], turn: [u * 7 * rnd(n, 2) * (5 - u * u * 4.2 > 0.05 ? 1 : 0), 0, u * 5 * (5 - u * u * 4.2 > 0.05 ? 1 : 0)], size: 0.26 }; }} />}
              {w.bits === 'paper' && <Bits n={46} shape="paper" colors={['#ffffff', '#fff6dc', '#dbeafe']} f={(n, t) => { const u = t - a, r = 1 + rnd(n) * 1.6, g = rnd(n, 1) * TAU + u * 1.8; return u < 0 ? null : { at: [p.x + Math.cos(g) * r, y + 0.2 + ((rnd(n, 2) * 3 + u * 1.3) % 3.2), p.z + Math.sin(g) * r], turn: [Math.sin(u * 5 + n) * 0.8, g, 0.5], size: 0.3 * pop(span(u, 0, 0.3)) }; }} />}
              {w.bits === 'gold' && <Bits n={80} shape="coin" colors={['#ffe28a', '#ffc62e', '#fff4c4']} glow f={(n, t) => { const u = t - a - 0.15; if (u < 0) return null; const g = rnd(n) * TAU, v = 2 + rnd(n, 1) * 3; return { at: [p.x + Math.cos(g) * u * v * 0.7, Math.max(y + 0.05, y + 0.6 + (3 + rnd(n, 2) * 3) * u - 3.4 * u * u), p.z + Math.sin(g) * u * v * 0.6], turn: [u * 9, g, u * 6], size: 0.15 }; }} />}
            </>); }}</World>
          <div className="absolute inset-0" style={{ background: tall ? 'linear-gradient(#08222f99, #08222f00 36%)' : 'linear-gradient(90deg, #08222fa6, #08222f00 58%)' }} />
          {(w.bits === 'heart' || w.bits === 'star') && Array.from({ length: 16 }, (_, n) => { const u = (t - a - rnd(n) * 0.9), k = span(u, 0, 1.4), I = w.icon === Planet ? Sparkle : w.icon; return u > 0 && k < 1 && <I key={n} weight="fill" color={w.bits === 'heart' ? '#ff6f8b' : '#ffe28a'} size={40 + rnd(n, 1) * 70} className="absolute" style={{ left: `${n % 2 ? (tall ? 4 : 50) + rnd(n, 2) * (tall ? 20 : 9) : (tall ? 72 : 86) + rnd(n, 2) * (tall ? 18 : 9)}%`, top: `${74 - k * 52}%`, opacity: clamp(3 - k * 3), transform: `scale(${pop(span(u, 0, 0.3))}) rotate(${Math.sin(u * 5 + n) * 18}deg)` }} />; })}
          <div className="absolute" style={tall ? { left: 0, right: 0, top: 380, textAlign: 'center' } : { left: 110, top: 470 }}><Say t={t} size={tall ? (w.word.length > 11 ? 142 : 176) : w.word.length > 11 ? 150 : 190} align={tall ? 'center' : 'left'} color={w.color === '#2f7fd1' ? '#8fd0ff' : w.color === '#8b52d6' ? '#e0c2ff' : w.color === '#e63f56' ? '#ff9fb2' : w.color === '#e8663a' ? '#ffb08a' : '#ffd35c'} words={[[w.word, a + 0.12]]} /><Sub size={52} k={span(t, a + 0.35, a + 0.6)} style={{ color: '#fff' }}>{w.en}</Sub></div>
        </During>); })}
      <During t={t} a={34} b={44.14}><div className="absolute" style={tall ? { left: 0, right: 0, top: 210 } : { left: 110, top: 300 }}><Say t={t} size={tall ? 130 : 140} align={tall ? 'center' : 'left'} gone={43.9} words={[['อยาก', 34.02]]} /></div></During>
    </>
  );
}

// ------------------------------------------------------------------ 44-50  together
const TABLE: V3 = [-1, 0, 13.5];
const camParty = (t: number): Cam => { const k = out(span(t, 44, 50)); return tall ? camMix([[TABLE[0], 3.4, TABLE[2] + 7.4], [TABLE[0], 1.5, TABLE[2]], 50], [[TABLE[0], 2.8, TABLE[2] + 6.6], [TABLE[0], 1.35, TABLE[2]], 48], k) : camMix([[TABLE[0] - 1.6, 2.4, TABLE[2] + 6.6], [TABLE[0], 1.25, TABLE[2]], 40], [[TABLE[0] + 0.6, 2, TABLE[2] + 5.7], [TABLE[0], 1.2, TABLE[2]], 38], k); };
function Party({ t }: { t: number }) {
  const o = into(span(t, 49.8, 50.1));
  return (
    <During t={t} a={44} b={50.1} style={{ background: skyOf('japan', camParty(t), 60), clipPath: `circle(${out(span(t, 44, 44.3)) * 78}% at 50% 55%)`, transform: `translateY(${-o * 100}%)` }}>
      <World world="japan" cam={camParty}>{(g) => { const p = g.at.get('okinawa')!, y = p.y + (g.tops.get('okinawa') ?? 0.15); return CAST.map((l, i) => { const x = (i - 2.5) * (tall ? 0.45 : 0.66) + (tall ? 0.27 : 0), a = 44.1 + i * 0.25, back = tall ? (i % 2) * 0.75 : Math.abs(i - 2.5) * -0.1; return <Fig key={i} look={l} pose={(t): Pose => ({ at: [p.x + x - 0.3, y, p.z + (tall ? 0.5 : 0.1) - back], yaw: -x * 0.12, hop: t < a + 0.35 ? (1 - out(span(t, a, a + 0.35))) * 2.4 : jump(t, 46 + (i % 2) * 0.25, 0.34), wave: t > 46 ? out(span(t, 46 + i * 0.08, 46.3 + i * 0.08)) : 0, show: t > a, size: 1 })} />; }); }}</World>
      <div className="absolute inset-0" style={{ background: 'linear-gradient(#0a2c40b0, #0a2c4000 48%)' }} />
      <div className="absolute inset-x-0" style={{ top: tall ? 230 : 84 }}>{tall ? <><Say t={t} size={124} words={[['เล่นคนเดียว', 44.3]]} /><Say t={t} size={104} words={[['หรือล้อมวง', 46], ['กับเพื่อน', 46.25]]} /></> : <Say t={t} size={112} words={[['เล่นคนเดียว ', 44.3], ['หรือล้อมวง', 46], ['กับเพื่อน', 46.25]]} />}<Sub size={52} k={span(t, 46.7, 47)} style={{ textAlign: 'center', marginTop: 10 }}>1–6 คน บนจอเดียว{tall ? <br /> : ' · '}1–6 players on one screen</Sub></div>
    </During>
  );
}

// ------------------------------------------------------------------ 50-54  anywhere
function Anywhere({ t }: { t: number }) {
  const a = pop(span(t, 50.1, 50.6)), b = pop(span(t, 50.5, 51)), o = into(span(t, 53.8, 54.05)), u = t - 50, pc = (s: string, i: number) => `/cap/wide-${s}/${String(i).padStart(4, '0')}.jpg`, ph = (s: string, i: number) => `/cap/tall-${s}/${String(i).padStart(4, '0')}.jpg`, f = Math.floor(175 + clamp(u, 0, 3.9) * 48);
  const chip = (I: Icon, s: string, at: number) => { const k = pop(span(t, at, at + 0.32)); return <span className="font-display inline-flex items-center gap-4" style={{ background: '#fff', borderRadius: 26, padding: '16px 30px', fontSize: 44, fontWeight: 500, boxShadow: '0 8px 0 #b9cdd0', transform: `scale(${k})`, whiteSpace: 'nowrap' }}><I weight="fill" size={52} className="text-sea" />{s}</span>; };
  const lap = { w: tall ? 900 : 940 }, W = lap.w, H = (W * 9) / 16;
  return (
    <During t={t} a={50} b={54.1} style={{ background: '#ffb52e', transform: `scale(${1 + o * 0.4})`, opacity: 1 - o }}>
      <div className="absolute inset-0" style={{ background: 'repeating-conic-gradient(from 0deg at 50% 56%, #ffc451 0 9deg, #ffb52e 9deg 18deg)', transform: `scale(1.6) rotate(${u * 5}deg)` }} />
      <div className="absolute" style={{ ...(tall ? { left: 60, top: 640 } : { left: 110, top: 190 }), transform: `translateX(${(1 - a) * -1300}px) rotate(${mix(-14, -3, a)}deg)` }}><div style={{ width: W + 40, padding: 20, background: '#22364a', borderRadius: 34, boxShadow: '0 40px 60px #6b450055' }}><img data-cap src={pc('turn', f)} alt="" style={{ width: W, height: H, borderRadius: 14 }} /></div><div style={{ width: W + 200, height: 30, marginLeft: -80, background: '#dfe8ea', borderRadius: '0 0 40px 40px', boxShadow: '0 16px 24px #6b450044' }} /></div>
      <div className="absolute" style={{ ...(tall ? { right: 70, top: 900 } : { left: 1000, top: 250 }), transform: `translateY(${(1 - b) * 1300}px) rotate(${mix(20, 6, b)}deg)`, padding: 16, background: '#22364a', borderRadius: 54, boxShadow: '0 40px 60px #6b450066' }}><img data-cap src={ph('turn', f)} alt="" style={{ width: tall ? 380 : 354, height: tall ? 676 : 629, borderRadius: 40 }} /></div>
      <div className="absolute" style={tall ? { inset: '150px 40px auto', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 26 } : { left: 1450, top: 330, display: 'grid', gap: 34, justifyItems: 'start' }}>{chip(Laptop, 'คอม', 50.5)}{chip(DeviceMobile, 'มือถือ', 51)}{chip(Translate, 'ไทย / English', 51.5)}{chip(GlobeHemisphereEast, 'ไม่ต้องติดตั้ง', 52)}</div>
    </During>
  );
}

// ------------------------------------------------------------------ 54-60  the invitation
const END: V3 = [-8, 0, 10];
const camEnd = (t: number): Cam => { const k = out(span(t, 54, 60)); return tall ? camMix([[END[0] + 1.4, 2.2, END[2] + 7], [END[0], 2.4, END[2]], 52], [[END[0] + 0.4, 3.4, END[2] + 9.4], [END[0], 2.9, END[2]], 52], k) : camMix([[END[0] + 0.6, 2.2, END[2] + 5.6], [END[0], 1.9, END[2]], 44], [[END[0] + 0.2, 2.9, END[2] + 6.6], [END[0], 2.75, END[2]], 46], k); };
function Finale({ t }: { t: number }) {
  const k = pop(span(t, 55, 55.5)), pulse = 1 + 0.035 * Math.max(0, Math.sin((t - 56) * TAU)) * (t > 56 && t < 59 ? 1 : 0), fade = span(t, 59.55, 60);
  return (
    <During t={t} a={53.9} b={60.1} style={{ background: skyOf('thailand', camEnd(t), 70), opacity: span(t, 53.9, 54.05) }}>
      <World world="thailand" cam={camEnd}>{(g) => { const p = g.at.get('phuket')!, y = p.y + (g.tops.get('phuket') ?? 0.15); return <>{CAST.map((l, i) => { const x = (i - 2.5) * (tall ? 0.5 : 0.72); return <Fig key={i} look={l} pose={(t): Pose => ({ at: [p.x + x, y, p.z + 1 - (i % 2) * 0.55], yaw: 0.12, hop: jump(t, 54 + (i % 2) * 0.25, 0.42) * (1 - span(t, 57.6, 58.2)), wave: 1 })} />; })}<Bits n={260} shape="paper" colors={CONF} f={burst(54, [p.x, 0.5, p.z - 1], 1.1, 1.4)} /><Bits n={200} shape="paper" colors={CONF} f={burst(56, [p.x + 1, 0.5, p.z - 1.4], 1.1, 1.4)} /></>; }}</World>
      <div className="absolute inset-0" style={{ background: tall ? 'linear-gradient(#0a2c40c0, #0a2c4055 56%, #0a2c4000 70%)' : 'linear-gradient(#0a2c40a0, #0a2c4030 62%, #0a2c4000 80%)' }} />
      <div className="absolute inset-x-0 grid justify-items-center" style={{ top: tall ? 150 : 56 }}><Logo t={t} at={54.02} size={tall ? 190 : 136} /><Sub size={tall ? 54 : 44} k={span(t, 54.6, 54.9)} style={{ marginTop: 14 }}>ชีวิตของคุณ ทางของคุณ จักรวาลของคุณ</Sub></div>
      <div className="absolute" style={{ left: '50%', top: tall ? 760 : 410, width: tall ? 940 : 1180, transform: `translateX(-50%) translateY(${(1 - k) * 700}px) rotate(${mix(6, -1.5, k)}deg) scale(${pulse})`, filter: 'drop-shadow(0 24px 34px #08222f88)' }}>
        <div className="ticket flex items-stretch" style={{ '--n': '20px', '--at': tall ? '66%' : '75%', borderRadius: 30 } as CSSProperties}>
          <div style={{ width: tall ? '66%' : '75%', padding: tall ? '34px 36px' : '30px 50px' }}><div className="font-display" style={{ fontWeight: 600, fontSize: tall ? 94 : 104, lineHeight: 1.15, color: '#d92f49' }}>เล่นฟรีเลย!</div><div className="font-display" style={{ fontSize: tall ? 36 : 45, fontWeight: 500, whiteSpace: 'nowrap', marginTop: 6 }}>{tall ? <>p-kittisak.github.io<br />/Life-Journey</> : 'p-kittisak.github.io/Life-Journey'}</div></div>
          <div className="grid flex-1 place-items-center" style={{ borderLeft: '5px dashed var(--color-line)', padding: 24 }}><div style={{ width: tall ? 250 : 208, height: tall ? 250 : 208 }} dangerouslySetInnerHTML={{ __html: qr }} /></div>
        </div>
      </div>
      <div className="absolute inset-0" style={{ background: '#0a2c40', opacity: fade }} />
    </During>
  );
}

function Trailer() {
  const [t, set] = useState(0);
  (window as unknown as { seek: (t: number) => Promise<void> }).seek = async (v) => {
    now.t = v; flushSync(() => set(v)); advance(v);
    await Promise.all([...document.querySelectorAll<HTMLImageElement>('img')].map((i) => i.decode().catch(() => undefined)));
  };
  return <div className="relative h-full w-full overflow-hidden bg-sea-deep"><Opening t={t} /><Worlds t={t} /><Game t={t} /><Wishes t={t} /><Party t={t} /><Anywhere t={t} /><Finale t={t} /></div>;
}
(window as unknown as { score: typeof score }).score = score;
void document.fonts.ready.then(() => { createRoot(document.getElementById('root')!).render(<Trailer />); });
