import { content } from '@lj/content';
import { describe, expect, it } from 'vitest';
import type { GameState } from '../src/index.ts';
import { act, engine, finish, person, scene, start } from './helpers.ts';

const me = (s: GameState) => s.players.a!;
const quiet = (s: GameState) => scene(s, (p) => { p.pending = []; });

describe('turns and movement', () => {
  it('gives the same game for the same seed', () => {
    const ai = [person('a', { kind: 'ai' }), person('b', { kind: 'ai' })];
    expect(finish(start({ rounds: 10 }, ai, 5))).toEqual(finish(start({ rounds: 10 }, ai, 5)));
    expect(start({}, ai, 5).rng).not.toBe(start({}, ai, 6).rng);
  });
  it('never changes the state it was given', () => { const s = start(), copy = structuredClone(s); act(s, { type: 'roll' }, { type: 'rest' }, { type: 'end' }); expect(s).toEqual(copy); });
  it('rolls once, moves once, and only as far as the dice allow', () => {
    let s = act(start(), { type: 'roll' });
    expect(engine.apply(s, 'a', { type: 'roll' }).error?.key).toBe('why.rolled');
    const far = engine.destinations(s, 'a');
    for (const [, v] of far) expect(v.dist).toBeLessThanOrEqual(me(s).reach);
    expect(engine.apply(s, 'a', { type: 'move', to: 'tokyo' }).error?.key).toBe('why.tooFar');
    const to = [...far.keys()].at(-1)!;
    s = act(s, { type: 'move', to }); expect(me(s).node).toBe(to);
    expect(engine.apply(quiet(s), 'a', { type: 'move', to: 'bangkok' }).error?.key).toBe('why.moved');
  });
  it('refuses a player whose turn it is not', () => expect(engine.apply(start(), 'b', { type: 'roll' }).error?.key).toBe('why.notTurn'));
  it('moves on to the next player, then the next round with another first player', () => {
    let s = act(start(), { type: 'end' }); expect(s.order[s.turn]).toBe('b');
    s = engine.apply(s, 'b', { type: 'end' }).state; expect([s.round, s.order[0]]).toEqual([2, 'b']);
  });
  it('keeps hidden places closed until found', () => {
    const at = (found: string[]) => scene(start(), (p) => { p.world = 'mystery'; p.node = 'frozen'; p.dice = [6, 6]; p.reach = 12; p.found = found; });
    expect(engine.destinations(at([]), 'a').has('skykingdom')).toBe(false);
    expect(engine.destinations(at(['skykingdom']), 'a').has('skykingdom')).toBe(true);
  });
});

describe('action points', () => {
  it('starts with six and gives fewer to the exhausted', () => {
    expect(me(start()).ap).toBe(6);
    const tired = scene(start(), (p) => { p.energy = 0; }); let s = act(tired, { type: 'end' }); s = engine.apply(s, 'b', { type: 'end' }).state; s = engine.apply(s, 'b', { type: 'end' }).state;
    expect(me(s).ap).toBeLessThan(6);
  });
  it('charges each action and refuses when none are left', () => {
    const s = act(start(), { type: 'freelance' }, { type: 'freelance' }, { type: 'rest' }, { type: 'exercise' });
    expect(me(s).ap).toBe(0); expect(engine.apply(s, 'a', { type: 'rest' }).error?.key).toBe('why.ap');
  });
  it('makes repeating yourself worth less', () => {
    const s = start(), first = act(s, { type: 'freelance' }), second = act(first, { type: 'freelance' });
    expect(me(second).money - me(first).money).toBeLessThan((me(first).money - me(s).money) * 0.85);
  });
});

