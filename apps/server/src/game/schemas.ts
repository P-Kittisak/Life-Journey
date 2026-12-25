import type { Action, GameConfig, Look } from '@lj/engine';
import { CATS, DEFAULT_CONFIG, ROUND_CHOICES } from '@lj/engine';
import { z } from 'zod';
import { content } from '../content/engine.ts';
import { Name } from '../players/players.schema.ts';

const pick = (n: number) => z.number().int().min(0).max(n - 1);
export const LookIn = z.object({ body: z.enum(['a', 'b', 'c']), skin: pick(7), hair: pick(6), hairColor: pick(7), eyes: pick(4), outfit: pick(6), outfitColor: pick(8), extra: pick(4) }) satisfies z.ZodType<Look>;
const oneOf = (list: { id: string }[]) => z.enum(list.map((x) => x.id) as [string, ...string[]]);
export const CharacterIn = z.object({ name: Name.pipe(z.string().max(16)), look: LookIn, role: oneOf(content.roles), background: oneOf(content.backgrounds) });
export type CharacterIn = z.infer<typeof CharacterIn>;

const L = z.enum(['easy', 'normal', 'hard']);
export const ConfigIn = z.object({
  mode: z.enum(['versus', 'coop']), turns: z.enum(['turn', 'simultaneous']), rounds: z.literal(ROUND_CHOICES), money: z.number().int().min(0).max(200_000), startWorld: oneOf(content.worlds),
  events: z.enum(['low', 'normal', 'high']), pvp: z.boolean(), economy: L, worldEvents: z.boolean(), aiLevel: L, planSeconds: z.number().int().min(20).max(300),
}) satisfies z.ZodType<GameConfig>;
export const Max = z.number().int().min(2).max(6), Bots = z.number().int().min(0).max(5);
export const RoomIn = z.object({ character: CharacterIn, config: ConfigIn.default(DEFAULT_CONFIG), open: z.boolean().default(false), max: Max.default(4), bots: Bots.default(0) });
export const SettingsIn = z.object({ config: ConfigIn.optional(), open: z.boolean().optional(), max: Max.optional(), bots: Bots.optional() });
export const Code = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{6}$/);

const id = z.string().min(1).max(60), cat = z.enum(CATS), n = z.number().int().min(-1_000_000_000).max(1_000_000_000), plus = n.min(1), item = <T extends string>(type: T) => ({ type: z.literal(type) });
const bare = ['work', 'freelance', 'resign', 'study', 'rest', 'exercise', 'wash', 'heal', 'child', 'explore', 'mine', 'research', 'ability'] as const;
const things = [
  ...bare.map((t) => z.object(item(t))),
  z.object({ ...item('apply'), posting: id, level: z.number().int().min(0).max(20) }), z.object({ ...item('enroll'), course: id, major: cat.optional() }),
  z.object({ ...item('buy'), item: id }), z.object({ ...item('use'), item: id }), z.object({ ...item('sellRelic'), relic: id }),
  z.object({ ...item('rentHome'), prop: id }), z.object({ ...item('buyHome'), prop: id, mortgage: z.boolean().optional() }), z.object({ ...item('sellHome'), uid: id }), z.object({ ...item('homeMode'), uid: id, mode: z.enum(['live', 'let', 'empty']) }),
  z.object({ ...item('upgradeHome'), uid: id }), z.object({ ...item('furnish'), uid: id, item: id }),
  z.object({ ...item('openBiz'), biz: id }), z.object({ ...item('manage'), uid: id, focus: z.enum(['service', 'promote']) }), z.object({ ...item('staff'), uid: id, n: z.number().int().min(0).max(100) }), z.object({ ...item('growBiz'), uid: id }), z.object({ ...item('sellBiz'), uid: id }),
  z.object({ ...item('trade'), asset: id, qty: n }), z.object({ ...item('save'), amount: n }), z.object({ ...item('borrow'), amount: plus }), z.object({ ...item('repay'), amount: plus }),
  z.object({ ...item('meet'), npc: id }), z.object({ ...item('gift'), npc: id, item: id }), z.object({ ...item('date'), npc: id }), z.object({ ...item('propose'), npc: id }),
  z.object({ ...item('hangout'), player: id }), z.object({ ...item('give'), player: id, amount: plus }), z.object({ ...item('adopt'), pet: id }), z.object({ ...item('care'), pet: z.number().int().min(0).max(20) }),
  z.object({ ...item('supply'), res: z.enum(['oxygen', 'fuel', 'cells']) }), z.object({ ...item('sellRes'), res: z.enum(['data', 'minerals', 'shards']), n: plus }),
  z.object({ ...item('express'), to: id }), z.object({ ...item('travel'), world: id }), z.object({ ...item('card'), card: id, target: id.optional() }),
  z.object({ ...item('challenge'), player: id, on: z.enum(['intelligence', 'social', 'health']) }), z.object({ ...item('fund'), amount: plus }), z.object({ ...item('claim'), quest: id }),
] as const;
type Tagged = z.ZodObject<{ type: z.ZodLiteral<string> }>;
const list = things as unknown as [Tagged, ...Tagged[]];
/** Everything a player may ask for. `away` and `timeout` are missing on purpose: only the server decides those. */
export const ActionIn = z.discriminatedUnion('type', [
  ...list, z.object(item('roll')) as unknown as Tagged, z.object(item('end')) as unknown as Tagged, z.object({ ...item('move'), to: id }) as unknown as Tagged, z.object({ ...item('choose'), choice: z.number().int().min(0).max(9) }) as unknown as Tagged,
  z.object({ ...item('plan'), to: id.nullable(), acts: z.array(z.discriminatedUnion('type', list)).max(20) }) as unknown as Tagged,
]) as unknown as z.ZodType<Action>;
export const ActIn = z.object({ id: z.uuid(), action: ActionIn });

const State = z.any().describe('The game as this player may see it: no dice seed, no coming prices, no cards or plans of others');
export const MemberOut = z.object({ id: z.string(), name: z.string(), look: LookIn, role: z.string(), background: z.string(), ready: z.boolean(), online: z.boolean() });
export const RoomOut = z.object({ code: z.string(), host: z.string(), open: z.boolean(), max: z.number(), bots: z.number(), config: ConfigIn, members: z.array(MemberOut), status: z.enum(['lobby', 'playing', 'over']), gameId: z.string().nullable() });
export type RoomOut = z.infer<typeof RoomOut>;
export const GameOut = z.object({ id: z.uuid(), room: RoomOut, version: z.number(), deadline: z.number().nullable(), state: State.nullable() });
export const StepOut = z.object({ v: z.number(), deadline: z.number().nullable(), state: State, log: z.array(z.any()) });
export const SaveOut = z.object({ id: z.uuid(), round: z.number(), at: z.string() });
