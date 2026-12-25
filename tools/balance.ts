// Plays many games between computer players and reports who wins, how lives end and how fast it runs.
// Games are shared out over the processor's cores.
// Usage: node tools/balance.ts [games=60] [rounds=20] [--level=normal] [--trace]
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { content } from '../packages/content/src/index.ts';
import { DEFAULT_CONFIG, Engine, SCORE_PARTS, type GameState, type Personality, type PlayerSetup } from '../packages/engine/src/index.ts';

const args = process.argv.slice(2), nums = args.filter((a) => /^\d+$/.test(a)).map(Number), flag = (n: string) => args.find((a) => a.startsWith(`--${n}`))?.split('=')[1];
const games = nums[0] ?? 60, rounds = nums[1] ?? 20, trace = args.includes('--trace');
const engine = new Engine(content), kinds: Personality[] = ['investor', 'career', 'family', 'explorer', 'builder', 'balanced'];
const natural: Record<Personality, string> = { investor: 'investor', career: 'workaholic', family: 'artist', explorer: 'explorer', builder: 'entrepreneur', balanced: 'scientist' };
const look = { body: 'a', skin: 0, hair: 0, hairColor: 0, eyes: 0, outfit: 0, outfitColor: 0, extra: 0 } as const;

function play(seed: number): { state: GameState; steps: number; acts: Record<string, number> } {
  const setups: PlayerSetup[] = kinds.map((k, i) => ({ id: k, name: k, kind: 'ai', look: { ...look }, role: natural[k], background: content.backgrounds[(seed + i) % content.backgrounds.length]!.id, personality: k, level: (flag('level') as 'normal') ?? 'normal' }));
  let { state } = engine.create(`g${seed}`, seed * 7919, { ...DEFAULT_CONFIG, rounds }, setups), steps = 0;
  const acts: Record<string, number> = {};
  while (state.phase !== 'over') {
    const pid = state.order[state.turn]!, a = engine.suggest(state, pid), r = engine.apply(state, pid, a);
    if (r.error) throw new Error(`${pid} ${JSON.stringify(a)}: ${r.error.key}`);
    acts[a.type] = (acts[a.type] ?? 0) + 1; state = r.state;
    if (trace && pid === (flag('who') ?? 'career')) { const p = state.players[pid]!; console.log(`R${state.round} ${JSON.stringify(a)} ฿${p.money} ap${p.ap} h${p.health} j${p.happiness} e${p.energy} s${p.stress} ${p.node}`); }
    if (++steps > 40_000) throw new Error('endless game');
  }
  return { state, steps, acts };
}

const wins: Record<string, number> = {}, sum: Record<string, Record<string, number>> = {}, all: Record<string, number> = {};
const add = (k: string, f: string, v: number) => { (sum[k] ??= {})[f] = (sum[k]![f] ?? 0) + v; };
const from = performance.now(); let steps = 0;
const mine = isMainThread ? [] : (workerData as number[]);
for (const g of mine) {
  const r = play(g); steps += r.steps;
  for (const k in r.acts) all[k] = (all[k] ?? 0) + r.acts[k]!;
  for (const { id, score, rank } of r.state.result!.ranking) {
    const p = r.state.players[id]!;
    if (rank === 1) wins[id] = (wins[id] ?? 0) + 1;
    add(id, 'total', score.total); add(id, 'net', p.history.at(-1)!.net); for (const s of SCORE_PARTS) add(id, s, score.parts[s]);
    add(id, 'worlds', new Set(p.visited.map((v) => engine.x.worldOf.get(v))).size); add(id, 'space', p.visited.some((v) => engine.x.worldOf.get(v) === 'space') ? 1 : 0); add(id, 'joblvl', p.job ? p.job.level + 1 : 0); add(id, 'edu', p.edu); add(id, 'married', Object.values(p.bonds).some((b) => b.stage === 'married') ? 1 : 0); add(id, 'broke', p.count.broke ?? 0); add(id, 'happy', p.history.reduce((a, h) => a + h.happiness, 0) / p.history.length);
  }
}
if (!isMainThread) { parentPort!.postMessage({ wins, sum, all, steps, busy: performance.now() - from }); process.exit(0); }
if (trace) { play(1); process.exit(0); }
const lanes = Math.max(1, Math.min(games, availableParallelism() - 4)); let busy = 0;
await Promise.all(Array.from({ length: lanes }, (_, i) => new Promise<void>((ok, no) => {
  const w = new Worker(new URL(import.meta.url), { workerData: Array.from({ length: games }, (_, g) => g + 1).filter((g) => g % lanes === i), argv: args });
  w.on('error', no); w.on('message', (m) => {
    steps += m.steps; busy += m.busy;
    for (const k in m.wins) wins[k] = (wins[k] ?? 0) + m.wins[k]; for (const k in m.all) all[k] = (all[k] ?? 0) + m.all[k];
    for (const k in m.sum) for (const f in m.sum[k]) add(k, f, m.sum[k][f]); ok();
  });
})));
const ms = busy;
console.log(`${games} games of ${rounds} rounds, ${(ms / games).toFixed(0)} ms a game, ${(ms / steps).toFixed(2)} ms a step`);
console.table(Object.fromEntries(kinds.map((k) => [k, { 'win %': Math.round(((wins[k] ?? 0) / games) * 100), ...Object.fromEntries(Object.entries(sum[k]!).map(([f, v]) => [f, f === 'net' ? Math.round(v / games / 1000) + 'k' : Math.round((v / games) * 10) / 10])) }])));
console.log(Object.entries(all).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / games).toFixed(1)}`).join(', '));
