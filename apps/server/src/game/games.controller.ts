import { DEFAULT_CONFIG } from '@lj/engine';
import { Controller, Get, Inject, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Fail } from '../common/errors.ts';
import { Id, Me, Route, ZBody } from '../common/http.ts';
import { GameService } from './game.service.ts';
import { ActIn, CharacterIn, Code, GameOut, RoomIn, RoomOut, SaveOut, StepOut } from './schemas.ts';

const JoinIn = z.object({ character: CharacterIn, code: Code.optional() }), LoadIn = z.object({ saveId: z.uuid() });
const Rooms = z.object({ rooms: z.array(RoomOut.extend({ id: z.uuid() })) }), Saves = z.object({ saves: z.array(SaveOut) });
@ApiTags('games')
@Controller('games')
export class GamesController {
  constructor(@Inject(GameService) private readonly games: GameService) {}
  private async out(me: string, id: string): Promise<z.infer<typeof GameOut>> { const { g, step } = await this.games.view(me, id); return { id, room: await this.games.room(g), version: g.version, deadline: g.deadline?.getTime() ?? null, state: step?.state ?? null }; }

  @Get() @Route('Open rooms that anybody may join', { reply: Rooms })
  async list() { return { rooms: await this.games.list() }; }
  @Post() @Route('Open a room for a new game', { body: RoomIn, reply: GameOut, status: 201 })
  async create(@Me() me: string, @ZBody(RoomIn) b: z.infer<typeof RoomIn>) { return this.out(me, await this.games.create(me, { ...b, config: b.config ?? DEFAULT_CONFIG })); }
  @Get(':id') @Route('A game as I may see it', { reply: GameOut })
  one(@Me() me: string, @Id() id: string) { return this.out(me, id); }
  @Post(':id/join') @Route('Take a seat. Private rooms need the code.', { body: JoinIn, reply: GameOut })
  async join(@Me() me: string, @Id() id: string, @ZBody(JoinIn) b: z.infer<typeof JoinIn>) { if (b.code && (await this.games.byCode(b.code)) !== id) throw new Fail('noRoom'); await this.games.join(me, id, b.character, !!b.code); return this.out(me, id); }
  @Post(':id/ready') @Route('Say that I am ready, or not', { body: z.object({ ready: z.boolean() }), status: 204 })
  async ready(@Me() me: string, @Id() id: string, @ZBody(z.object({ ready: z.boolean() })) b: { ready: boolean }) { if ((await this.games.active(me)) !== id) throw new Fail('forbidden'); await this.games.ready(me, b.ready); }
  @Post(':id/start') @Route('Start the game (host)', { reply: GameOut })
  async start(@Me() me: string, @Id() id: string) { await this.games.start(me, id); return this.out(me, id); }
  @Post(':id/actions') @Route('Do something. The id is made by the caller; sending the same one again changes nothing.', { body: ActIn, reply: StepOut })
  act(@Me() me: string, @Id() id: string, @ZBody(ActIn) b: z.infer<typeof ActIn>) { return this.games.act(me, id, b.id, b.action); }
  @Post(':id/save') @Route('Keep a snapshot (the last five are kept)', { reply: SaveOut, status: 201 })
  save(@Me() me: string, @Id() id: string) { return this.games.save(me, id); }
  @Get(':id/saves') @Route('My snapshots of this game', { reply: Saves })
  async saves(@Me() me: string, @Id() id: string) { return { saves: await this.games.saves(me, id) }; }
  @Post(':id/load') @Route('Go back to a snapshot (host of a private game)', { body: LoadIn, reply: StepOut })
  load(@Me() me: string, @Id() id: string, @ZBody(LoadIn) b: z.infer<typeof LoadIn>) { return this.games.load(me, id, b.saveId); }
  @Post(':id/leave') @Route('Leave for good', { status: 204 })
  leave(@Me() me: string, @Id() id: string) { return this.games.leave(me, id); }
}
