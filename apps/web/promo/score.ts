import { audio, type Sound } from '../src/audio/audio.ts';
import { type Song, SONGS, type Voice } from '../src/audio/songs.ts';

// The trailer's music and sounds, made with the game's own instruments. 120 beats a minute: a beat is 0.5 s, a bar 2 s, and every cut falls on a bar.
interface Synth {
  ctx: unknown; music: GainNode; sfx: GainNode; hiss: AudioBuffer; play(n: Sound, k?: number): void;
  tone(type: OscillatorType, f: number, t: number, attack: number, len: number, v: number, out: AudioNode, to?: number): void; drum(t: number, from: number, to: number, len: number, v: number, out: AudioNode): void;
  noise(t: number, len: number, f: number, v: number, out: AudioNode, type?: BiquadFilterType, to?: number): void; note(v: Voice, n: number, t: number, out: AudioNode, k: number): void; pad(s: Song, n: number, t: number, len: number, out: AudioNode): void;
}
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12), LEN = 60, RATE = 48000;
const C = { I: [0, 4, 7, 11], ii: [2, 5, 9, 12], iii: [4, 7, 11, 14], IV: [5, 9, 12, 16], V: [7, 11, 14, 17], vi: [9, 12, 16, 19] };

type Takes = Record<string, [t: number, name: Sound, n: number][]>;
const STEP = 4, REST = 3.2, hush = (c: BaseAudioContext, len: number, f: (i: number, n: number) => number, ch: number) => { const b = c.createBuffer(ch, Math.round(RATE * len), RATE); for (let k = 0; k < ch; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = f(i, d.length); } return b; };
/** Plays what begins in one stretch of four seconds, and what is left of it afterwards: music on two channels, sounds on two more. */
async function stretch(takes: Takes, from: number, dips: [t: number, to: number, back: number][]) {
  const c = new OfflineAudioContext(4, (STEP + REST) * RATE, RATE), proto = Object.getPrototypeOf(audio) as Synth, s = Object.create(proto) as Synth, join = c.createChannelMerger(4); let at = 0; join.connect(c.destination);
  s.ctx = new Proxy(c, { get: (o, k) => { if (k === 'currentTime') return at; if (k === 'state') return 'running'; const v = Reflect.get(o, k) as unknown; return typeof v === 'function' ? v.bind(o) : v; } });
  const gain = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, bus = (ch: number) => { const g = c.createGain(), two = c.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(two); two.connect(join, 0, ch); two.connect(join, 1, ch + 1); return g; };
  const music = bus(0), fx = bus(2); s.music = music; s.sfx = fx; s.hiss = hush(c, 1, () => Math.random() * 2 - 1, 1);
  const T0 = from, mine = (t: number) => t >= from - 1e-6 && t < from + STEP - 1e-6; // everything is asked for in every stretch, and only played in its own
  s.tone = (type, f, t, attack, len, v, out, to) => { if (mine(t)) proto.tone.call(s, type, f, t - from, attack, len, v, out, to); }; s.noise = (t, len, f, v, out, type, to) => { if (mine(t)) proto.noise.call(s, t - from, len, f, v, out, type, to); }; s.pad = (song, n, t, len, out) => { if (mine(t)) proto.pad.call(s, song, n, t - from, len, out); };
  const side = (x: number) => { const p = c.createStereoPanner(); p.pan.value = x; p.connect(fx); return p; }, dip = (t: number, to: number, back: number) => { if (mine(t)) dips.push([t, to, back]); };

  // ---- sounds that the game itself does not need
  const game = (name: Sound, t: number, n = 0) => { at = t; s.play(name, n); at = 0; };
  const sweep = (t: number, len: number, from: number, to: number, v: number, peak = 0.5, pan = [0, 0]) => { if (!mine(t)) return; t -= T0; const b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); b.buffer = s.hiss; b.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * peak); g.gain.exponentialRampToValueAtTime(0.0001, t + len); p.pan.setValueAtTime(pan[0]!, t); p.pan.linearRampToValueAtTime(pan[1]!, t + len); b.connect(f).connect(g).connect(p).connect(fx); b.start(t); b.stop(t + len + 0.05); };
  /** Peaks exactly on `t`. */
  const whoosh = (t: number, v = 0.5, dir = 1) => sweep(t - 0.22, 0.5, 350, 3800, v, 0.46, [-0.7 * dir, 0.7 * dir]);
  const boom = (t: number, v = 1) => { s.drum(t, 150, 34, 0.9, 0.95 * v, fx); s.drum(t, 70, 28, 1.5, 0.55 * v, fx); s.noise(t, 0.22, 900, 0.7 * v, fx, 'lowpass', 120); s.noise(t, 1.9, 5200, 0.2 * v, fx, 'highpass'); dip(t, 0.3, 0.55); };
  const thunk = (t: number, v = 1) => { s.drum(t, 210, 70, 0.13, 0.5 * v, fx); s.noise(t, 0.05, 1700, 0.35 * v, fx); };
  const bop = (t: number, n: number, v = 1) => { s.tone('sine', hz(n), t, 0.002, 0.13, 0.26 * v, fx, hz(n + 7)); s.noise(t, 0.02, 2600, 0.12 * v, fx); };
  const riser = (t: number, len: number, v = 0.35) => { sweep(t, len, 300, 7000, v, 0.97); s.tone('sawtooth', hz(48), t, len * 0.95, 0.05, 0.05, fx, hz(49)); if (!mine(t)) return; t -= T0; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz(60), t); o.frequency.exponentialRampToValueAtTime(hz(84), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + len * 0.96); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(fx); o.start(t); o.stop(t + len); };
  const shine = (t: number, notes: number[], gap = 0.045, v = 0.1) => notes.forEach((n, i) => s.tone('sine', hz(n), t + i * gap, 0.002, 0.7, v, side(((i % 3) - 1) * 0.6)));

  // ---- music
  const chord = (bar: number, ch: number[], len = 2, k = 1) => { const g = gain(k * 0.5, music); for (const n of ch) if (mine(bar * 2)) s.pad({ ...SONGS.menu!, pad: 'warm' }, 60 + n - (n > 12 ? 12 : 0), bar * 2, len * 1.05, g); };
  const bass = (bar: number, ch: number[], pattern: string, v = 0.34) => [...pattern].forEach((x, i) => { if (x === 'x') s.tone('triangle', hz(36 + (ch[0]! % 12) + (x === 'x' && i === 6 ? 7 : 0)), bar * 2 + i * 0.25, 0.004, 0.3, v, music); });
  const beat = (bar: number, pattern: string, v = 1) => [...pattern].forEach((x, i) => { const t = bar * 2 + (i * 2) / pattern.length; if (x === 'k') { s.drum(t, 135, 44, 0.2, 0.62 * v, music); dip(t, 0.74, 0.18); } if (x === 's') { s.noise(t, 0.15, 1900, 0.3 * v, music); s.drum(t, 230, 150, 0.08, 0.2 * v, music); } if (x === 'h' || x === 's') s.noise(t, 0.04, 8000, 0.09 * v, music, 'highpass'); });
  const lead = (bar: number, song: string, line: number, voice?: Voice, k = 1.25, up = 0) => { const q = SONGS[song]!, l = q.scale.length; q.lead[line]!.split(' ').forEach((n, i) => { if (n === '.') return; const v = Number(n); s.note(voice ?? q.voice, 60 + q.scale[v % l]! + 12 * Math.floor(v / l) + up, bar * 2 + i * 0.25, music, k * (i % 2 ? 0.85 : 1)); }); };
  const stab = (t: number, ch: number[], v = 1) => { for (const n of ch) { s.tone('sawtooth', hz(60 + n), t, 0.004, 0.34, 0.055 * v, music); s.tone('triangle', hz(72 + n), t, 0.004, 0.5, 0.075 * v, music); } };
  const roll = (from: number, to: number) => { for (let t = from, i = 0; t < to - 0.01; t += t > to - 0.5 ? 0.0625 : 0.125, i++) s.noise(t, 0.07, 2000, 0.07 + (0.24 * (t - from)) / (to - from), music); };

  // 0-4 falling
  chord(0, C.vi, 2, 1.3); chord(1, C.IV, 2, 1.5); [0, 1, 2, 2.5, 3, 3.25, 3.5].forEach((t) => s.drum(t, 88, 40, 0.24, 0.42, music)); [69, 72, 76, 79, 77, 76, 72, 79].forEach((n, i) => s.note('glass', n, i * 0.5, music, 0.8));
  sweep(0, 3.95, 500, 1500, 0.2, 0.9, [-0.5, 0.5]); [0.25, 0.5, 0.75].forEach((t, i) => bop(t, 67 + i * 2)); [2.25, 2.5, 2.75].forEach((t, i) => bop(t, 69 + i * 3)); whoosh(1.45, 0.24, -1); whoosh(2.1, 0.24); riser(2, 1.9, 0.4); s.tone('sine', hz(96), 2.9, 0.05, 1.0, 0.09, fx, hz(60));
  // 4-8 the name
  boom(4, 1.15); thunk(4.42, 0.9); thunk(4.66, 0.5); [...'LIFE'].forEach((_l, i) => bop(4.12 + i * 0.055, 72 + i * 2, 0.8)); [...'JOURNEY'].forEach((_l, i) => bop(4.34 + i * 0.055, 74 + i * 2, 0.7)); shine(5, [84, 88, 91, 96, 100]);
  for (const [b, ch, l] of [[2, C.I, 0], [3, C.V, 7]] as const) { chord(b, ch, 2, 1.4); bass(b, ch, 'x..xx.x.'); beat(b, 'khhkshhk'.replace(/k(?=s)/, 'h')); lead(b, 'menu', l, 'keys', 1.5); stab(b * 2, ch); } roll(7.5, 8);
  // 8-18 five worlds, each with the instrument and tune it has in the game
  (['thailand', 'japan', 'global', 'mystery', 'space'] as const).forEach((w, i) => { const b = 4 + i, ch = [C.I, C.vi, C.IV, C.ii, C.V][i]!, t = b * 2; chord(b, ch, 2, 1.3); bass(b, ch, i > 2 ? 'x...x.x.' : 'x..xx.x.'); beat(b, i > 2 ? 'k.h.s.hh' : 'k.hksh.h', 0.95); lead(b, w, 0, undefined, 1.7, w === 'space' ? 0 : 0); stab(t, ch, 0.8); whoosh(t, 0.62, i % 2 ? -1 : 1); thunk(t + 0.3, 0.85); game('turn', t + 0.42); });
  // 18-20 all of them
  chord(9, C.V, 2, 1.4); bass(9, C.V, 'x.x.x.xx'); beat(9, 'k...s...'); for (let i = 0; i < 5; i++) { sweep(18 + i * 0.09, 0.3, 700, 3000, 0.3, 0.3, [i / 2 - 1, i / 2 - 1]); bop(18.14 + i * 0.09, 67 + i * 3, 0.7); } boom(18.5, 0.62); boom(19, 0.8); roll(19.25, 20); riser(19, 0.97, 0.3);
  // 20-34 the game being played: lighter, so that its own sounds are heard
  [C.I, C.vi, C.IV, C.V, C.I, C.ii, C.V].forEach((ch, i) => { const b = 10 + i; chord(b, ch, 2, 1.1); bass(b, ch, 'x..x..x.', 0.28); beat(b, i % 2 ? 'k.h.s.hh' : 'k.h.s.h.', 0.72); lead(b, 'thailand', i, 'mallet', 1.05); }); roll(33.25, 34);
  whoosh(20, 0.6); [23, 29, 32].forEach((t, i) => { whoosh(t, 0.55, i % 2 ? 1 : -1); thunk(t + 0.08, 0.7); });
  for (const [a, clip] of [[20, 'person'], [23, 'turn'], [29, 'event'], [32, 'work']] as const) for (const [t, name, n] of takes[clip] ?? []) game(name, a + t, n);
  [0.5, 1, 1.5, 2, 2.25, 2.5, 2.75].forEach((t, i) => bop(20 + t, 64 + [0, 2, 4, 7, 9, 12, 14][i]!, 0.75)); thunk(24.5, 0.9); shine(24.6, [79, 84, 88]); game('tap', 26.5); whoosh(27.3, 0.3); game('good', 28.7); game('event', 29.12); game('tap', 30.25); game('good', 30.36); for (const t of [32.3, 33.3]) { game('coin', t); game('coin', t + 0.12); } riser(33, 0.98, 0.26);
  // 34-44 whatever life you like
  [C.IV, C.V, C.vi, C.iii, C.V].forEach((ch, i) => { const b = 17 + i, t = b * 2; chord(b, ch, 2, 1.5); bass(b, ch, 'x.xxx.x.'); beat(b, 'k.hks.hk'); lead(b, 'global', [0, 1, 4, 5, 0][i]!, i === 3 ? 'bell' : 'keys', 1.5); stab(t, ch, 1.1); stab(t + 0.75, ch, 0.6); whoosh(t, 0.6, i % 2 ? -1 : 1); s.drum(t, 140, 40, 0.5, 0.55, fx); thunk(t + 0.12, 0.6); });
  for (let i = 0; i < 16; i++) s.tone('square', hz(86 + ((i * 5) % 12)), 34.25 + i * 0.09, 0.002, 0.12, 0.035, side(((i * 7) % 9) / 4.5 - 1)); // coins
  for (let i = 0; i < 9; i++) sweep(36.15 + i * 0.17, 0.13, 1800, 5200, 0.16, 0.3, [((i * 5) % 7) / 3.5 - 1, 0]); game('quest', 36.3); // pages
  game('good', 38.3); shine(38.9, [76, 79, 84, 88], 0.09); game('achievement', 40.2); shine(40.7, [91, 96, 98, 103, 108], 0.06); sweep(42, 1.7, 120, 1500, 0.5, 0.35); s.tone('sawtooth', hz(36), 42, 0.2, 1.3, 0.12, fx, hz(60)); shine(42.4, [88, 95, 100], 0.12); // treasure, a rocket
  // 44-50 together
  [C.I, C.vi, C.IV].forEach((ch, i) => { const b = 22 + i; chord(b, ch, 2, 1.4); bass(b, ch, 'x..xx.x.'); beat(b, i ? 'k.hks.hk' : 'k.h.s.h.'); lead(b, 'menu', [4, 5, 6][i]!, 'keys', 1.5); }); boom(44, 0.5); whoosh(44, 0.5);
  for (let i = 0; i < 6; i++) { const t = 44.1 + i * 0.25; sweep(t, 0.3, 1600, 500, 0.12, 0.3); thunk(t + 0.33, 0.6); bop(t + 0.33, 67 + [0, 2, 4, 7, 9, 12][i]!, 0.8); } bop(46, 74); bop(46.25, 79); for (let i = 0; i < 8; i++) s.noise(46.5 + i * 0.5 - (i % 2 ? 0 : 0), 0.09, 1500, i > 6 ? 0 : 0.26, fx); game('good', 46.75); // claps
  // 50-54 anywhere
  [C.ii, C.V].forEach((ch, i) => { const b = 25 + i; chord(b, ch, 2, 1.3); bass(b, ch, 'x.x.x.x.'); beat(b, 'k.h.k.h.', 0.9); lead(b, 'menu', [6, 3][i]!, 'pluck', 1.3); }); whoosh(50, 0.65); thunk(50.4, 0.9); whoosh(50.6, 0.4, -1); thunk(50.85, 0.8); [50.5, 51, 51.5, 52].forEach((t, i) => { bop(t + 0.06, 72 + [0, 4, 7, 12][i]!, 1.1); }); roll(52.5, 54); riser(52, 1.95, 0.42);
  // 54-60 the invitation
  boom(54, 1.15); [...'LIFEJOURNEY'].forEach((_l, i) => bop(54.1 + i * 0.05, 72 + i * 2, 0.6)); game('festival', 54.15); for (const [b, ch, l] of [[27, C.I, 0], [28, C.IV, 6]] as const) { chord(b, ch, 2, 1.5); bass(b, ch, 'x..xx.x.'); beat(b, 'k.hks.hk'); lead(b, 'menu', l, 'keys', 1.6); lead(b, 'menu', l, 'bell', 0.7, 12); stab(b * 2, ch); }
  whoosh(55, 0.55); thunk(55.32, 1); game('fanfare', 56); boom(58, 0.7); for (const n of [0, 4, 7, 12, 16]) { s.tone('triangle', hz(60 + n), 58, 0.01, 1.9, 0.13, music); s.note('bell', 72 + n, 58 + n * 0.012, music, 0.9); } s.tone('triangle', hz(36), 58, 0.01, 1.8, 0.4, music); shine(58.2, [84, 88, 91, 96, 100, 103], 0.07);

  return c.startRendering();
}
export async function score(takes: Takes) {
  const dips: [number, number, number][] = [], starts = Array.from({ length: LEN / STEP }, (_, i) => i * STEP), parts = await Promise.all(starts.map((t) => stretch(takes, t, dips)));
  const c = new OfflineAudioContext(2, LEN * RATE, RATE), master = c.createDynamicsCompressor(), node = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  master.threshold.value = -14; master.ratio.value = 2.6; master.attack.value = 0.006; master.release.value = 0.16; master.connect(c.destination);
  const duck = node(1, master), music = node(0.66, duck), fx = node(1.15, master), room = c.createConvolver(); room.buffer = hush(c, 2.6, (i, n) => (Math.random() * 2 - 1) * (1 - i / n) ** 3, 2); room.connect(node(0.32, master)); music.connect(node(0.34, room)); fx.connect(node(0.3, room));
  dips.sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([t, to, back], i, all) => { if (i && all[i - 1]![0] === t) return; const next = all.find((d) => d[0] > t)?.[0] ?? LEN, end = Math.min(t + back, next - 0.005); duck.gain.setValueAtTime(to, t); if (end > t) duck.gain.linearRampToValueAtTime(to + ((1 - to) * (end - t)) / back, end); });
  parts.forEach((p, i) => [music, fx].forEach((out, k) => { const b = c.createBuffer(2, p.length, RATE), src = c.createBufferSource(); b.copyToChannel(p.getChannelData(k * 2), 0); b.copyToChannel(p.getChannelData(k * 2 + 1), 1); src.buffer = b; src.connect(out); src.start(starts[i]!); }));
  const buf = await c.startRendering(), l = buf.getChannelData(0), r = buf.getChannelData(1), pcm = new Int16Array(l.length * 2); let peak = 0;
  for (let i = 0; i < l.length; i++) peak = Math.max(peak, Math.abs(l[i]!), Math.abs(r[i]!));
  for (let i = 0; i < l.length; i++) { const t = i / RATE, f = Math.min(1, t / 0.03, Math.max(0, (LEN - t) / 0.45)); pcm[i * 2] = (l[i]! / peak) * 0.94 * f * 32767; pcm[i * 2 + 1] = (r[i]! / peak) * 0.94 * f * 32767; }
  const bytes = new Uint8Array(pcm.buffer); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768)); return { peak, pcm: btoa(text) };
}
