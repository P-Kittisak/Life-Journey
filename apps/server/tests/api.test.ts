import type { GameState } from '@lj/engine';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { character, config, Person, type Up, up } from './kit.ts';

let u: Up; beforeAll(async () => { u = await up(); }); afterAll(() => u.stop());
const fresh = (name = 'Mali') => new Person(u, name).signIn(), mail = () => `${randomUUID().slice(0, 12)}@example.com`;
interface Signed { accessToken: string; user: { id: string; email: string | null; guest: boolean; name: string; lang: string; games: number } }
interface Game { id: string; version: number; state: GameState; room: { code: string; members: { id: string; name: string }[]; status: string } }
interface Step { v: number; state: GameState; log: { t: string }[] }

describe('accounts', () => {
  it('registers, signs in, renews and signs out', async () => {
    const p = new Person(u, 'Fah'), email = mail(), r = await p.http<Signed>('POST', '/auth/register', { email: email.toUpperCase(), password: 'correct horse', name: '  Fah\u202e  ', lang: 'en' });
    expect(r.status).toBe(201); expect(r.body.user).toMatchObject({ email, guest: false, name: 'Fah', lang: 'en', games: 0 });
    expect(r.cookie).toMatch(/HttpOnly/); expect(r.cookie).toMatch(/SameSite=Strict/); expect(JSON.stringify(r.body)).not.toContain('refresh');
    expect((await p.http('POST', '/auth/register', { email, password: 'another one', name: 'X' })).body).toEqual({ error: 'taken' });
    expect((await p.http('POST', '/auth/login', { email, password: 'wrong' })).status).toBe(401);
    const l = await p.http<Signed>('POST', '/auth/login', { email, password: 'correct horse' }); expect(l.status).toBe(200); p.cookie = l.cookie.split(';')[0]!;
    const n = await p.http<Signed>('POST', '/auth/refresh'); expect(n.body.user.id).toBe(r.body.user.id); p.cookie = n.cookie.split(';')[0]!;
    p.token = n.body.accessToken; expect((await p.http<{ email: string }>('GET', '/players/me')).body.email).toBe(email);
    expect((await p.http('POST', '/auth/logout')).status).toBe(204); expect((await p.http('POST', '/auth/refresh')).status).toBe(401);
  });
  it('keeps passwords and tokens unreadable in the database', async () => {
    const p = new Person(u, 'A'), email = mail(); await p.http('POST', '/auth/register', { email, password: 'correct horse', name: 'A' });
    const row = await u.db.user.findUniqueOrThrow({ where: { email }, include: { tokens: true } }); expect(row.passwordHash).toMatch(/^scrypt\$/); expect(row.passwordHash).not.toContain('horse'); expect(row.tokens[0]!.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });
  it('ends a whole chain when an old refresh token turns up again', async () => {
    const p = await fresh(), old = p.cookie, n = await p.http('POST', '/auth/refresh'), next = n.cookie.split(';')[0]!;
    await u.db.refreshToken.updateMany({ where: { userId: p.id, usedAt: { not: null } }, data: { usedAt: new Date(Date.now() - 60_000) } });
    p.cookie = old; expect((await p.http('POST', '/auth/refresh')).status).toBe(401); p.cookie = next; expect((await p.http('POST', '/auth/refresh')).status).toBe(401);
  });
  it('lets a guest register and keep the record', async () => {
    const p = await fresh('Guest'); await u.db.userProfile.update({ where: { userId: p.id }, data: { games: 3, best: 500 } });
    const r = await p.http<Signed>('POST', '/auth/register', { email: mail(), password: 'correct horse', name: 'Kaew' }); expect(r.body.user).toMatchObject({ id: p.id, guest: false, games: 3, name: 'Kaew' });
  });
  it('changes name and language, and shows others only what is public', async () => {
    const p = await fresh(); expect((await p.http('PATCH', '/players/me', { name: 'New', lang: 'en' })).body).toMatchObject({ name: 'New', lang: 'en' });
    expect((await p.http('GET', `/players/${p.id}`)).body).toEqual({ id: p.id, name: 'New', best: 0, wins: 0, games: 0 }); expect((await p.http('GET', `/players/${randomUUID()}`)).status).toBe(404);
  });
});

describe('protection', () => {
  it('refuses strangers, forged tokens and calls without the header', async () => {
    const p = new Person(u, 'X'); expect((await p.http('GET', '/players/me')).body).toEqual({ error: 'signin' });
    p.token = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiIxIn0.'; expect((await p.http('GET', '/players/me')).status).toBe(401);
    expect((await p.http('POST', '/auth/guest', { name: 'X' }, { 'X-Life-Journey': '' })).body).toEqual({ error: 'forbidden' });
  });
  it('answers only pages it knows', async () => {
    const ask = (Origin: string) => fetch(`${u.url}/api/v1/worlds`, { headers: { Origin } }).then((r) => r.headers.get('access-control-allow-origin')); expect(await ask('http://game.test')).toBe('http://game.test'); expect(await ask('http://evil.test')).toBeNull();
  });
  it('turns down broken and hostile input without falling over', async () => {
    const p = await fresh(); const raw = (body: string) => fetch(`${u.url}/api/v1/games`, { method: 'POST', headers: { 'X-Life-Journey': '1', 'Content-Type': 'application/json', Authorization: `Bearer ${p.token}` }, body });
    expect((await raw('{"a":')).status).toBe(400); expect((await raw(JSON.stringify({ x: 'y'.repeat(100_000) }))).status).toBe(413);
    for (const b of [{}, { character: { ...character(), role: "' OR 1=1 --" } }, { character: { ...character(), look: { skin: 99 } } }, { character: character(), config: config({ rounds: 9999 }) }]) expect((await p.http('POST', '/games', b)).body).toMatchObject({ error: 'invalid' });
    expect((await p.http('GET', "/games/1'%20OR%20'1'='1")).status).toBe(400); expect((await p.http('GET', "/worlds/'%3B%20DROP%20TABLE%20users%3B--")).status).toBe(404);
    expect((await p.http<{ name: string }>('PATCH', '/players/me', { name: '<script>x</script>' })).body.name).toBe('<script>x</script>'); // kept as text: the web app never treats it as a page
  });
  it('limits how often somebody may ask', async () => {
    const small = await up({ RATE_LIMIT: '5' }); try { const p = new Person(small, 'X'); const all = await Promise.all(Array.from({ length: 9 }, () => p.http('GET', '/worlds'))); expect(all.filter((r) => r.status === 429)).toHaveLength(4); expect(all.find((r) => r.status === 429)!.body).toEqual({ error: 'busy' }); expect((await p.http('GET', '/health')).status).toBe(200); } finally { await small.stop(); }
  });
});

describe('content', () => {
  it('serves worlds and places in both languages', async () => {
    const p = new Person(u, 'X'), th = await p.http<{ worlds: { id: string; name: string }[] }>('GET', '/worlds?lang=th'), en = await p.http<{ name: string; currency: { code: string } }>('GET', '/worlds/japan');
    expect(th.body.worlds.map((w) => w.id)).toEqual(['thailand', 'japan', 'global', 'mystery', 'space']); expect(th.body.worlds[0]!.name).toMatch(/[ก-๙]/); expect(en.body).toMatchObject({ name: 'Japan' });
    const l = await p.http<{ locations: { id: string }[] }>('GET', '/worlds/thailand/locations'); expect(l.body.locations.map((x) => x.id)).toContain('bangkok');
  });
  it('lists careers and quests', async () => {
    const p = new Person(u, 'X'); expect((await p.http<{ careers: { levels: unknown[] }[] }>('GET', '/careers')).body.careers.every((c) => c.levels.length)).toBe(true); expect((await p.http<{ quests: unknown[] }>('GET', '/quests')).body.quests.length).toBeGreaterThan(20);
  });
  it('describes itself', async () => { const d = await fetch(`${u.url}/api/docs-json`).then((r) => r.json() as Promise<{ paths: Record<string, object> }>); for (const k of ['/api/v1/auth/login', '/api/v1/games/{id}/actions', '/api/v1/economy/transactions', '/api/v1/quests/{id}/claim', '/api/v1/inventory/purchase']) expect(d.paths).toHaveProperty([k]); });
  it('gives numbers to the monitoring', async () => { const m = await fetch(`${u.url}/metrics`).then((r) => r.text()); expect(m).toContain('lj_http_seconds_count'); expect(m).toContain('lj_sockets'); });
});

describe('a game over plain requests', () => {
  const open = async (bots = 1) => { const p = await fresh(), g = await p.http<Game>('POST', '/games', { character: character(), config: config(), open: true, max: 3, bots }); expect(g.status).toBe(201); return { p, id: g.body.id, code: g.body.room.code }; };
  it('is created, joined, started, played, saved, loaded and left', async () => {
    const { p, id } = await open(), q = await fresh('Kaew');
    expect((await p.http('POST', '/games', { character: character() })).body).toEqual({ error: 'inRoom' });
    expect((await q.http<{ rooms: { id: string }[] }>('GET', '/games')).body.rooms.some((r) => r.id === id)).toBe(true);
    expect((await q.http<Game>('POST', `/games/${id}/join`, { character: character('Kaew') })).body.room.members.map((m) => m.name)).toEqual(['Mali', 'Kaew']);
    expect((await q.http('POST', `/games/${id}/start`)).body).toEqual({ error: 'notHost' }); expect((await p.http('POST', `/games/${id}/start`)).body).toEqual({ error: 'notReady' });
    expect((await q.http('POST', `/games/${id}/ready`, { ready: true })).status).toBe(204);
    const g = (await p.http<Game>('POST', `/games/${id}/start`)).body; expect(g.state.order).toHaveLength(3); expect(g.state.rng).toBe(0);
    expect((await p.http('POST', `/games/${id}/start`)).body).toEqual({ error: 'started' });

    const now = (await p.http<Game>('GET', `/games/${id}`)).body.state, [a, b] = now.order[now.turn] === p.id ? [p, q] : [q, p];
    expect((await b.http('POST', `/games/${id}/actions`, { id: randomUUID(), action: { type: 'roll' } })).body).toEqual({ error: 'why.notTurn' });
    const one = randomUUID(), r = (await a.http<Step>('POST', `/games/${id}/actions`, { id: one, action: { type: 'roll' } })).body; expect(r.log.some((e) => e.t === 'dice')).toBe(true);
    const again = (await a.http<Step>('POST', `/games/${id}/actions`, { id: one, action: { type: 'roll' } })).body; expect(again.v).toBe(r.v); expect(again.state.players[a.id]!.dice).toEqual(r.state.players[a.id]!.dice);

    const cash = r.state.players[a.id]!.money, s = await a.http<{ id: string }>('POST', `/games/${id}/save`); expect(s.status).toBe(201);
    const m = (await a.http<Step>('POST', '/economy/transactions', { do: { type: 'save', amount: 1000 } })).body; expect(m.state.players[a.id]!.savings).toBe(1000);
    expect((await a.http<{ cash: number; savings: number }>('GET', '/economy/wallet')).body).toMatchObject({ cash: cash - 1000, savings: 1000 });
    const host = await a.http<Step>('POST', `/games/${id}/load`, { saveId: s.body.id });
    if (a === p) { expect(host.body.state.players[a.id]).toMatchObject({ savings: 0, money: cash }); expect(host.body.v).toBeGreaterThan(m.v); } else expect(host.body).toEqual({ error: 'notHost' });
    expect((await q.http('POST', `/games/${id}/leave`)).status).toBe(204); expect((await p.http<Game>('GET', `/games/${id}`)).body.state.players[q.id]!.away).toBe(true);
    expect((await p.http('POST', `/games/${id}/leave`)).status).toBe(204); expect((await u.db.game.findUniqueOrThrow({ where: { id } })).status).toBe('left');
  });
  it('covers jobs, quests, shopping and the ledger, and writes them to their tables', async () => {
    const { p, id } = await open(1); await p.http('POST', `/games/${id}/start`); const at = `?gameId=${id}`;
    const get = async () => (await p.http<Game>('GET', `/games/${id}`)).body.state, act = (action: object) => p.http<Step>('POST', `/games/${id}/actions`, { id: randomUUID(), action });
    const settle = async () => { for (let s = await get(); s.players[p.id]!.pending.length; s = await get()) await act({ type: 'choose', choice: 0 }).then((r) => (r.status !== 200 ? act({ type: 'choose', choice: 1 }) : r)); };
    await act({ type: 'roll' });
    const bag = await p.http('POST', '/inventory/purchase', { item: 'nothing' }); expect(bag.status).toBe(409);
    const before = (await get()).players[p.id]!.money, food = 'thai-food', buy = await p.http<Step>('POST', '/inventory/purchase', { item: (await import('../src/content/engine.ts')).content.items.find((i) => i.kind === 'food' && i.shop === 'shop' && (!i.worlds || i.worlds.includes('thailand')))?.id ?? food });
    expect(buy.status).toBe(200); expect(buy.body.state.players[p.id]!.money).toBeLessThan(before);
    let job = false; for (let i = 0; i < 4 && !job; i++) { const s = await get(), post = (await import('../src/content/engine.ts')).content.postings.find((x) => x.loc === s.players[p.id]!.node && (await_ok(s, p.id, x.id)))!; const r = await p.http<Step>('POST', '/careers/apply', { posting: post.id }); expect(r.status).toBe(200); job = !!r.body.state.players[p.id]!.job; }
    if (job) { expect((await p.http<{ job: object; pay: number }>('GET', `/careers/me${at}`)).body.pay).toBeGreaterThan(0); const q = (await p.http<{ active: { id: string; done: boolean }[] }>('GET', `/quests/me${at}`)).body.active.find((x) => x.done)!; expect((await p.http('POST', `/quests/${q.id}/claim`, {})).status).toBe(200); expect((await p.http('POST', `/quests/${q.id}/claim`, {})).status).toBe(409); }
    await act({ type: 'end' }); await settle();
    const list = (await p.http<{ transactions: { amount: number; balance: number }[]; next: string | null }>('GET', `/economy/transactions${at}&limit=2`)).body; expect(list.transactions.length).toBeGreaterThanOrEqual(2); expect(list.transactions.some((t) => t.amount < 0)).toBe(true);
    // the sum of the entries is the money in the pocket
    const seat = await u.db.gamePlayer.findFirstOrThrow({ where: { gameId: id, userId: p.id }, include: { wallet: true, character: { include: { stats: true, skills: true } } } }), sum = await u.db.transaction.aggregate({ where: { playerId: seat.id }, _sum: { amount: true } }), s = await get(), bg = (await import('../src/content/engine.ts')).content.backgrounds[0]!;
    expect(20000 + bg.money + Number(sum._sum.amount)).toBe(s.players[p.id]!.money); expect(seat.wallet).not.toBeNull(); expect(seat.character!.stats).not.toBeNull(); expect(seat.character!.skills).toHaveLength(10);
    expect(await u.db.gameAction.count({ where: { gameId: id } })).toBeGreaterThan(3); expect(await u.db.gameTurn.count({ where: { gameId: id } })).toBeGreaterThan(1);
  });
  it('keeps private rooms private, and games to their players', async () => {
    const p = await fresh(), q = await fresh('Q'), g = (await p.http<Game>('POST', '/games', { character: character(), config: config(), bots: 1 })).body;
    expect((await q.http('POST', `/games/${g.id}/join`, { character: character('Q') })).body).toEqual({ error: 'noRoom' }); expect((await q.http('GET', `/games/${g.id}`)).body).toEqual({ error: 'forbidden' });
    expect((await q.http('POST', `/games/${g.id}/actions`, { id: randomUUID(), action: { type: 'roll' } })).status).toBe(403);
    expect((await q.http('POST', `/games/${g.id}/join`, { character: character('Q'), code: g.room.code.toLowerCase() })).status).toBe(200);
  });
  it('seeds the same content only once', async () => { const { seed } = await import('../src/content/seed.ts'), n = await u.db.world.count(); expect(await seed(u.db)).toBe(false); expect(await u.db.world.count()).toBe(n); });
});
import { engine } from '../src/content/engine.ts';
const await_ok = (s: GameState, me: string, posting: string) => engine.check(s, me, { type: 'apply', posting, level: 0 }).ok;
