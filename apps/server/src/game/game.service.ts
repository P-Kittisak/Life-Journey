import type { Action, Applied, GameState, LogEntry } from '@lj/engine';
import { DEFAULT_CONFIG, type GameConfig, type PlayerSetup } from '@lj/engine';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomInt } from 'node:crypto';
import { Fail } from '../common/errors.ts';
import { Metrics } from '../common/metrics.ts';
import { type Db, Prismas } from '../common/prisma.ts';
import { CONFIG, type Config } from '../config.ts';
import { engine } from '../content/engine.ts';
import { contentVersion, uid } from '../content/seed.ts';
import { bots, shuffle } from './bots.ts';
import { project, record } from './project.ts';
import type { CharacterIn, RoomOut } from './schemas.ts';
import { Wire } from './wire.ts';

const full = { room: true, players: { orderBy: { seat: 'asc' }, include: { character: { include: { role: true } } } } } satisfies Prisma.GameInclude;
type Row = Prisma.GameGetPayload<{ include: typeof full }>;
type Seat = Row['players'][number];
type After = (() => unknown)[];
export interface Step { v: number; state: GameState; log: LogEntry[]; deadline: number | null }
interface RoomInput { character: CharacterIn; config: GameConfig; open: boolean; max: number; bots: number }

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const json = (v: unknown) => v as Prisma.InputJsonValue;
const stateOf = (g: { state: Prisma.JsonValue }) => g.state as unknown as GameState;
const people = (g: Row) => g.players.filter((p) => p.userId && !p.leftAt);
/** Is anybody there to play for? Without people a game stands still instead of running to its end. */
const present = (s: GameState) => s.order.some((id) => s.players[id]!.kind === 'human' && !s.players[id]!.away);
const auto = (s: GameState, id: string) => s.players[id]!.kind === 'ai' || s.players[id]!.away;
/** The people a game is waiting for. */
export function waiting(s: GameState): string[] {
  const all = s.order.filter((id) => !auto(s, id));
  return s.phase === 'turn' ? all.filter((id) => s.order[s.turn] === id) : s.phase === 'planning' ? all.filter((id) => !s.players[id]!.plan) : s.phase === 'reacting' ? all.filter((id) => s.players[id]!.pending.length) : [];
}
/** What one player gets to see of the log: other people's money and cards stay theirs. */
export const logFor = (log: LogEntry[], pid: string) => log.filter((e) => !(e.t === 'tx' && e.tx.player !== pid) && !(e.t === 'note' && e.key === 'note.card' && e.p !== pid));
/** Roughly how long the screen needs to show a step, so that nobody loses time to watching. */
const showTime = (log: LogEntry[]) => Math.min(45_000, log.reduce((ms, e) => ms + (e.t === 'dice' ? 1100 : e.t === 'move' ? e.path.length * 240 : e.t === 'travel' ? 1800 : 120), 0));

@Injectable()
export class GameService {
  private readonly log = new Logger('Game');
  constructor(@Inject(Prismas) private readonly db: Prismas, @Inject(Wire) private readonly wire: Wire, @Inject(Metrics) private readonly metrics: Metrics, @Inject(CONFIG) private readonly config: Config) {}

