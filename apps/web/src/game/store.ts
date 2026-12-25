import type { Action, Applied, GameState, LogEntry, Params, Transport } from '@lj/engine';
import { create } from 'zustand';
import { audio } from '../audio/audio.ts';
import { engine } from '../lib/engine.ts';
import { writeSave } from '../lib/saves.ts';
import { useSettings } from '../lib/settings.ts';

export interface Toast { id: number; key: string; params?: Params; tone: 'good' | 'bad' | 'info'; p?: string; big?: boolean }
export interface FeedLine { id: number; round: number; p?: string; key: string; params?: Params; tone: 'good' | 'bad' | 'info' }
/** `roll` is how long the dice tumble, in milliseconds. */
export interface DiceShow { p: string; dice: [number, number]; reach: number; n: number; roll: number }
export interface Walk { p: string; path: string[]; via: Transport; n: number; ms: number }
export interface Trip { p: string; from: string; to: string; via: Transport }

/** Where a game's rules run: in this browser, or on the server. */
export interface Session { kind: 'local' | 'online'; send(pid: string, a: Action): void; leave(): void }

interface Game {
  session: Session | null; state: GameState | null;
  /** Whose life is on screen. In a shared-screen game this changes with the turn. */
  me: string | null;
  /** On a shared screen: the next person, who has to say they are ready before their cards are shown. */
  handover: string | null;
  busy: boolean; shown: Record<string, { world: string; node: string }>;
  dice: DiceShow | null; walk: Walk | null; trip: Trip | null; lookAt: { world: string; node?: string; n: number }; boardWorld: string;
  toasts: Toast[]; banner: Toast | null; feed: FeedLine[]; outcome: { event: string; text: string } | null; deltas: { id: number; key: string; v: number }[];
  picked: string | null; error: { key: string; params?: Params; n: number } | null; saveFailed: boolean;
  /** Steps lined up in simultaneous mode, before they are handed in. */
  plan: { to: string | null; acts: Action[] };
  timer: { until: number; total: number } | null;
}
export const useGame = create<Game>()(() => ({
  session: null, state: null, me: null, handover: null, busy: false, shown: {}, dice: null, walk: null, trip: null, lookAt: { world: 'thailand', n: 0 }, boardWorld: 'thailand',
  toasts: [], banner: null, feed: [], outcome: null, deltas: [], picked: null, error: null, saveFailed: false, plan: { to: null, acts: [] }, timer: null,
}));
const get = useGame.getState, set = useGame.setState;
let serial = 0;
export const nextId = () => ++serial;

const sleep = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });
/** Waiting that shortens with the chosen speed, and for steps that are not the player's own. */
const beat = (ms: number, own: boolean) => { const { speed, calm } = useSettings.getState(); return sleep((calm ? Math.min(ms, 250) : ms) / speed / (own ? 1 : 1.35)); };

let queue: { log: LogEntry[]; state: GameState }[] = [], playing = false, generation = 0;

export function begin(session: Session, state: GameState, me: string | null) {
  generation++; queue = []; playing = false;
  const world = state.players[me ?? state.order[0]!]!.world;
  set({ session, state, me, handover: null, busy: false, shown: places(state), dice: null, walk: null, trip: null, boardWorld: world, lookAt: { world, node: state.players[me ?? state.order[0]!]!.node, n: nextId() }, toasts: [], banner: null, feed: [], outcome: null, deltas: [], picked: null, error: null, plan: { to: null, acts: [] }, timer: null });
  audio.world(world);
  sessionStorage.setItem(PLAYING, session.kind === 'online' ? 'online' : state.id);
}
/** Which game this tab was in, so that a reload goes straight back to it. */
const PLAYING = 'lj-playing';
export const wasPlaying = () => sessionStorage.getItem(PLAYING);
export function quit() { sessionStorage.removeItem(PLAYING); generation++; queue = []; get().session?.leave(); set({ session: null, state: null, me: null, timer: null }); audio.world('menu'); }
const places = (s: GameState) => Object.fromEntries(Object.values(s.players).map((p) => [p.id, { world: p.world, node: p.node }]));

/** Takes a new state and shows how it came about, one thing after another. */
export function receive(r: { state: GameState; log: LogEntry[] }) {
  queue.push(r);
  if (!playing) void play();
}
export const idle = () => !playing && !queue.length;

