import { useSettings } from '../lib/settings.ts';
import { type Song, SONGS, type Voice } from './songs.ts';

export type Sound = 'round' | 'turn' | 'dice' | 'step' | 'travel' | 'event' | 'good' | 'bad' | 'tick' | 'coin' | 'pay' | 'quest' | 'achievement' | 'card' | 'festival' | 'fanfare' | 'no' | 'tap';
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** All music and sound is made here from oscillators and noise; there are no audio files. */
class Sounds {
  private ctx: AudioContext | null = null;
  private music!: GainNode; private sfx!: GainNode; private room!: ConvolverNode; private wet!: GainNode; private hiss!: AudioBuffer;
  private name = 'menu'; private timer = 0; private beat = 0; private at = 0; private fade: GainNode | null = null; private turn = 0; private hushed = false;
  /** Browsers only allow sound after the first tap or key. */
  constructor() { const start = () => { this.start(); for (const e of ['pointerdown', 'keydown'] as const) removeEventListener(e, start); }; for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, start); document.addEventListener('visibilitychange', () => { if (document.hidden) void this.ctx?.suspend(); else void this.ctx?.resume(); }); useSettings.subscribe(() => this.levels()); }

  private start() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const c = (this.ctx = new AudioContext()), master = c.createDynamicsCompressor(); master.connect(c.destination);
    this.music = c.createGain(); this.sfx = c.createGain(); this.wet = c.createGain(); this.room = c.createConvolver();
    const len = c.sampleRate * 2.4, tail = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = tail.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    this.room.buffer = tail; this.wet.connect(this.room).connect(this.music); this.music.connect(master); this.sfx.connect(master);
    this.hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = this.hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    this.levels(true); this.play_(this.name);
  }
  /** Silence while something else has the ear, such as the film. */
  hush(on: boolean) { this.hushed = on; this.levels(on); }
  private levels(now = false) {
    if (!this.ctx) return; const s = useSettings.getState(), t = this.ctx.currentTime, k = now ? 0.01 : 0.12;
    this.music.gain.setTargetAtTime(s.muted || this.hushed ? 0 : s.music * 0.55, t, k); this.sfx.gain.setTargetAtTime(s.muted || this.hushed ? 0 : s.sfx * 0.7, t, k);
  }

  // ---- music
  world(name: string) { if (name === this.name) return; this.name = name; if (this.ctx) this.play_(name); }
  private play_(name: string) {
    const c = this.ctx!, song = SONGS[name] ?? SONGS.menu!; clearInterval(this.timer);
    if (this.fade) { const old = this.fade; old.gain.setTargetAtTime(0, c.currentTime, 0.5); setTimeout(() => old.disconnect(), 3000); }
    const out = (this.fade = c.createGain()); out.gain.value = 0; out.gain.setTargetAtTime(1, c.currentTime + 0.3, 0.9); out.connect(this.music); const send = c.createGain(); send.gain.value = song.echo; out.connect(send).connect(this.wet);
    this.beat = 0; this.turn = 0; this.at = c.currentTime + 0.4;
    this.timer = window.setInterval(() => { if (c.state !== 'running') return; if (this.at < c.currentTime) this.at = c.currentTime + 0.05; while (this.at < c.currentTime + 0.6) this.eighth(song, out); }, 200);
  }
  private eighth(s: Song, out: AudioNode) {
    const long = 30 / s.bpm, i = this.beat % 8, bar = Math.floor(this.beat / 8) % 8, t = this.at + (i % 2 ? (s.swing ?? 0) * long : 0), chord = s.chords[bar]!, quiet = this.turn % 4 === 3;
    if (!i) { for (const n of chord) this.pad(s, s.root + n - (n > 12 ? 12 : 0), t, long * 8.4, out); }
    if (s.bass[i] === 'x') this.tone('triangle', hz(s.root + chord[i === 6 ? 2 : 0]! - 24 + (chord[0]! < 0 ? 12 : 0)), t, 0.004, long * 1.6, 0.26, out);
    // the tune rests every fourth time round, and changes an octave now and then, so that it does not wear out
    const n = s.lead[bar]!.split(' ')[i]!;
    if (n !== '.' && !quiet) { const k = Number(n), l = s.scale.length, up = this.turn % 4 === 2 && bar >= 4 ? 12 : 0; this.note(s.voice, s.root + s.scale[k % l]! + 12 * Math.floor(k / l) + up, t, out, i ? 0.8 : 1); }
    if (quiet && i % 2 === 0) this.note(s.voice, s.root + chord[(i / 2 + bar) % chord.length]! + 12, t, out, 0.45);
    const d = s.drums?.[i];
    if (d === 'k') this.drum(t, 110, 44, 0.16, 0.34, out); if (d === 's') this.noise(t, 0.11, 1900, 0.09, out, 'bandpass'); if (d === 'h' || d === 's') this.noise(t, 0.035, 7500, 0.045, out, 'highpass');
    this.at += long; if (++this.beat % 64 === 0) this.turn++;
  }
  private pad(s: Song, n: number, t: number, len: number, out: AudioNode) {
    const c = this.ctx!, g = c.createGain(), f = c.createBiquadFilter(), v = { warm: 0.04, choir: 0.036, air: 0.034 }[s.pad]; f.type = 'lowpass'; f.frequency.value = { warm: 900, choir: 1300, air: 1700 }[s.pad];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * 0.25); g.gain.setValueAtTime(v, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len); f.connect(g).connect(out);
    for (const d of [-6, 6]) { const o = c.createOscillator(); o.type = s.pad === 'air' ? 'triangle' : 'sawtooth'; o.frequency.value = hz(n); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + len + 0.05); }
  }
  private note(v: Voice, n: number, t: number, out: AudioNode, k: number) {
    const f = hz(n);
    if (v === 'mallet') { this.tone('sine', f, t, 0.002, 0.42, 0.24 * k, out); this.tone('sine', f * 3.93, t, 0.001, 0.09, 0.09 * k, out); }
    else if (v === 'pluck') { this.tone('triangle', f, t, 0.002, 0.9, 0.2 * k, out); this.tone('sawtooth', f * 2, t, 0.001, 0.16, 0.035 * k, out); }
    else if (v === 'keys') { this.tone('triangle', f, t, 0.004, 0.65, 0.17 * k, out); this.tone('sine', f * 2, t, 0.003, 0.3, 0.06 * k, out); }
    else if (v === 'bell') { this.tone('sine', f, t, 0.003, 1.9, 0.14 * k, out); this.tone('sine', f * 2.76, t, 0.002, 0.8, 0.05 * k, out); }
    else if (v === 'glass') { this.tone('sine', f * 2, t, 0.02, 1.8, 0.09 * k, out); this.tone('triangle', f, t, 0.03, 1.4, 0.08 * k, out); }
    else this.tone('sine', f, t, 0.05, 0.6, 0.16 * k, out);
  }

  // ---- building blocks
  private tone(type: OscillatorType, f: number, t: number, attack: number, len: number, v: number, out: AudioNode, to?: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0004, t + attack + len); o.connect(g).connect(out); o.start(t); o.stop(t + attack + len + 0.02);
  }
  private drum(t: number, from: number, to: number, len: number, v: number, out: AudioNode) { this.tone('sine', from, t, 0.002, len, v, out, to); }
  private noise(t: number, len: number, f: number, v: number, out: AudioNode, type: BiquadFilterType = 'bandpass', to?: number) {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.hiss; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }

  // ---- short sounds
  play(name: Sound, n = 0) {
    const c = this.ctx; if (!c || c.state !== 'running' || useSettings.getState().muted) return;
    const t = c.currentTime + 0.005, o = this.sfx, run = (type: OscillatorType, notes: number[], gap: number, len: number, v: number) => notes.forEach((m, i) => this.tone(type, hz(m), t + i * gap, 0.004, len, v, o));
    switch (name) {
      case 'tap': this.tone('sine', 620, t, 0.002, 0.05, 0.13, o, 480); break;
      case 'dice': for (let i = 0; i < 9; i++) { const at = t + i * i * 0.0135; this.noise(at, 0.035, 2300 + Math.random() * 1500, 0.4, o); this.drum(at, 260 + Math.random() * 90, 160, 0.04, 0.2, o); } break;
      case 'step': this.tone('sine', hz(67 + [0, 2, 4, 7, 9][n % 5]!), t, 0.002, 0.09, 0.2, o); this.noise(t, 0.03, 900, 0.12, o); break;
      case 'travel': this.noise(t, 1.5, 300, 0.3, o, 'bandpass', 2600); run('triangle', [60, 64, 67, 72, 76], 0.16, 0.5, 0.14); break;
      case 'round': run('triangle', [67, 72, 76], 0.1, 0.35, 0.18); break;
      case 'turn': run('sine', [72, 79], 0.09, 0.3, 0.22); break;
      case 'event': run('triangle', [64, 69, 71, 76], 0.07, 0.3, 0.16); break;
      case 'good': run('triangle', [72, 76, 79, 84], 0.075, 0.4, 0.18); break;
      case 'bad': run('triangle', [63, 60, 56], 0.13, 0.4, 0.2); break;
      case 'tick': run('sine', [76], 0, 0.08, 0.14); break;
      case 'coin': run('square', [88, 93], 0.06, 0.16, 0.06); break;
      case 'pay': this.noise(t, 0.09, 1500, 0.14, o, 'bandpass', 700); this.tone('sine', 330, t, 0.002, 0.1, 0.12, o, 240); break;
      case 'quest': run('triangle', [69, 74, 78, 81], 0.09, 0.45, 0.17); break;
      case 'achievement': run('triangle', [72, 76, 79, 84, 88, 91], 0.07, 0.6, 0.16); break;
      case 'card': this.noise(t, 0.16, 1200, 0.28, o, 'bandpass', 4200); this.tone('sine', 500, t + 0.05, 0.01, 0.16, 0.12, o, 900); break;
      case 'festival': run('triangle', [67, 71, 74, 79, 83, 86, 91], 0.08, 0.5, 0.15); for (let i = 0; i < 4; i++) this.drum(t + i * 0.16, 170, 80, 0.12, 0.3, o); break;
      case 'fanfare': run('sawtooth', [60, 64, 67], 0, 0.5, 0.05); for (const [i, m] of [67, 67, 67, 72, 76, 72, 79].entries()) this.tone('triangle', hz(m), t + [0, 0.14, 0.28, 0.42, 0.66, 0.9, 1.08][i]!, 0.01, i === 6 ? 1.4 : 0.35, 0.22, o); break;
      case 'no': run('square', [50, 47], 0.08, 0.12, 0.07); break;
    }
  }
}
export const audio = new Sounds();