describe('money', () => {
  it('writes every change into the ledger, and the ledger adds up', () => {
    const s0 = start(), s = act(s0, { type: 'freelance' }, { type: 'enroll', course: 'cert-tech' }, { type: 'buy', item: 'coffee' }, { type: 'save', amount: 1000 }, { type: 'borrow', amount: 5000 });
    expect(s.ledger.filter((t) => t.player === 'a').reduce((a, t) => a + t.amount, 0)).toBe(me(s).money - me(s0).money);
    expect(new Set(s.ledger.map((t) => t.id)).size).toBe(s.ledger.length);
    expect(s.ledger.at(-1)).toMatchObject({ player: 'a', type: 'loan', amount: 5000, currency: 'THB', round: 1, balance: me(s).money });
  });
  it('takes tax from pay', () => { const s = act(start(), { type: 'freelance' }), tax = s.ledger.find((t) => t.type === 'tax')!, pay = s.ledger.find((t) => t.type === 'freelance')!; expect(-tax.amount / pay.amount).toBeCloseTo(0.07, 2); });
  it('refuses what cannot be paid', () => expect(engine.apply(scene(start(), (p) => { p.money = 10; }), 'a', { type: 'buy', item: 'coffee' }).error?.key).toBe('why.money'));
  it('refuses odd amounts', () => {
    const s = start();
    for (const amount of [0, -5, 1.5, NaN, Infinity, 1e20]) { expect(engine.apply(s, 'a', { type: 'borrow', amount }).error).toBeTruthy(); expect(engine.apply(s, 'a', { type: 'give', player: 'b', amount }).error).toBeTruthy(); }
    for (const qty of [0, 0.5, NaN, -1]) expect(engine.apply(s, 'a', { type: 'trade', asset: 'index', qty }).error).toBeTruthy();
    expect(engine.apply(s, 'a', { type: 'save', amount: -1 }).error).toBeTruthy();
  });
  it('never lets cash fall below zero, however bad things get', () => {
    let s = scene(start({ rounds: 30, economy: 'hard' }), (p) => { p.money = 0; p.kids = 3; });
    while (s.phase !== 'over') { const r = engine.apply(s, s.order[s.turn]!, { type: 'end' }); s = r.state; for (const p of Object.values(s.players)) { expect(p.money).toBeGreaterThanOrEqual(0); expect(p.loan).toBeGreaterThanOrEqual(0); } }
    expect(me(s).count.broke).toBeGreaterThan(0);
  });
  it('lends up to a limit', () => { const s = start(), left = engine.credit(s, 'a'); expect(engine.apply(s, 'a', { type: 'borrow', amount: left + 1 }).error?.key).toBe('why.credit'); expect(me(act(s, { type: 'borrow', amount: left })).loan).toBe(left); });
  it('uses the exchange rate and price level of the world', () => {
    const s = scene(start(), (p, g) => { p.world = 'japan'; p.node = 'tokyo'; g.market.fx.japan = 1.2; });
    const k = engine.check(s, 'a', { type: 'buy', item: 'coffee' }); expect(k.cost).toBe(Math.round(350 * 1.5 * 1.2));
    const t = act(s, { type: 'buy', item: 'coffee' }).ledger.at(-1)!; expect(t.currency).toBe('JPY'); expect(t.local).toBeCloseTo(t.amount / (0.23 * 1.2), 1);
  });
  it('moves money between buying and selling shares with a small fee', () => { const s0 = start(), s = act(s0, { type: 'trade', asset: 'index', qty: 10 }, { type: 'trade', asset: 'index', qty: -10 }); expect(me(s).assets).toEqual({}); expect(me(s0).money - me(s).money).toBe(40); });
});

describe('career and study', () => {
  const hired = (over: Partial<{ level: number; perf: number }> = {}) => scene(start(), (p) => { p.job = { posting: 'th-dev', level: 0, perf: 0, rounds: 0, ...over }; });
  it('shows the odds of an application and hires accordingly', () => {
    const s = scene(start(), (p) => { p.skills.tech = 3; }); expect(engine.check(s, 'a', { type: 'apply', posting: 'th-dev', level: 0 }).chance).toBeGreaterThan(0.8);
    let yes = 0; for (let seed = 1; seed <= 200; seed++) yes += me(act({ ...s, rng: seed * 977 }, { type: 'apply', posting: 'th-dev', level: 0 })).job ? 1 : 0;
    expect(yes / 200).toBeGreaterThan(0.8);
  });
  it('asks for a degree, a skill and the right place', () => {
    expect(engine.check(scene(start(), (p) => { p.skills.tech = 9; }), 'a', { type: 'apply', posting: 'th-dev', level: 2 }).why).toBe('why.edu');
    expect(engine.check(start(), 'a', { type: 'apply', posting: 'th-dev', level: 1 }).why).toBe('why.skill');
    expect(engine.check(start(), 'a', { type: 'apply', posting: 'jp-dev', level: 0 }).why).toBe('why.jobPlace');
  });
  it('offers a promotion after good work, and the offer has three answers', () => {
    const ready = scene(hired({ perf: 95 }), (p) => { p.skills.tech = 5; }), s = act(ready, { type: 'work' });
    expect(me(s).pending[0]?.kind).toBe('promotion'); expect(engine.apply(s, 'a', { type: 'rest' }).error?.key).toBe('why.pending');
    expect(me(act(s, { type: 'choose', choice: 0 })).job!.level).toBe(1); expect(me(act(s, { type: 'choose', choice: 2 })).job!.level).toBe(0);
  });
  it('does not promote without the schooling it needs', () => expect(me(act(scene(hired({ level: 1, perf: 99 }), (p) => { p.skills.tech = 9; }), { type: 'work' })).pending).toEqual([]));
  it('cannot work at a job in another world', () => expect(engine.check(scene(hired(), (p) => { p.world = 'japan'; p.node = 'tokyo'; }), 'a', { type: 'work' }).why).toBe('why.jobElsewhere'));
  it('takes four sessions to earn a degree', () => {
    let s = scene(start(), (p) => { p.money = 50_000; p.ap = 20; }); s = act(s, { type: 'enroll', course: 'bachelor', major: 'tech' });
    let n = 0; while (me(s).study) { s = scene(act(s, { type: 'study' }), (p) => { p.repeats = {}; p.energy = 90; }); n++; }
    expect(n).toBe(4); expect(me(s).edu).toBe(1); expect(me(s).skills.tech).toBeGreaterThanOrEqual(2);
  });
});

