import { Inject, Injectable, Logger, type OnApplicationBootstrap, type BeforeApplicationShutdown } from '@nestjs/common';
import { Fail } from '../common/errors.ts';
import { Shared } from '../common/shared.ts';
import { CONFIG, type Config } from '../config.ts';
import { GameService } from './game.service.ts';
import type { CharacterIn } from './schemas.ts';
import { Wire } from './wire.ts';

const SIZE = 4, QUEUE = 'queue';
interface Entry { userId: string; at: number; character: CharacterIn }
/** Quick matches, and the clock that keeps all games moving. */
@Injectable()
export class MatchService implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly log = new Logger('Match');
  private timer: NodeJS.Timeout | undefined;
  private busy: Promise<void> | null = null;
  private told = 0; private tidied = 0;
  constructor(@Inject(Shared) private readonly shared: Shared, @Inject(GameService) private readonly games: GameService, @Inject(Wire) private readonly wire: Wire, @Inject(CONFIG) private readonly config: Config) {}
  onApplicationBootstrap() { this.timer = setInterval(() => { this.busy ??= this.tick().catch((e: unknown) => this.log.error(e)).finally(() => { this.busy = null; }); }, Math.min(1000, this.config.TURN_MS ?? 1000)); }
  async beforeApplicationShutdown() { clearInterval(this.timer); await this.busy; }

  async find(userId: string, character: CharacterIn) { if (await this.games.active(userId)) throw new Fail('inRoom'); await this.shared.put(QUEUE, userId, JSON.stringify({ userId, at: Date.now(), character } satisfies Entry)); await this.tell(await this.queue()); }
  async cancel(userId: string) { if (await this.shared.take(QUEUE, userId)) await this.tell(await this.queue()); }
  private async queue() { return Object.values(await this.shared.all(QUEUE)).map((v) => JSON.parse(v) as Entry).sort((a, b) => a.at - b.at); }
  private async tell(q: Entry[]) { this.told = q.length; for (const e of q) this.wire.send(e.userId, 'match:waiting', q.length); }

  private async tick() {
    await this.games.overdue();
    if (Date.now() - this.tidied > 3_600_000) { this.tidied = Date.now(); if (await this.shared.turn('tidy', 3_000_000)) await this.games.tidy(); }
    let q = await this.queue(); if (!q.length || !(await this.shared.turn('match', 900))) return;
    for (const e of q) if (!(await this.wire.online(e.userId))) await this.shared.take(QUEUE, e.userId);
    q = await this.queue();
    while (q.length >= SIZE || (q.length && Date.now() - q[0]!.at >= this.config.MATCH_WAIT_MS)) {
      const group: Entry[] = []; for (const e of q.splice(0, SIZE)) if (await this.shared.take(QUEUE, e.userId)) group.push(e);
      if (group.length) await this.games.match(group, SIZE).catch((e: unknown) => this.log.error(e));
    }
    if (q.length !== this.told) await this.tell(q);
  }
}
