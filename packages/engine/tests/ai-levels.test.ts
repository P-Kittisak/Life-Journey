import { expect, it } from 'vitest';
import { finish, person, start } from './helpers.ts';

it('play better at higher levels', () => {
  let hard = 0, easy = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const s = finish(start({ rounds: 20, worldEvents: true }, [person('a', { kind: 'ai', level: 'hard' }), person('b', { kind: 'ai', level: 'easy' }), person('c', { kind: 'ai', level: 'hard' }), person('d', { kind: 'ai', level: 'easy' })], seed));
    for (const r of s.result!.ranking) if ('ac'.includes(r.id)) hard += r.score.total; else easy += r.score.total;
  }
  expect(hard).toBeGreaterThan(easy * 1.05);
}, 60_000);