describe('homes, business, people', () => {
  it('rents, buys, lets and sells', () => {
    let s = scene(start(), (p) => { p.money = 500_000; }); s = act(s, { type: 'buyHome', prop: 'bkk-room' });
    const uid = me(s).props[0]!.uid; expect(me(s).home).toEqual({ id: 'bkk-room', owned: uid });
    s = act(s, { type: 'furnish', uid, item: 'bed' }, { type: 'furnish', uid, item: 'bath' }); expect(engine.apply(s, 'a', { type: 'furnish', uid, item: 'sofa' }).error?.key).toBe('why.slots');
    s = act(s, { type: 'homeMode', uid, mode: 'let' }); expect(me(s).home).toBeNull(); expect(me(act(s, { type: 'sellHome', uid })).props).toEqual([]);
  });
  it('gives a mortgage only to those with an income', () => {
    const poor = scene(start(), (p) => { p.money = 60_000; }); expect(engine.check(poor, 'a', { type: 'buyHome', prop: 'bkk-condo', mortgage: true }).why).toBe('why.mortgage');
    const s = act(scene(poor, (p) => { p.job = { posting: 'th-dev', level: 3, perf: 0, rounds: 1 }; }), { type: 'buyHome', prop: 'bkk-condo', mortgage: true }); expect(me(s).loan).toBe(133_000); expect(me(s).money).toBe(3000);
  });
  it('pays more for a well run business', () => {
    const s = act(scene(start(), (p) => { p.money = 100_000; }), { type: 'openBiz', biz: 'coffee' }), b = me(s).biz[0]!;
    expect(engine.forecast(s, 'a', { ...b, sat: 95, rep: 95 })).toBeGreaterThan(engine.forecast(s, 'a', { ...b, sat: 20, rep: 20 }));
    expect(engine.forecast(s, 'a', { ...b, sat: 95, rep: 95 })).toBeGreaterThan(0);
  });
  it('goes from hello to a family', () => {
    let s = scene(start(), (p) => { p.money = 90_000; p.ap = 30; }); expect(engine.check(s, 'a', { type: 'date', npc: 'ton' }).why).toBe('why.affection');
    s = scene(s, (p) => { p.bonds.ton = { aff: 80, stage: 'friend', gifted: 0 }; p.items.ring = 1; }); s = act(s, { type: 'date', npc: 'ton' }); expect(me(s).bonds.ton!.stage).toBe('dating');
    for (let i = 0; me(s).bonds.ton!.stage !== 'married' && i < 20; i++) s = scene(act(s, { type: 'propose', npc: 'ton' }), (p) => { p.bonds.ton!.aff = 100; });
    expect(me(s).items.ring).toBeUndefined(); expect(engine.check(scene(s, (p) => { p.bonds.ploy = { aff: 90, stage: 'friend', gifted: 0 }; }), 'a', { type: 'date', npc: 'ploy' }).why).toBe('why.committed');
    expect(me(act(s, { type: 'child' })).kids).toBe(1);
  });
});

describe('worlds and space', () => {
  it('opens worlds by their own rules', () => {
    let s = act(start(), { type: 'rest' }); expect(me(s).worlds).toEqual(['thailand']);
    s = act(scene(s, (p) => { p.money = 45_000; }), { type: 'rest' }); expect(me(s).worlds).toContain('japan'); expect(me(s).worlds).not.toContain('space');
    s = act(scene(s, (p) => { p.courses.push('astronaut'); p.edu = 1; }), { type: 'rest' }); expect(me(s).worlds).toEqual(expect.arrayContaining(['global', 'space']));
  });
  it('travels only from an airport, for a ticket', () => {
    const s = scene(start(), (p) => { p.money = 60_000; p.worlds.push('japan'); }); expect(engine.check(s, 'a', { type: 'travel', world: 'space' }).why).toBe('why.locked');
    expect(engine.check(scene(s, (p) => { p.node = 'krabi'; }), 'a', { type: 'travel', world: 'japan' }).why).toBe('why.place');
    const t = act(s, { type: 'travel', world: 'japan' }); expect([me(t).world, me(t).node, me(t).money]).toEqual(['japan', 'tokyo', 51_000]);
  });
  it('uses up oxygen and fuel in space', () => {
    const s0 = scene(start(), (p) => { p.world = 'space'; p.node = 'moon'; p.res = { oxygen: 20, fuel: 0, cells: 1, data: 0, minerals: 0, shards: 0 }; p.dice = [6, 6]; p.reach = 12; p.money = 90_000; });
    expect(Math.max(...[...engine.destinations(s0, 'a').values()].map((d) => d.dist))).toBe(5);
    expect(me(act(s0, { type: 'mine' })).res.minerals).toBeGreaterThan(0);
    let s = act(s0, { type: 'end' }); s = engine.apply(s, 'b', { type: 'end' }).state; s = engine.apply(s, 'b', { type: 'end' }).state; expect(me(s).res.oxygen).toBe(0); expect(me(s).health).toBeLessThan(65);
    expect(me(act(s0, { type: 'supply', res: 'oxygen' })).res.oxygen).toBe(100);
  });
});

