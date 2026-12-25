import { describe, expect, it } from 'vitest';
import { act, engine, scene, start } from './helpers.ts';


describe('planning together', () => {
  const both = () => start({ turns: 'simultaneous', rounds: 10 });
  it('waits for everyone, then carries out all plans', () => {
    let s = both(); expect(s.phase).toBe('planning'); expect(s.players.a!.dice).not.toBeNull();
    const money = s.players.a!.money;
    s = engine.apply(s, 'a', { type: 'plan', to: null, acts: [{ type: 'freelance' }] }).state; expect(s.phase).toBe('planning'); expect(s.players.a!.money).toBe(money);
    expect(engine.apply(s, 'a', { type: 'plan', to: null, acts: [] }).error?.key).toBe('why.planned');
    const r = engine.apply(s, 'b', { type: 'plan', to: null, acts: [{ type: 'rest' }] }); expect(r.log.filter((l) => l.t === 'did').map((l) => l.t === 'did' && [l.p, l.action])).toEqual([['a', 'freelance'], ['b', 'rest']]); expect(r.state.round).toBe(2);
  });
  it('skips what is not possible and says so', () => { let s = both(); s = engine.apply(s, 'a', { type: 'plan', to: 'tokyo', acts: [{ type: 'mine' }] }).state; const r = engine.apply(s, 'b', { type: 'plan', to: null, acts: [] }); expect(r.log.filter((l) => l.t === 'note' && l.key === 'note.skipped')).toHaveLength(2); });
  it('allows paperwork while planning, nothing else', () => { const s = both(); expect(engine.apply(s, 'b', { type: 'trade', asset: 'bond', qty: 1 }).error).toBeUndefined(); expect(engine.apply(s, 'b', { type: 'rest' }).error?.key).toBe('why.planning'); });
  it('does not let a plan smuggle in other kinds of steps', () => { let s = both(); s = engine.apply(s, 'a', { type: 'plan', to: null, acts: [{ type: 'roll' }, { type: 'timeout' }, { type: 'end' }] }).state; expect(s.players.a!.plan!.acts).toEqual([]); });
  it('goes on without someone who has left or run out of time', () => {
    let s = both(); s = engine.apply(s, 'a', { type: 'plan', to: null, acts: [] }).state; expect(engine.apply(s, 'b', { type: 'timeout' }).state.round).toBe(2); expect(engine.apply(s, 'b', { type: 'away', away: true }).state.round).toBe(2);
  });
});

describe('time running out in turn mode', () => {
  it('answers open questions and passes the turn', () => { const s = scene(start(), (p) => { p.pending = [{ id: 'scam', kind: 'event', scale: 1 }]; }), r = engine.apply(s, 'a', { type: 'timeout' }); expect(r.state.players.a!.pending).toEqual([]); expect(r.state.order[r.state.turn]).toBe('b'); expect(engine.apply(s, 'b', { type: 'timeout' }).error).toBeTruthy(); });
});

describe('co-op', () => {
  it('has three goals and a fund everyone can fill', () => { const s = start({ mode: 'coop' }); expect(s.team!.goals).toHaveLength(3); expect(act(s, { type: 'fund', amount: 1500 }).team!.fund).toBe(1500); expect(engine.apply(start(), 'a', { type: 'fund', amount: 10 }).error?.key).toBe('why.coop'); });
  it('sends money to a crisis first', () => { const s = scene(start({ mode: 'coop' }), (_p, g) => { g.team!.crisis = { id: 'flood', need: 1000, got: 0, left: 2 }; }), t = act(s, { type: 'fund', amount: 1500 }).team!; expect([t.crisis!.got, t.fund]).toEqual([1000, 500]); });
});

describe('what a player may see', () => {
  it('hides the dice seed, coming prices, foreign cards, money papers and plans', () => {
    let s = start({ turns: 'simultaneous' }); s = scene(s, (p) => { p.cards = ['bill']; p.assets = { index: { qty: 1, cost: 1 } }; }); s = engine.apply(s, 'a', { type: 'plan', to: 'chiangmai', acts: [{ type: 'rest' }] }).state;
    const v = engine.view(s, 'b'); expect(v.rng).toBe(0); expect(Object.values(v.market.next).every((n) => n === 0)).toBe(true); expect(v.players.a!.cards).toEqual(['hidden']); expect(v.players.a!.assets).toEqual({}); expect(v.players.a!.plan).toEqual({ to: null, acts: [] }); expect(v.ledger.every((t) => t.player === 'b')).toBe(true);
    expect(engine.view(s, 'a').players.a!.cards).toEqual(['bill']);
  });
  it('shows coming prices to someone who has earned the forecast', () => { const s = scene(start(), (p) => { p.buffs = [{ id: 'tip', rounds: 2, left: 2, forecast: true }]; }); expect(engine.view(s, 'a').market.next).toEqual(s.market.next); });
});
