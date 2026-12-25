import type { Action } from '@lj/engine';
import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { begin, character, config, gather, move, Person, person, type Up, until, up } from './kit.ts';

let u: Up; const all: Person[] = [];
beforeAll(async () => { u = await up(); }); afterAll(() => u.stop());
afterEach(() => { for (const p of all.splice(0)) p.socket?.disconnect(); });
const crowd = async (...names: string[]) => { const l = await Promise.all(names.map((n) => person(u, n))); all.push(...l); return l; };
const turn = (l: Person[]) => { const s = l[0]!.state; return l.find((p) => p.id === s.order[s.turn])!; };

describe('rooms', () => {
  it('refuses a connection without a valid token', async () => { const p = new Person(u, 'X'); p.token = 'no'; await expect(p.connect()).rejects.toThrow('unauthorized'); });
  it('tells everybody who comes, gets ready, changes and goes', async () => {
    const [a, b, c] = await crowd('A', 'B', 'C') as [Person, Person, Person]; await gather([a]); await until(() => a.room?.members.length === 1); await a.say('room:leave'); await until(() => a.room === null); await gather([a, b]);
    await until(() => a.room?.members.length === 2 && a.room.members[1]!.ready); expect(a.room!.members.every((m) => m.online)).toBe(true);
    expect((await a.say('room:settings', { config: config({ rounds: 20 }), max: 3, bots: 1 })).ok).toBe(true); await until(() => b.room?.config.rounds === 20); expect(b.room!.members[1]!.ready).toBe(false);
    expect((await b.say('room:settings', { max: 4 })).error).toBe('notHost'); expect((await a.say('room:start')).error).toBe('notReady');
    expect((await b.say('room:character', { character: character('Bee') })).ok).toBe(true); await until(() => a.room?.members[1]!.name === 'Bee');
    expect((await c.say('room:join', { code: 'ZZZZZZ', character: character('C') })).error).toBe('noRoom'); expect((await c.say('room:join', { code: '?', character: character('C') })).error).toBeDefined();
    expect((await a.say('room:kick', { id: b.id })).ok).toBe(true); await until(() => b.room === null && a.room!.members.length === 1);
    await c.say('room:join', { code: a.room!.code, character: character('C') }); await a.say('room:leave'); await until(() => c.room?.host === c.id); expect((await c.say('room:start')).ok).toBe(true); // one bot fills in
  });
  it('gives the last seat to only one of many who want it', async () => {
    const [a, ...rest] = await crowd('A', 'B', 'C', 'D', 'E') as [Person, ...Person[]]; const r = await a.say<{ code: string }>('room:create', { character: character('A'), max: 3 });
    const got = await Promise.all(rest.map((p) => p.say('room:join', { code: r.data.code, character: character(p.name) }))); expect(got.filter((g) => g.ok)).toHaveLength(2); expect(got.filter((g) => g.error === 'roomFull')).toHaveLength(2);
    // and nobody can sit in two rooms, however fast
    const two = await Promise.all([1, 2, 3].map(() => a.say('room:create', { character: character('A') }))); expect(two.every((x) => x.error === 'inRoom')).toBe(true);
  });
});

