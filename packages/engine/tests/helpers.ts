import { content } from '@lj/content';
import { DEFAULT_CONFIG, Engine, type Action, type GameConfig, type GameState, type Player, type PlayerSetup } from '../src/index.ts';

export const engine = new Engine(content);
export const look = { body: 'a', skin: 0, hair: 0, hairColor: 0, eyes: 0, outfit: 0, outfitColor: 0, extra: 0 } as const;
export const person = (id: string, over: Partial<PlayerSetup> = {}): PlayerSetup => ({ id, name: id.toUpperCase(), kind: 'human', look: { ...look }, role: 'workaholic', background: 'office', ...over });
export const start = (config: Partial<GameConfig> = {}, players = [person('a'), person('b')], seed = 1) => engine.create('t', seed, { ...DEFAULT_CONFIG, events: 'low', worldEvents: false, ...config }, players).state;
/** A changed copy, for setting the scene. */
export function scene(s: GameState, f: (p: Player, s: GameState) => void, id = 'a'): GameState { const c = structuredClone(s); f(c.players[id]!, c); return c; }
export function act(s: GameState, ...actions: Action[]): GameState {
  for (const a of actions) { const r = engine.apply(s, 'a', a); if (r.error) throw new Error(`${a.type}: ${r.error.key}`); s = r.state; }
  return s;
}
export function finish(s: GameState, limit = 20_000): GameState {
  for (let i = 0; s.phase !== 'over'; i++) {
    if (i > limit) throw new Error('endless');
    const pid = s.phase === 'turn' ? s.order[s.turn]! : s.order.find((id) => (s.phase === 'planning' ? !s.players[id]!.plan : s.players[id]!.pending.length))!;
    const r = engine.apply(s, pid, s.phase === 'planning' ? { type: 'plan', to: null, acts: [{ type: 'rest' }, { type: 'freelance' }] } : engine.suggest(s, pid));
    if (r.error) throw new Error(r.error.key);
    s = r.state;
  }
  return s;
}
