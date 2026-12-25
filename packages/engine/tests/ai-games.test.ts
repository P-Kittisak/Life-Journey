import { expect, it } from 'vitest';
import { finish, person, start } from './helpers.ts';

const ais = (n: number, over = {}) => Array.from({ length: n }, (_, i) => person('abcdef'[i]!, { kind: 'ai', role: ['workaholic', 'investor', 'explorer', 'artist', 'scientist', 'entrepreneur'][i]!, ...over }));

it('finish whole games of every length and mode without a single refused action', () => {
  for (const config of [{ rounds: 10 }, { rounds: 20, mode: 'coop' as const }, { rounds: 10, startWorld: 'space' }, { rounds: 10, startWorld: 'mystery', events: 'high' as const, worldEvents: true }, { rounds: 10, turns: 'simultaneous' as const, worldEvents: true }]) {
    const s = finish(start(config, [...ais(5), person('z')], 3)); expect(s.result!.ranking).toHaveLength(6); expect(s.round).toBe(config.rounds);
  }
}, 60_000);
