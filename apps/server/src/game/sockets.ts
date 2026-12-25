import { Inject, Injectable, Logger, type BeforeApplicationShutdown } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createAdapter } from '@socket.io/redis-adapter';
import type { Server as Http } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { z, type ZodType } from 'zod';
import { explain, Fail } from '../common/errors.ts';
import { parse } from '../common/http.ts';
import { Metrics } from '../common/metrics.ts';
import { Shared } from '../common/shared.ts';
import { CONFIG, type Config } from '../config.ts';
import { GameService } from './game.service.ts';
import { MatchService } from './match.service.ts';
import { ActionIn, CharacterIn, Code, RoomIn, SettingsIn } from './schemas.ts';
import { Wire } from './wire.ts';

type Handler = (me: string, body: unknown, socket: Socket) => Promise<unknown>;
const none = z.unknown(), on = <T>(schema: ZodType<T>, f: (me: string, b: T, s: Socket) => Promise<unknown>): Handler => async (me, body, s) => f(me, parse(schema, body ?? {}), s);

/** The live side. Every message is checked like a request, and answered with `{ok, data}` or `{ok, error}`. */
@Injectable()
export class Sockets implements BeforeApplicationShutdown {
  private readonly log = new Logger('Sockets');
  private readonly gone = new Set<NodeJS.Timeout>();
  constructor(@Inject(JwtService) private readonly jwt: JwtService, @Inject(GameService) private readonly games: GameService, @Inject(MatchService) private readonly match: MatchService, @Inject(Wire) private readonly wire: Wire, @Inject(Shared) private readonly shared: Shared, @Inject(Metrics) private readonly metrics: Metrics, @Inject(CONFIG) private readonly config: Config) {}

  private readonly handlers: Record<string, Handler> = {
    'session:hello': on(none, async (me) => { await this.games.away(me, false); return { room: await this.games.current(me), now: Date.now() }; }),
    'game:resync': on(z.object({ gameId: z.uuid() }), async (me, b, s) => { const { step } = await this.games.view(me, b.gameId); if (step) s.emit('game:resynced', step); }),
    'room:create': on(RoomIn, async (me, b) => { await this.match.cancel(me); return this.games.roomOf(await this.games.create(me, b)); }),
    'room:join': on(z.object({ code: Code.catch(''), character: CharacterIn }), async (me, b) => { await this.match.cancel(me); return this.games.join(me, await this.games.byCode(b.code), b.character, true); }),
    'room:leave': on(none, (me) => this.games.leave(me)),
    'room:ready': on(z.object({ ready: z.boolean() }), (me, b) => this.games.ready(me, b.ready)),
    'room:character': on(z.object({ character: CharacterIn }), (me, b) => this.games.character(me, b.character)),
    'room:settings': on(SettingsIn, (me, b) => this.games.settings(me, b)),
    'room:kick': on(z.object({ id: z.uuid() }), (me, b) => this.games.kick(me, b.id)),
    'room:start': on(none, (me) => this.games.start(me)),
    'match:find': on(z.object({ character: CharacterIn }), (me, b) => this.match.find(me, b.character)),
    'match:cancel': on(none, (me) => this.match.cancel(me)),
    'game:action_submitted': on(z.object({ id: z.uuid(), gameId: z.uuid(), action: ActionIn }), async (me, b) => { await this.games.act(me, b.gameId, b.id, b.action); return null; }),
  };

  attach(http: Http) {
    const io = new Server(http, { path: '/socket.io', cors: { origin: this.config.WEB_ORIGINS, credentials: true }, maxHttpBufferSize: 64_000, pingInterval: 10_000, pingTimeout: 8_000, perMessageDeflate: { threshold: 1024 },
      // browsers name the page they come from: other sites are turned away before anything happens
      allowRequest: (q, done) => { const o = q.headers.origin; let ok = !o || this.config.WEB_ORIGINS.includes(o); try { ok ||= new URL(o!).host === (q.headers['x-forwarded-host'] ?? q.headers.host); } catch { /* not an address */ } done(null, ok); } });
    if (this.shared.redis) io.adapter(createAdapter(this.shared.redis.duplicate(), this.shared.redis.duplicate()));
    io.use((s, next) => { this.jwt.verifyAsync<{ sub: string }>(String((s.handshake.auth as { token?: unknown }).token ?? '')).then((t) => { (s.data as { me: string }).me = t.sub; next(); }, () => next(new Error('unauthorized'))); });
    io.on('connection', (s) => this.welcome(s));
    this.wire.io = io;
  }
  private welcome(s: Socket) {
    const { me } = s.data as { me: string }; let left = 40, last = Date.now();
    void s.join(`user:${me}`); this.metrics.sockets.inc();
    s.onAny((event: string, ...args: unknown[]) => {
      const ack = args.at(-1), answer = (r: unknown) => { if (typeof ack === 'function') (ack as (r: unknown) => void)(r); }, f = Object.hasOwn(this.handlers, event) ? this.handlers[event] : undefined;
      // forty at once, then ten a second
      const now = Date.now(); left = Math.min(40, left + ((now - last) / 1000) * 10); last = now; if (left < 1) return answer({ ok: false, error: 'busy' }); left--;
      if (!f) return answer({ ok: false, error: 'invalid' });
      f(me, typeof args[0] === 'function' ? {} : args[0], s).then((data) => answer({ ok: true, data: data ?? null }), (e: unknown) => answer({ ok: false, ...(e instanceof Fail ? { error: e.key, ...(e.params && { params: e.params }) } : explain(e).body) }));
    });
    s.on('disconnect', () => {
      this.metrics.sockets.dec();
      // a reload or a tunnel is not worth a word
      const timer = setTimeout(() => { this.gone.delete(timer); void this.left(me).catch((e: unknown) => this.log.error(e)); }, this.config.AWAY_AFTER_MS); this.gone.add(timer);
    });
  }
  private async left(me: string) { if (await this.wire.online(me)) return; await this.match.cancel(me); await this.games.away(me, true); }
  /** Before the web server closes: it waits for open connections. The players' browsers connect again by themselves. */
  async beforeApplicationShutdown() { for (const t of this.gone) clearTimeout(t); await this.wire.io?.close(); }
}
