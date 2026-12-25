import { Controller, Get, Inject, Patch } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { toUser } from '../auth/auth.service.ts';
import { Fail } from '../common/errors.ts';
import { Id, Me, Route, ZBody } from '../common/http.ts';
import { Prismas } from '../common/prisma.ts';
import { Lang, Name, PublicPlayer, UserReply } from './players.schema.ts';

const Change = z.object({ name: Name.optional(), lang: Lang.optional() });
const Ranks = z.object({ players: z.array(PublicPlayer) });
@ApiTags('players')
@Controller('players')
export class PlayersController {
  constructor(@Inject(Prismas) private readonly db: Prismas) {}
  @Get() @Route('The best lives so far', { reply: Ranks, open: true })
  async ranks(): Promise<z.infer<typeof Ranks>> {
    const list = await this.db.userProfile.findMany({ where: { games: { gt: 0 } }, orderBy: [{ best: 'desc' }, { wins: 'desc' }, { userId: 'asc' }], take: 50 });
    return { players: list.map((p) => ({ id: p.userId, name: p.name, best: p.best, wins: p.wins, games: p.games })) };
  }
  @Get('me') @Route('My account', { reply: UserReply })
  async me(@Me() me: string): Promise<UserReply> { const u = await this.db.user.findUnique({ where: { id: me }, include: { profile: true, settings: true } }); if (!u) throw new Fail('signin'); return toUser(u); }
  @Patch('me') @Route('Change my name or language', { body: Change, reply: UserReply })
  async change(@Me() me: string, @ZBody(Change) b: z.infer<typeof Change>): Promise<UserReply> {
    if (b.name) await this.db.userProfile.update({ where: { userId: me }, data: { name: b.name } });
    if (b.lang) await this.db.userSettings.update({ where: { userId: me }, data: { lang: b.lang } });
    return this.me(me);
  }
  @Get(':id') @Route('What everybody may see of a player', { reply: PublicPlayer, open: true })
  async one(@Id() id: string): Promise<z.infer<typeof PublicPlayer>> { const p = await this.db.userProfile.findUnique({ where: { userId: id } }); if (!p) throw new Fail('notFound'); return { id, name: p.name, best: p.best, wins: p.wins, games: p.games }; }
}