describe('playing together', () => {
  it('shows all the same game in the same order, and to each only their own secrets', async () => {
    const l = await crowd('A', 'B', 'C'); await begin(l);
    for (let i = 0; i < 24; i++) { const p = turn(l); await move(p); await until(() => l.every((q) => q.last.v === p.last.v)); }
    for (const p of l) { expect(p.updates.map((x) => x.v)).toEqual(p.updates.map((_x, i) => i + 1)); expect(p.state.rng).toBe(0); expect(p.state.ledger.every((t) => t.player === p.id)).toBe(true); for (const x of p.updates) for (const e of x.log) if (e.t === 'tx') expect(e.tx.player).toBe(p.id); for (const q of l) if (q !== p) expect(p.state.players[q.id]!.cards.every((c) => c === 'hidden')).toBe(true); }
    const pub = (p: Person) => l.map((q) => [p.state.players[q.id]!.node, p.state.players[q.id]!.money]); expect(pub(l[1]!)).toEqual(pub(l[0]!)); expect(l[0]!.heard.some(([e]) => e === 'game:turn_started')).toBe(true);
  });
  it('does an action once, however often it arrives', async () => {
    const l = await crowd('A', 'B'); await begin(l); const p = turn(l), id = randomUUID(), v = p.last.v;
    const r = await Promise.all(Array.from({ length: 8 }, () => p.act({ type: 'roll' }, id))); expect(r.every((x) => x.ok)).toBe(true); await until(() => p.last.v > v); expect(p.last.v).toBe(v + 1);
    // different ids at the same moment: the rules let only one roll through
    const more = await Promise.all(Array.from({ length: 5 }, () => p.act({ type: 'roll' }))); expect(more.every((x) => !x.ok)).toBe(true);
    const save = await Promise.all(Array.from({ length: 6 }, () => p.act({ type: 'save', amount: 1000 }))); expect(save.every((x) => x.ok)).toBe(true); await until(() => p.last.v === v + 7); expect(p.state.players[p.id]!.savings).toBe(6000);
  });
  it('refuses to act for others, to end their turn or to call time', async () => {
    const l = await crowd('A', 'B'); await begin(l); const p = turn(l), q = l.find((x) => x !== p)!;
    expect((await q.act({ type: 'end' })).error).toBe('why.notTurn'); for (const a of [{ type: 'timeout' }, { type: 'away', away: true }, { type: 'nonsense' }, {}] as Action[]) expect((await p.act(a)).error).toBe('invalid');
  });
  it('survives nonsense names in every action', async () => {
    const [p, q] = await crowd('A', 'B') as [Person, Person]; await begin([p, q], { turns: 'simultaneous' }); const odd = ['constructor', '__proto__', 'toString', "'; DROP TABLE games;--", 'x'], bad = (s: string): Action[] => [{ type: 'apply', posting: s, level: 9 }, { type: 'enroll', course: s }, { type: 'buy', item: s }, { type: 'use', item: s }, { type: 'sellRelic', relic: s }, { type: 'rentHome', prop: s }, { type: 'buyHome', prop: s }, { type: 'sellHome', uid: s }, { type: 'furnish', uid: s, item: s }, { type: 'openBiz', biz: s }, { type: 'manage', uid: s, focus: 'service' }, { type: 'staff', uid: s, n: 3 }, { type: 'trade', asset: s, qty: 5 }, { type: 'trade', asset: 'res-data', qty: -5 }, { type: 'meet', npc: s }, { type: 'gift', npc: s, item: s }, { type: 'propose', npc: s }, { type: 'hangout', player: s }, { type: 'give', player: s, amount: 5 }, { type: 'adopt', pet: s }, { type: 'care', pet: 3 }, { type: 'express', to: s }, { type: 'travel', world: s }, { type: 'card', card: s, target: s }, { type: 'challenge', player: s, on: 'health' }, { type: 'claim', quest: s }];
    for (const s of odd) for (const a of bad(s)) { const r = await p.http<{ error?: string }>('POST', `/games/${p.state.id}/actions`, { id: randomUUID(), action: a }); expect(r.status, JSON.stringify(a)).toBeGreaterThanOrEqual(400); expect(r.status, JSON.stringify(a)).toBeLessThan(500); }
    // the same inside plans, where they would only be carried out later, for everybody
    const round = p.state.round; for (const s of odd) { for (const a of bad(s).filter((x) => 'uid' in x === false && x.type !== 'care' && !('asset' in x))) expect((await p.act({ type: 'plan', to: null, acts: [a] })).ok, JSON.stringify(a)).toBe(false); }
    if (!p.state.players[p.id]!.plan) await p.act({ type: 'plan', to: null, acts: [] }); expect((await q.act({ type: 'plan', to: null, acts: [{ type: 'rest' }] })).ok).toBe(true);
    await until(async () => { await move(p); await move(q); return p.state.round === round + 1; });
  });
  it('lets everybody plan at the same time, and hides plans until all are in', async () => {
    const l = await crowd('A', 'B', 'C'); await begin(l, { turns: 'simultaneous' }); const [a, b, c] = l as [Person, Person, Person];
    await a.act({ type: 'plan', to: null, acts: [{ type: 'rest' }] }); await until(() => b.state.players[a.id]!.plan); expect(b.state.players[a.id]!.plan).toEqual({ to: null, acts: [] }); expect(b.state.phase).toBe('planning');
    await Promise.all([b, c].map((p) => p.act({ type: 'plan', to: null, acts: [{ type: 'exercise' }] }))); await until(() => l.every((p) => p.state.phase === 'reacting' || p.state.round === 2)); expect(new Set(l.map((p) => p.last.v)).size).toBe(1);
  });
  it('plays a whole game with two people and two computers', async () => {
    const l = await crowd('A', 'B'); await begin(l, { turns: 'simultaneous' }, 2); const id = l[0]!.state.id;
    const end = Date.now() + 18_000; while (l[0]!.state.phase !== 'over') { if (Date.now() > end) throw new Error(`stuck in round ${l[0]!.state.round} ${l[0]!.state.phase}`); for (const p of l) await move(p); await until(() => l[0]!.last.v === l[1]!.last.v); }
    expect(l[1]!.state.result!.ranking).toHaveLength(4); await until(() => l[0]!.room?.status === 'over'); expect(l[0]!.heard.some(([e]) => e === 'game:finished')).toBe(true);
    const g = await u.db.game.findUniqueOrThrow({ where: { id }, include: { players: true } }); expect(g.status).toBe('over'); expect(g.players.every((p) => p.rank! >= 1 && p.rank! <= 4 && p.score! > 0)).toBe(true);
    const prof = await u.db.userProfile.findMany({ where: { userId: { in: l.map((p) => p.id) } } }); expect(prof.every((x) => x.games === 1 && x.best > 0)).toBe(true); expect((await l[0]!.act({ type: 'rest' })).error).toBe('why.over');
    expect((await l[0]!.say('room:create', { character: character('A') })).ok).toBe(true); // free for the next one
  }, 40_000);
});