  // ---------------------------------------------------------------- one change at a time per game
  /** Locks the game, does the work, and tells people about it only once it is safely stored. */
  private async locked<T>(gameId: string, work: (db: Db, g: Row, after: After) => Promise<T>): Promise<T> {
    const after: After = [];
    const result = await this.db.$transaction(async (db) => {
      await db.$queryRaw`SELECT 1 FROM games WHERE id = ${gameId}::uuid FOR UPDATE`;
      const g = await db.game.findUnique({ where: { id: gameId }, include: full }); if (!g?.room) throw new Fail('noRoom');
      return work(db, g, after);
    });
    for (const f of after) await Promise.resolve(f()).catch((e: unknown) => this.log.error(e));
    return result;
  }
  /** A person sits at one game at a time. Two requests at once cannot get around that. */
  private async free(db: Db, userId: string) {
    await db.$queryRaw`SELECT 1 FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
    if (await db.gamePlayer.findFirst({ where: { userId, leftAt: null, game: { status: { in: ['lobby', 'playing'] } } } })) throw new Fail('inRoom');
  }
  private seat(g: Row, userId: string): Seat { const p = g.players.find((x) => x.userId === userId && !x.leftAt); if (!p) throw new Fail('forbidden'); return p; }
  private hosting(g: Row, userId: string) { this.seat(g, userId); if (g.room!.hostId !== userId) throw new Fail('notHost'); }
  private inLobby(g: Row) { if (g.status !== 'lobby') throw new Fail('started'); }

  // ---------------------------------------------------------------- rooms
  async room(g: Row): Promise<RoomOut> {
    const r = g.room!, members = await Promise.all(people(g).map(async (p) => ({ id: p.userId!, name: p.name, look: p.character!.look as never, role: p.character!.role.key, background: p.character!.background, ready: p.ready || p.userId === r.hostId, online: await this.wire.online(p.userId!) })));
    return { code: r.code, host: r.hostId, open: r.open, max: r.max, bots: r.bots, config: g.config as unknown as GameConfig, members, status: g.status === 'lobby' ? 'lobby' : g.status === 'playing' ? 'playing' : 'over', gameId: g.status === 'lobby' ? null : g.id };
  }
  /** Everybody in the room gets its new state. */
  async tellRoom(gameId: string) {
    const g = await this.db.game.findUnique({ where: { id: gameId }, include: full }); if (!g?.room) return;
    const room = await this.room(g); for (const p of people(g)) this.wire.send(p.userId!, 'room:updated', room);
  }
  private characterData(c: CharacterIn) { return { roleId: uid('role', c.role), background: c.background, look: json(c.look) }; }
  private sit(db: Db, gameId: string, userId: string, seat: number, c: CharacterIn) { return db.gamePlayer.create({ data: { gameId, userId, pid: userId, seat, name: c.name, character: { create: this.characterData(c) } } }); }

  async create(userId: string, o: RoomInput, matched = false): Promise<string> {
    for (let tries = 0; ; tries++) {
      try {
        const id = await this.db.$transaction(async (db) => {
          await this.free(db, userId);
          const g = await db.game.create({ data: { config: json(o.config), contentVersion, room: { create: { hostId: userId, code: newCode(), open: o.open, matched, max: o.max, bots: Math.min(o.bots, o.max - 1) } } } });
          await this.sit(db, g.id, userId, 0, o.character); return g.id;
        });
        await this.tellRoom(id); return id;
      } catch (e) { if (tries < 5 && e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') continue; throw e; }
    }
  }
  async byCode(code: string): Promise<string> { const r = await this.db.gameRoom.findUnique({ where: { code } }); if (!r) throw new Fail('noRoom'); return r.gameId; }
  /** `invited`: the caller knows the code. Otherwise the room has to be open to all. */
  async join(userId: string, gameId: string, c: CharacterIn, invited: boolean): Promise<RoomOut> {
    await this.locked(gameId, async (db, g, after) => {
      if (g.status === 'left' || g.status === 'over') throw new Fail('noRoom');
      if (people(g).some((p) => p.userId === userId)) return;
      if (!invited && !g.room!.open) throw new Fail('noRoom');
      this.inLobby(g); await this.free(db, userId);
      if (g.players.length >= g.room!.max) throw new Fail('roomFull');
      await this.sit(db, gameId, userId, Math.max(-1, ...g.players.map((p) => p.seat)) + 1, c);
      after.push(() => this.tellRoom(gameId));
    });
    return this.roomOf(gameId);
  }
  async roomOf(gameId: string) { const g = await this.db.game.findUnique({ where: { id: gameId }, include: full }); if (!g?.room) throw new Fail('noRoom'); return this.room(g); }
  async list() { const l = await this.db.gameRoom.findMany({ where: { open: true, game: { status: 'lobby' } }, include: { game: { include: full } }, orderBy: { createdAt: 'desc' }, take: 20 }); return Promise.all(l.map(async (r) => ({ id: r.gameId, ...(await this.room(r.game)) }))); }

  async ready(userId: string, ready: boolean) { return this.lobby(userId, async (db, g) => { await db.gamePlayer.update({ where: { id: this.seat(g, userId).id }, data: { ready } }); }); }
  async character(userId: string, c: CharacterIn) { return this.lobby(userId, async (db, g) => { await db.gamePlayer.update({ where: { id: this.seat(g, userId).id }, data: { name: c.name, character: { update: this.characterData(c) } } }); }); }
  async settings(userId: string, o: { config?: GameConfig | undefined; open?: boolean | undefined; max?: number | undefined; bots?: number | undefined }) {
    return this.lobby(userId, async (db, g) => {
      this.hosting(g, userId); const max = Math.max(o.max ?? g.room!.max, g.players.length);
      await db.gameRoom.update({ where: { gameId: g.id }, data: { max, bots: Math.min(o.bots ?? g.room!.bots, max - 1), ...(o.open !== undefined && { open: o.open }) } });
      // new rules: everybody has to agree again
      if (o.config) { await db.game.update({ where: { id: g.id }, data: { config: json(o.config) } }); await db.gamePlayer.updateMany({ where: { gameId: g.id }, data: { ready: false } }); }
    });
  }
  async kick(userId: string, who: string) {
    return this.lobby(userId, async (db, g, after) => { this.hosting(g, userId); const p = this.seat(g, who); if (who === userId) throw new Fail('invalid'); await db.gamePlayer.delete({ where: { id: p.id } }); after.push(() => this.wire.send(who, 'room:updated', null)); });
  }
  private async lobby(userId: string, work: (db: Db, g: Row, after: After) => Promise<void>) {
    const id = await this.active(userId); if (!id) throw new Fail('noRoom');
    await this.locked(id, async (db, g, after) => { this.inLobby(g); await work(db, g, after); after.push(() => this.tellRoom(id)); });
  }

  /** The game a person is in now. */
  async active(userId: string): Promise<string | null> { return (await this.db.gamePlayer.findFirst({ where: { userId, leftAt: null, game: { status: { in: ['lobby', 'playing'] } } }, orderBy: { createdAt: 'desc' } }))?.gameId ?? null; }
  /** The room to come back to: also one whose game ended a moment ago, so that nobody misses the results. */
  async current(userId: string): Promise<RoomOut | null> {
    const p = await this.db.gamePlayer.findFirst({ where: { userId, leftAt: null, game: { OR: [{ status: { in: ['lobby', 'playing'] } }, { status: 'over', finishedAt: { gt: new Date(Date.now() - 600_000) } }] } }, orderBy: { createdAt: 'desc' }, include: { game: { include: full } } });
    return p?.game.room ? this.room(p.game) : null;
  }

  async leave(userId: string, gameId?: string): Promise<void> {
    const id = gameId ?? (await this.active(userId)) ?? (await this.current(userId))?.gameId; if (!id) return;
    await this.locked(id, async (db, g, after) => {
      const p = this.seat(g, userId), rest = people(g).filter((x) => x.id !== p.id), host = rest[0]?.userId;
      after.push(() => this.wire.send(userId, 'room:updated', null));
      if (g.status === 'lobby') {
        await db.gamePlayer.delete({ where: { id: p.id } });
        if (!host) { await db.game.update({ where: { id }, data: { status: 'left', finishedAt: new Date() } }); return; }
      } else {
        await db.gamePlayer.update({ where: { id: p.id }, data: { leftAt: new Date(), away: true } }); p.leftAt = new Date();
        if (g.status === 'playing') {
          if (!host) await db.game.update({ where: { id }, data: { status: 'left', deadline: null, finishedAt: new Date() } });
          else await this.commit(db, g, this.apply(stateOf(g), p.pid, { type: 'away', away: true }), after);
        }
      }
      if (host && g.room!.hostId === userId) await db.gameRoom.update({ where: { gameId: id }, data: { hostId: host } });
      if (host) after.push(() => this.tellRoom(id));
    });
  }

  // ---------------------------------------------------------------- playing
  async start(userId: string, gameId?: string): Promise<void> {
    const id = gameId ?? (await this.active(userId)); if (!id) throw new Fail('noRoom');
    await this.locked(id, async (db, g, after) => {
      this.hosting(g, userId); this.inLobby(g);
      const seats = people(g), config = g.config as unknown as GameConfig, n = Math.min(g.room!.bots, g.room!.max - seats.length);
      if (!g.room!.matched && seats.some((p) => !p.ready && p.userId !== userId)) throw new Fail('notReady');
      if (seats.length + n < 2) throw new Fail('tooFew');
      const humans = seats.map((p): PlayerSetup => ({ id: p.pid, name: p.name, kind: 'human', look: p.character!.look as never, role: p.character!.role.key, background: p.character!.background })), ai = bots(n, config.aiLevel, humans.map((h) => h.name));
      for (const [i, b] of ai.entries()) await db.gamePlayer.create({ data: { gameId: id, pid: b.id, seat: 10 + i, name: b.name, ready: true, character: { create: this.characterData({ name: b.name, look: b.look, role: b.role, background: b.background }) } } });
      const now = (await db.game.update({ where: { id }, data: { startedAt: new Date() }, include: full }));
      const made = engine.create(id, randomInt(2 ** 31 - 1), config, shuffle([...humans, ...ai]));
      await this.commit(db, now, made, after, 'game:started');
      after.unshift(() => this.tellRoom(id));
    });
  }
  /** A quick match: people who do not know each other, with computer players in the free seats. */
  async match(group: { userId: string; character: CharacterIn }[], size: number): Promise<void> {
    const [first, ...others] = group; const id = await this.create(first!.userId, { character: first!.character, config: { ...DEFAULT_CONFIG, rounds: 10, turns: 'simultaneous' }, open: false, max: size, bots: size - 1 }, true);
    for (const o of others) await this.join(o.userId, id, o.character, true).catch((e: unknown) => this.log.warn(`Not matched: ${String(e)}`));
    await this.start(first!.userId, id);
  }

  /** The rules decide. Anything they choke on is refused, and the game stays as it was. */
  private apply(s: GameState, pid: string, a: Action): Applied {
    let r: Applied;
    try { r = engine.apply(s, pid, a); } catch (e) { this.log.warn(`Refused ${JSON.stringify(a).slice(0, 200)}: ${String(e)}`); throw new Fail('invalid'); }
    if (r.error) throw new Fail(r.error.key, r.error.params);
    return r;
  }
  /** Computer players, and people who are away, move at once. */
  private onward(r: Applied): Applied {
    let { state, log } = r;
    for (let i = 0; i < 600 && state.phase === 'turn' && present(state); i++) {
      const id = state.order[state.turn]!; if (!auto(state, id)) break;
      let n = engine.apply(state, id, engine.suggest(state, id)); if (n.error) n = engine.apply(state, id, { type: 'end' });
      state = n.state; log = [...log, ...n.log];
    }
    return { state, log };
  }
  private clock(before: GameState | null, s: GameState, old: Date | null, log: LogEntry[]): Date | null {
    if (s.phase === 'over' || !present(s)) return null;
    if (old && before && before.phase === s.phase && before.round === s.round && before.turn === s.turn) return old;
    return new Date(Date.now() + (this.config.TURN_MS ?? s.config.planSeconds * 1000 + showTime(log)));
  }
  /** Stores a step with everything that belongs to it, then sends each person their own view. */
  private async commit(db: Db, g: Row, change: Applied, after: After, event = 'game:state_updated'): Promise<Step> {
    const before = g.state ? stateOf(g) : null, { state: s, log } = this.onward(change), v = g.version + 1, deadline = this.clock(before, s, g.deadline, log), over = s.phase === 'over', seats = new Map(g.players.map((p) => [p.pid, p.id]));
    await db.game.update({ where: { id: g.id }, data: { state: json(s), version: v, round: s.round, deadline, status: over ? 'over' : 'playing', ...(over && { finishedAt: new Date() }) } });
    await record(db, before ?? s, s, log, seats, v);
    if (over || !before || before.round !== s.round) await project(db, s, seats);
    if (over) await this.finish(db, g, s);
    const step: Step = { v, state: s, log, deadline: deadline?.getTime() ?? null };
    after.push(() => this.tell(g, step, event), ...(over ? [() => this.tellRoom(g.id)] : []));
    return step;
  }
  private tell(g: Row, u: Step, event: string) {
    for (const p of people(g)) {
      this.wire.send(p.userId!, event, this.stepFor(u, p.pid));
      for (const e of u.log) {
        if (e.t === 'turn') this.wire.send(p.userId!, 'game:turn_started', { gameId: g.id, player: e.p });
        if (e.t === 'event') this.wire.send(p.userId!, 'game:event_triggered', { gameId: g.id, player: e.p, event: e.event });
      }
      if (u.state.phase === 'over') this.wire.send(p.userId!, 'game:finished', { gameId: g.id, result: u.state.result });
    }
  }
  private stepFor(u: Step, pid: string): Step { return { ...u, state: engine.view(u.state, pid), log: logFor(u.log, pid) }; }
  private async finish(db: Db, g: Row, s: GameState) {
    this.metrics.finished.inc();
    for (const r of s.result!.ranking) {
      const p = g.players.find((x) => x.pid === r.id)!; await db.gamePlayer.update({ where: { id: p.id }, data: { score: r.score.total, rank: r.rank } });
      if (!p.userId || p.leftAt) continue;
      const won = s.result!.teamWon ?? r.rank === 1;
      await db.$executeRaw`UPDATE user_profiles SET games = games + 1, wins = wins + ${won ? 1 : 0}, best = GREATEST(best, ${Math.round(r.score.total)}), updated_at = now() WHERE user_id = ${p.userId}::uuid`;
    }
  }

  /** One action of one person. The same `id` again changes nothing and gets the present state. */
  async act(userId: string, gameId: string, id: string, action: Action): Promise<Step> {
    const stop = this.metrics.step.startTimer();
    try {
      const step = await this.locked(gameId, async (db, g, after) => {
        const p = this.seat(g, userId); if (g.status !== 'playing') throw new Fail(g.status === 'lobby' ? 'notReady' : 'why.over');
        if (await db.gameAction.findUnique({ where: { gameId_clientId: { gameId, clientId: id } } })) return this.stepFor({ v: g.version, state: stateOf(g), log: [], deadline: g.deadline?.getTime() ?? null }, p.pid);
        // whoever acts is back
        const back = stateOf(g).players[p.pid]!.away ? this.apply(stateOf(g), p.pid, { type: 'away', away: false }) : { state: stateOf(g), log: [] };
        const r = this.apply(back.state, p.pid, action);
        await db.gameAction.create({ data: { gameId, playerId: p.id, clientId: id, version: g.version + 1, type: action.type, payload: json(action) } });
        return this.stepFor(await this.commit(db, g, { state: r.state, log: [...back.log, ...r.log] }, after), p.pid);
      });
      this.metrics.actions.inc({ type: action.type, result: 'done' }); return step;
    } catch (e) { this.metrics.actions.inc({ type: action.type, result: 'refused' }); throw e; } finally { stop(); }
  }
  async view(userId: string, gameId: string): Promise<{ g: Row; step: Step | null }> {
    const g = await this.db.game.findUnique({ where: { id: gameId }, include: full }); if (!g?.room) throw new Fail('notFound');
    const p = g.players.find((x) => x.userId === userId); if (!p) throw new Fail('forbidden');
    return { g, step: g.state ? this.stepFor({ v: g.version, state: stateOf(g), log: [], deadline: g.deadline?.getTime() ?? null }, p.pid) : null };
  }

  // ---------------------------------------------------------------- coming and going
  /** The line of a player dropped, or is back. The computer plays for them in between. */
  async away(userId: string, away: boolean): Promise<void> {
    const id = await this.active(userId); if (!id) return;
    await this.locked(id, async (db, g, after) => {
      after.push(() => this.tellRoom(id));
      const p = this.seat(g, userId); if (g.status !== 'playing' || stateOf(g).players[p.pid]!.away === away) return;
      await db.gamePlayer.update({ where: { id: p.id }, data: { away } });
      await this.commit(db, g, this.apply(stateOf(g), p.pid, { type: 'away', away }), after);
      after.push(() => { for (const o of people(g)) if (o.id !== p.id) this.wire.send(o.userId!, away ? 'game:player_disconnected' : 'game:player_reconnected', { gameId: id, id: p.pid, name: p.name }); });
    });
  }
  /** Time is up in some games: whoever is still there gets the plainest answer, whoever is not is played for. */
  async overdue(): Promise<void> {
    const due = await this.db.game.findMany({ where: { status: 'playing', deadline: { lte: new Date() } }, select: { id: true }, take: 50 });
    await Promise.all(due.map(({ id }) => this.locked(id, async (db, g, after) => {
      if (g.status !== 'playing' || !g.deadline || g.deadline > new Date()) return; // another server was faster
      let r: Applied = { state: stateOf(g), log: [] };
      for (const pid of waiting(r.state)) {
        if (!waiting(r.state).includes(pid)) continue;
        const here = await this.wire.online(g.players.find((p) => p.pid === pid)!.userId!), n = this.apply(r.state, pid, here ? { type: 'timeout' } : { type: 'away', away: true });
        r = { state: n.state, log: [...r.log, ...n.log] };
      }
      await this.commit(db, g, r, after);
    }).catch((e: unknown) => this.log.error(e))));
  }
  /** Forgets what nobody will come back to. */
  async tidy(): Promise<void> {
    const ago = (h: number) => new Date(Date.now() - h * 3_600_000);
    await this.db.game.updateMany({ where: { OR: [{ status: 'lobby', updatedAt: { lt: ago(12) } }, { status: 'playing', updatedAt: { lt: ago(24 * 7) } }] }, data: { status: 'left', deadline: null, finishedAt: new Date() } });
    await this.db.refreshToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await this.db.user.deleteMany({ where: { guest: true, lastSeenAt: { lt: ago(24 * 90) }, rooms: { none: {} } } });
  }

  // ---------------------------------------------------------------- snapshots
  async save(userId: string, gameId: string) {
    return this.locked(gameId, async (db, g) => {
      this.seat(g, userId); if (g.status !== 'playing') throw new Fail('why.over');
      const s = await db.gameSave.create({ data: { gameId, userId, round: g.round, state: json(g.state) } });
      const old = await db.gameSave.findMany({ where: { gameId, userId }, orderBy: { createdAt: 'desc' }, skip: 5, select: { id: true } }); await db.gameSave.deleteMany({ where: { id: { in: old.map((o) => o.id) } } });
      return { id: s.id, round: s.round, at: s.createdAt.toISOString() };
    });
  }
  async saves(userId: string, gameId: string) { const l = await this.db.gameSave.findMany({ where: { gameId, userId }, orderBy: { createdAt: 'desc' }, select: { id: true, round: true, createdAt: true } }); return l.map((s) => ({ id: s.id, round: s.round, at: s.createdAt.toISOString() })); }
  /** The host takes a private game back to a snapshot. Who is here now stays here. */
  async load(userId: string, gameId: string, saveId: string): Promise<Step> {
    return this.locked(gameId, async (db, g, after) => {
      this.hosting(g, userId); if (g.status !== 'playing') throw new Fail('why.over'); if (g.room!.matched) throw new Fail('forbidden');
      const save = await db.gameSave.findFirst({ where: { id: saveId, gameId, userId } }); if (!save) throw new Fail('notFound');
      const now = stateOf(g), s = structuredClone(stateOf(save)); s.seq = now.seq; for (const id of s.order) s.players[id]!.away = now.players[id]!.away;
      return this.stepFor(await this.commit(db, { ...g, deadline: null, state: json(s) as Prisma.JsonValue }, { state: s, log: [] }, after, 'game:resynced'), this.seat(g, userId).pid);
    });
  }
}