async function play() {
  playing = true; const mine = ++generation; set({ busy: true });
  while (queue.length) {
    const { log, state } = queue.shift()!, before = get().state, me = get().me;
    showDeltas(before, state, me);
    set({ state, picked: null }); count(log, me);
    for (const e of log) { await show(e, state); if (mine !== generation) return; }
    set({ shown: places(state) });
  }
  playing = false; set({ busy: false, dice: null, walk: null });
  listeners.forEach((f) => f());
}
const listeners = new Set<() => void>();
/** Called whenever everything that happened has been shown. */
export const onIdle = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

function showDeltas(a: GameState | null, b: GameState, me: string | null) {
  const p = me && a?.players[me], q = me && b.players[me];
  if (!p || !q || a!.id !== b.id) return;
  const list = (['money', 'health', 'happiness', 'energy', 'stress', 'hygiene'] as const).map((key) => ({ id: nextId(), key, v: Math.round(q[key] - p[key]) })).filter((d) => d.v);
  if (!list.length) return;
  set({ deltas: list }); setTimeout(() => { if (get().deltas === list) set({ deltas: [] }); }, 1600);
}
export function toast(t: Omit<Toast, 'id'>) {
  const id = nextId(); set((s) => ({ toasts: [...s.toasts.slice(-3), { ...t, id }] }));
  setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 3400);
}
const line = (s: GameState, l: Omit<FeedLine, 'id' | 'round'>) => set((g) => ({ feed: [...g.feed.slice(-90), { ...l, id: nextId(), round: s.round }] }));
export function look(world: string, node?: string) { if (get().boardWorld !== world) audio.world(world); set({ boardWorld: world, lookAt: { world, ...(node && { node }), n: nextId() } }); }

async function banner(t: Omit<Toast, 'id'>, ms: number, own: boolean) { set({ banner: { ...t, id: nextId() } }); await beat(ms, own); set({ banner: null }); await beat(120, own); }

/** The dice tumble faster at a higher speed, but the result always stays long enough to be read. */
async function throwDice(e: { p: string; dice: [number, number]; reach: number }, own: boolean) {
  const { speed, calm } = useSettings.getState(), roll = calm ? 0 : Math.max(380, 1000 / speed);
  set({ dice: { p: e.p, dice: e.dice, reach: e.reach, n: nextId(), roll } }); audio.play('dice');
  await sleep(roll);
  // on a slow device the dice start late: the time to read them counts from when they really lie still (at most 1.5 seconds later)
  const moving = [...document.querySelectorAll('.die-throw, .die')].flatMap((e) => e.getAnimations().map((x) => x.finished));
  await Promise.race([Promise.allSettled(moving), sleep(1500)]);
  await sleep(own ? Math.max(1000, 1400 / speed) : Math.max(320, 900 / speed));
}

/** What one step did to the player's money. It sounds once, however many payments there were (wages, tax, rent). */
let money: { first: LogEntry | undefined; net: number } = { first: undefined, net: 0 };
function count(log: LogEntry[], me: string | null) { const mine = log.flatMap((e) => (e.t === 'tx' && e.tx.player === me ? [e] : [])); money = { first: mine[0], net: mine.reduce((n, e) => n + e.tx.amount, 0) }; }