describe('coming and going', () => {
  it('plays for somebody whose line dropped, and gives the life back', async () => {
    const l = await crowd('A', 'B'); await begin(l); const gone = turn(l), stays = l.find((p) => p !== gone)!;
    gone.socket.disconnect(); await until(() => stays.heard.some(([e, d]) => e === 'game:player_disconnected' && (d as { name: string }).name === gone.name)); await until(() => stays.state.order[stays.state.turn] === stays.id); expect(stays.state.players[gone.id]!.away).toBe(true);
    const missed = gone.last.v; await gone.connect(); const h = await gone.say<{ room: { gameId: string }; now: number }>('session:hello'); expect(h.data.room.gameId).toBe(gone.state.id); expect(Math.abs(h.data.now - Date.now())).toBeLessThan(2000);
    gone.socket.emit('game:resync', { gameId: h.data.room.gameId }); await until(() => gone.last.v > missed && !gone.state.players[gone.id]!.away); await until(() => stays.heard.some(([e]) => e === 'game:player_reconnected')); expect(stays.last.v).toBe(gone.last.v);
  });
  it('does not make a fuss about a quick reload', async () => {
    const l = await crowd('A', 'B'); await begin(l); const [a, b] = l as [Person, Person]; a.socket.disconnect(); await a.connect(); await a.say('session:hello'); await new Promise((r) => setTimeout(r, 400)); expect(b.state.players[a.id]!.away).toBe(false); expect(b.heard.some(([e]) => e === 'game:player_disconnected')).toBe(false);
  });
  it('stands still when nobody is left, and goes on later', async () => {
    const l = await crowd('A', 'B'); await begin(l); const id = l[0]!.state.id; for (const p of l) p.socket.disconnect(); await until(async () => (await u.db.game.findUniqueOrThrow({ where: { id } })).deadline === null); const before = await u.db.game.findUniqueOrThrow({ where: { id } });
    await new Promise((r) => setTimeout(r, 300)); expect((await u.db.game.findUniqueOrThrow({ where: { id } })).version).toBe(before.version); await l[0]!.connect(); await l[0]!.say('session:hello'); await until(async () => (await u.db.game.findUniqueOrThrow({ where: { id } })).deadline !== null);
  });
  it('keeps the game when the server restarts', async () => {
    const one = await up(), a = await person(one, 'A'), b = await person(one, 'B'); await begin([a, b]); await move(turn([a, b])); await until(() => a.last.v === b.last.v); const v = a.last.v, id = a.state.id; a.socket.disconnect(); b.socket.disconnect(); await one.stop();
    const two = await up({ DATABASE_URL: one.database }); try { const again = new Person(two, 'A'); again.token = a.token; again.id = a.id; await again.connect(); await again.say('session:hello'); again.socket.emit('game:resync', { gameId: id }); await until(() => again.updates.length); expect(again.last.v).toBeGreaterThanOrEqual(v); expect(again.state.id).toBe(id); again.socket.disconnect(); } finally { await two.stop(); }
  });
  it('moves on when time is up', async () => {
    const fast = await up({ TURN_MS: '400' }); const a = await person(fast, 'A'), b = await person(fast, 'B'); try { await begin([a, b]); const v = a.last.v, first = a.state.order[a.state.turn]; expect(a.last.deadline).toBeGreaterThan(Date.now() - 100); await until(() => a.last.v > v && a.state.order[a.state.turn] !== first); expect(a.state.players[first!]!.away).toBe(false); } finally { a.socket.disconnect(); b.socket.disconnect(); await fast.stop(); }
  });
});

describe('quick match', () => {
  it('brings strangers together and fills up with computers', async () => {
    const l = await crowd('A', 'B', 'C'); for (const p of l) expect((await p.say('match:find', { character: character(p.name) })).ok).toBe(true); await until(() => l[0]!.heard.some(([e, n]) => e === 'match:waiting' && n === 3));
    await l[2]!.say('match:cancel'); await until(() => l[0]!.updates.length && l[1]!.updates.length); expect(l[0]!.state.id).toBe(l[1]!.state.id); expect(l[0]!.state.order).toHaveLength(4); expect(l[2]!.updates).toHaveLength(0);
  });
});
