import { z } from 'zod';

/** A name as others see it: no control characters, no invisible tricks, no line breaks. */
export const Name = z.string().transform((s) => s.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()).pipe(z.string().min(1).max(24));
export const Lang = z.enum(['th', 'en']);
export const UserReply = z.object({ id: z.uuid(), name: z.string(), email: z.string().nullable(), guest: z.boolean(), lang: Lang, games: z.number(), wins: z.number(), best: z.number() });
export type UserReply = z.infer<typeof UserReply>;
export const PublicPlayer = z.object({ id: z.uuid(), name: z.string(), best: z.number(), wins: z.number(), games: z.number() });