describe('events, cards and quests', () => {
  it('shows true odds, and skill improves them', () => {
    const e = content.events.find((x) => x.id === 'stock-tip')!, s = start(), plain = engine.choice(s, 'a', e.choices[0]!, 1), good = engine.choice(scene(s, (p) => { p.skills.finance = 5; }), 'a', e.choices[0]!, 1);
    expect(plain.odds[0]).toBeCloseTo(0.35); expect(good.odds[0]).toBeGreaterThan(plain.odds[0]!); expect(good.odds.reduce((a, b) => a + b)).toBeCloseTo(1);
    const ask = scene(s, (p) => { p.pending = [{ id: 'stock-tip', kind: 'event', scale: 1 }]; p.money = 50_000; });
    let wins = 0; for (let i = 0; i < 600; i++) { const r = engine.apply({ ...ask, rng: i * 7717 }, 'a', { type: 'choose', choice: 0 }); if (r.log.some((l) => l.t === 'outcome' && l.text.endsWith('outcomes.0.text'))) wins++; }
    expect(wins / 600).toBeGreaterThan(0.29); expect(wins / 600).toBeLessThan(0.41);
  });
  it('plays cards on rivals only when that is allowed, and the umbrella helps', () => {
    const give = (s: GameState) => scene(s, (p) => { p.cards = ['bill']; });
    expect(engine.check(give(start({ pvp: false })), 'a', { type: 'card', card: 'bill', target: 'b' }).why).toBe('why.peace');
    expect(act(give(start()), { type: 'card', card: 'bill', target: 'b' }).players.b!.money).toBeLessThan(28_000);
    expect(engine.check(scene(give(start()), (p) => { p.buffs = [{ id: 'umbrella', rounds: 3, left: 2, shield: true }]; }, 'b'), 'a', { type: 'card', card: 'bill', target: 'b' }).why).toBe('why.shielded');
  });
  it('finishes a quest, pays once, and opens the next chapter', () => {
    const s0 = start(); expect(me(s0).quests.map((q) => q.id)).toContain('m-th-1');
    const s = act(scene(s0, (p) => { p.count.hired = 1; }), { type: 'rest' }); expect(me(s).quests.find((q) => q.id === 'm-th-1')!.done).toBe(true);
    const t = act(s, { type: 'claim', quest: 'm-th-1' }); expect(me(t).money).toBeGreaterThan(me(s).money); expect(me(t).quests.map((q) => q.id)).toContain('m-th-2'); expect(engine.apply(t, 'a', { type: 'claim', quest: 'm-th-1' }).error).toBeTruthy();
  });
});

describe('score', () => {
  it('lets a full life with little money beat money alone', () => {
    const s = scene(scene(start(), (p) => { p.money = 5_000_000; }), (p) => {
      p.money = 5000; p.edu = 2; p.intelligence = 80; p.bonds.ton = { aff: 100, stage: 'married', gifted: 0 }; p.kids = 2; p.visited = content.worlds.flatMap((w) => w.locations.map((l) => l.id)).slice(0, 14); p.relics = ['th-map', 'jp-scroll', 'gl-key', 'th-bell']; p.doneQuests = ['m-th-1', 'm-th-2', 'm-th-3', 'p-work-1'];
    }, 'b');
    expect(engine.score(s, 'b').total).toBeGreaterThan(engine.score(s, 'a').total);
  });
  it('stays within its caps and adds up', () => { const r = engine.score(scene(start(), (p) => { p.money = 1e12; }), 'a'); expect(r.parts.wealth).toBeLessThanOrEqual(engine.scoreCap('wealth')); expect(Object.values(r.parts).reduce((a, b) => a + b, 0)).toBe(r.total); });
});