async function show(e: LogEntry, s: GameState) {
  const { me } = get(), own = 'p' in e && e.p === me;
  switch (e.t) {
    case 'round': line(s, { key: 'feed.round', params: { n: e.round }, tone: 'info' }); if (e.round > 1) { audio.play('round'); await banner({ key: 'banner.round', params: { n: e.round, total: s.config.rounds }, tone: 'info' }, 1000, true); } break;
    case 'turn': {
      const at = get().shown[e.p];
      if (at && s.phase !== 'planning') look(at.world, at.node);
      if (own && s.phase === 'turn') { audio.play('turn'); set({ outcome: null }); }
      await beat(own ? 200 : 260, own); break;
    }
    case 'dice': if (s.phase !== 'planning' || own) await throwDice(e, own); break;
    case 'move': {
      const { speed, calm } = useSettings.getState(), steps = e.path.length - 1, ms = (calm ? 60 : own ? 235 : 170) / speed, at = get().shown[e.p]!;
      look(at.world, e.path[0]);
      set({ dice: null, walk: { p: e.p, path: e.path, via: e.via, n: nextId(), ms } });
      for (let i = 1; i <= steps; i++) { await sleep(ms); if (i % 2 || own) audio.play('step', i); }
      set((g) => ({ walk: null, shown: { ...g.shown, [e.p]: { world: at.world, node: e.path.at(-1)! } } }));
      look(at.world, e.path.at(-1)); // or the view would go back to where the walk began
      await beat(160, own); break;
    }
    case 'travel':
      set({ trip: { p: e.p, from: e.from, to: e.world, via: e.via } }); audio.play('travel'); line(s, { p: e.p, key: 'did.travel', params: { world: `worlds.${e.world}.name` }, tone: 'info' }); await beat(1700, own);
      set((g) => ({ trip: null, shown: { ...g.shown, [e.p]: { world: e.world, node: engine.x.worlds.get(e.world)!.gate } } })); look(e.world, engine.x.worlds.get(e.world)!.gate); await beat(300, own); break;
    case 'event': audio.play('event'); line(s, { p: e.p, key: 'feed.event', params: { event: engine.x.by.events.get(e.event)!.title }, tone: 'info' }); if (!own) await beat(500, false); break;
    case 'outcome': if (own) set({ outcome: { event: e.event, text: e.text } }); else line(s, { p: e.p, key: e.text, tone: 'info' }); break;
    case 'note': {
      line(s, { ...(e.p && { p: e.p }), key: e.key, ...(e.params && { params: e.params }), tone: e.tone });
      if (e.p && !own) break;
      if (e.big) { audio.play(e.tone === 'bad' ? 'bad' : 'good'); await banner({ key: e.key, ...(e.params && { params: e.params }), tone: e.tone, big: true }, 1500, true); }
      else { audio.play(e.tone === 'bad' ? 'bad' : 'tick'); toast({ key: e.key, ...(e.params && { params: e.params }), tone: e.tone }); }
      break;
    }
    case 'tx': if (e === money.first) audio.play(money.net > 0 ? 'coin' : 'pay'); break;
    case 'did': if (e.text) line(s, { p: e.p, key: e.text, ...(e.params && { params: e.params }), tone: 'info' }); if (own) { if (e.text) toast({ key: e.text, ...(e.params && { params: e.params }), tone: 'info' }); await beat(120, true); } else await beat(230, false); break;
    case 'quest': line(s, { p: e.p, key: 'feed.quest', params: { quest: engine.x.by.quests.get(e.quest)!.title }, tone: 'good' }); if (own) { audio.play('quest'); toast({ key: 'feed.quest', params: { quest: engine.x.by.quests.get(e.quest)!.title }, tone: 'good' }); } break;
    case 'achievement': line(s, { p: e.p, key: 'feed.achievement', params: { name: engine.x.by.achievements.get(e.id)!.name }, tone: 'good' }); if (own) { audio.play('achievement'); toast({ key: 'feed.achievement', params: { name: engine.x.by.achievements.get(e.id)!.name }, tone: 'good' }); } break;
    case 'card': {
      const params = { card: engine.x.by.cards.get(e.card)!.name, ...(e.target && { who: s.players[e.target]!.name }) }, key = e.target ? 'feed.cardOn' : 'feed.card';
      line(s, { p: e.p, key, params, tone: 'info' }); audio.play('card'); if (e.target === me) await banner({ key: 'banner.hit', params: { ...params, from: s.players[e.p]!.name }, tone: 'bad', p: e.p, big: true }, 1700, true); break;
    }
    case 'world': { const d = engine.x.by.worldEvents.get(e.id)!; line(s, { key: d.title, tone: d.good ? 'good' : 'bad' }); const here = !me || e.world === 'any' || s.players[me]!.world === e.world; if (here) { audio.play('festival'); await banner({ key: d.title, tone: d.good ? 'good' : 'bad', big: true }, 1700, true); } break; }
    case 'over': audio.play('fanfare'); break;
  }
}

/** The one way the screens act on a game. */
export function act(a: Action) {
  const { session, state, me, busy } = get();
  if (!session || !state || !me) return;
  if (busy && !(state.phase === 'planning' && a.type !== 'plan')) return;
  set({ outcome: null });
  session.send(me, a);
}
export function refuse(error: { key: string; params?: Params }) { audio.play('no'); set({ error: { ...error, n: nextId() } }); toast({ ...error, tone: 'bad' }); }
export const isAuto = (s: GameState, id: string) => s.players[id]!.kind === 'ai' || s.players[id]!.away;
/** Whether this player can do something right now. */
export function canAct(s: GameState, id: string | null): boolean {
  if (!id || s.phase === 'over') return false;
  if (s.phase === 'turn') return s.order[s.turn] === id;
  return s.phase === 'planning' ? !s.players[id]!.plan : s.players[id]!.pending.length > 0;
}
export function save(s: GameState) { set({ saveFailed: !writeSave(s) }); }
export type { Applied };
