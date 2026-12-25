import { DEFAULT_CONFIG, type Action, type GameConfig, type GameState, type LogEntry } from '@lj/engine';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { Prismas } from '../src/common/prisma.ts';
import { type Config, readConfig } from '../src/config.ts';
import { engine } from '../src/content/engine.ts';
import type { RoomOut } from '../src/game/schemas.ts';
import { createServer } from '../src/server.ts';

process.env.AUTH_RATE_LIMIT ??= '10000';
export interface Up { app: NestExpressApplication; url: string; database: string; db: Prismas; stop: () => Promise<void> }
/** A copy of the empty, migrated database. Servers without Redis must not share one: each would think the other's players are gone. */
async function copy(): Promise<string> {
  const url = new URL(process.env.DATABASE_URL!), from = url.pathname.slice(1), name = `t_${randomUUID().replaceAll('-', '')}`; url.pathname = '/postgres';
  const db = new PrismaClient({ datasourceUrl: url.href });
  try { for (let i = 0; ; i++) try { await db.$executeRawUnsafe(`CREATE DATABASE ${name} TEMPLATE ${from}`); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 100)); } } finally { await db.$disconnect(); }
  url.pathname = `/${name}`; return url.href;
}
/** A server, with a database of its own unless one is given. */
export async function up(more: Partial<Record<keyof Config, string>> = {}): Promise<Up> {
  const database = more.DATABASE_URL ?? await copy();
  const app = await createServer(readConfig({ DATABASE_URL: database, JWT_SECRET: 'x'.repeat(40), COOKIE_SECURE: 'false', RATE_LIMIT: '100000', WEB_ORIGINS: 'http://game.test', ...(process.env.TEST_REDIS_URL && { REDIS_URL: process.env.TEST_REDIS_URL }), AWAY_AFTER_MS: '150', MATCH_WAIT_MS: '600', ...more }), !process.env.TEST_LOG);
  await app.listen(0, '127.0.0.1');
  return { app, database, url: `http://127.0.0.1:${(app.getHttpServer().address() as AddressInfo).port}`, db: app.get(Prismas), stop: () => app.close() };
}
export const character = (name = 'Mali') => ({ name, look: { body: 'a', skin: 1, hair: 2, hairColor: 1, eyes: 1, outfit: 2, outfitColor: 3, extra: 0 }, role: engine.content.roles[0]!.id, background: engine.content.backgrounds[0]!.id });
export const config = (more: Partial<GameConfig> = {}): GameConfig => ({ ...DEFAULT_CONFIG, rounds: 10, ...more });

export interface Reply<T> { status: number; body: T; cookie: string }
export class Person {
  token = ''; id = ''; cookie = ''; socket!: Socket; room: RoomOut | null = null;
  updates: { v: number; state: GameState; log: LogEntry[]; deadline: number | null }[] = []; heard: [string, unknown][] = [];
  constructor(readonly up: Up, readonly name: string) {}
  async http<T = Record<string, never>>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Reply<T>> {
    const r = await fetch(`${this.up.url}/api/v1${path}`, { method, headers: { 'X-Life-Journey': '1', ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(this.token && { Authorization: `Bearer ${this.token}` }), ...(this.cookie && { Cookie: this.cookie }), ...headers }, ...(body !== undefined && { body: JSON.stringify(body) }) });
    const set = r.headers.getSetCookie()[0] ?? ''; return { status: r.status, body: (r.status === 204 ? {} : await r.json()) as T, cookie: set };
  }
  async signIn() { const r = await this.http<{ accessToken: string; user: { id: string } }>('POST', '/auth/guest', { name: this.name }); this.token = r.body.accessToken; this.id = r.body.user.id; this.cookie = r.cookie.split(';')[0]!; return this; }
  connect(): Promise<this> {
    this.socket = io(this.up.url, { path: '/socket.io', transports: ['websocket'], auth: { token: this.token }, reconnection: false, forceNew: true });
    this.socket.onAny((e: string, d: any) => { this.heard.push([e, d]); if (e === 'room:updated') this.room = d; if (['game:started', 'game:state_updated', 'game:resynced'].includes(e)) this.updates.push(d); });
    return new Promise((ok, fail) => { this.socket.once('connect', () => ok(this)); this.socket.once('connect_error', fail); });
  }
  async say<T = unknown>(event: string, body: unknown = {}): Promise<{ ok: boolean; data: T; error?: string; params?: object }> { return this.socket.timeout(8000).emitWithAck(event, body); }
  get last() { return this.updates.at(-1)!; }
  get state() { return this.last.state; }
  act(action: Action, id: string = randomUUID()) { return this.say('game:action_submitted', { id, gameId: this.state.id, action }); }
}
export const person = async (u: Up, name: string) => (await new Person(u, name).signIn()).connect();
export async function until(what: () => unknown, ms = 6000): Promise<void> { const end = Date.now() + ms; while (!(await what())) { if (Date.now() > end) throw new Error(`Waited too long: ${what.toString().slice(0, 160)}`); await new Promise((r) => setTimeout(r, 15)); } }
/** A room with these people in it, ready to start. */
export async function gather(people: Person[], more: Partial<GameConfig> = {}, bots = 0) {
  const [host, ...rest] = people as [Person, ...Person[]], r = await host.say<RoomOut>('room:create', { character: character(host.name), config: config(more), open: false, max: 6, bots }); if (!r.ok) throw new Error(r.error);
  for (const p of rest) { const j = await p.say('room:join', { code: r.data.code, character: character(p.name) }); if (!j.ok) throw new Error(j.error); await p.say('room:ready', { ready: true }); }
  return r.data;
}
export async function begin(people: Person[], more: Partial<GameConfig> = {}, bots = 0) { await gather(people, more, bots); const s = await people[0]!.say('room:start'); if (!s.ok) throw new Error(s.error); await until(() => people.every((p) => p.updates.length)); }
/** What a person does when it is their move: the same as a computer player would. */
export async function move(p: Person): Promise<boolean> {
  const s = p.state, me = s.players[p.id]!;
  if (s.phase === 'turn' ? s.order[s.turn] !== p.id : s.phase === 'planning' ? !!me.plan : s.phase === 'reacting' ? !me.pending.length : true) return false;
  const v = p.last.v, a: Action = s.phase === 'planning' ? { type: 'plan', to: null, acts: [{ type: 'rest' }, { type: 'exercise' }] } : engine.suggest(s, p.id);
  let r = await p.act(a); if (!r.ok) r = await p.act(me.pending.length ? { type: 'choose', choice: 0 } : { type: 'end' }); if (r.ok) await until(() => p.last.v > v); return r.ok;
}
