import { Controller, Get, Inject, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { Fail } from '../common/errors.ts';
import { Route, ZQuery } from '../common/http.ts';
import { Prismas } from '../common/prisma.ts';
import { Lang } from '../players/players.schema.ts';

const Q = z.object({ lang: Lang.default('en') });
const World = z.object({ id: z.string(), name: z.string(), description: z.string(), currency: z.object({ code: z.string(), symbol: z.string(), rate: z.number() }), cost: z.number(), wage: z.number(), tax: z.number(), ticket: z.number(), unlock: z.object({ text: z.string(), rule: z.any() }).nullable() });
const Location = z.object({ id: z.string(), name: z.string(), description: z.string(), x: z.number(), z: z.number(), facilities: z.array(z.string()) });
const Worlds = z.object({ worlds: z.array(World) }), Locations = z.object({ locations: z.array(Location) });
const parts = { economy: { include: { currency: true } }, unlock: true } satisfies Prisma.WorldInclude;
type Row = Prisma.WorldGetPayload<{ include: typeof parts }>;

@ApiTags('worlds')
@Controller('worlds')
export class WorldsController {
  constructor(@Inject(Prismas) private readonly db: Prismas) {}
  private async texts(lang: string, keys: string[]) { const l = await this.db.translation.findMany({ where: { lang, key: { in: keys } } }), m = new Map(l.map((t) => [t.key, t.value])); return (k: string) => m.get(k) ?? k; }
  private async out(rows: Row[], lang: string): Promise<z.infer<typeof World>[]> {
    const t = await this.texts(lang, rows.flatMap((w) => [w.nameKey, w.descKey, w.unlock?.textKey ?? w.nameKey]));
    return rows.map((w) => { const e = w.economy!; return { id: w.key, name: t(w.nameKey), description: t(w.descKey), currency: { code: e.currency.code, symbol: e.currency.symbol, rate: e.currency.rate }, cost: e.cost, wage: e.wage, tax: e.tax, ticket: e.ticket, unlock: w.unlock && { text: t(w.unlock.textKey), rule: w.unlock.rule } }; });
  }
  @Get() @Route('The five worlds', { query: Q, reply: Worlds, open: true })
  async all(@ZQuery(Q) q: z.infer<typeof Q>) { return { worlds: await this.out(await this.db.world.findMany({ include: parts, orderBy: { position: 'asc' } }), q.lang) }; }
  @Get(':id') @Route('One world', { query: Q, reply: World, open: true })
  async one(@Param('id') key: string, @ZQuery(Q) q: z.infer<typeof Q>) { const w = await this.db.world.findUnique({ where: { key }, include: parts }); if (!w) throw new Fail('notFound'); return (await this.out([w], q.lang))[0]!; }
  @Get(':id/locations') @Route('The places of a world. Hidden ones have to be found in the game.', { query: Q, reply: Locations, open: true })
  async locations(@Param('id') key: string, @ZQuery(Q) q: z.infer<typeof Q>): Promise<z.infer<typeof Locations>> {
    const w = await this.db.world.findUnique({ where: { key }, include: { locations: { where: { hidden: false }, orderBy: { key: 'asc' } } } }); if (!w) throw new Fail('notFound');
    const t = await this.texts(q.lang, w.locations.flatMap((l) => [l.nameKey, l.descKey])); return { locations: w.locations.map((l) => ({ id: l.key, name: t(l.nameKey), description: t(l.descKey), x: l.x, z: l.z, facilities: l.facilities })) };
  }
}
