import { Injectable, type OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Fail } from '../common/errors.ts';
import { type Db, Prismas } from '../common/prisma.ts';
import type { UserReply } from '../players/players.schema.ts';
import { hashPassword, verifyPassword } from './passwords.ts';

export interface Session { accessToken: string; refreshToken: string; user: UserReply }
const DAYS = 60;
/** Two requests that cross on the way are no theft. */
const CROSSING_MS = 30_000;
const digest = (t: string) => createHash('sha256').update(t).digest('hex');
const withProfile = { profile: true, settings: true } satisfies Prisma.UserInclude;
type Full = Prisma.UserGetPayload<{ include: typeof withProfile }>;
export const toUser = (u: Full): UserReply => ({ id: u.id, name: u.profile?.name ?? '', email: u.email, guest: u.guest, lang: u.settings?.lang === 'en' ? 'en' : 'th', games: u.profile?.games ?? 0, wins: u.profile?.wins ?? 0, best: u.profile?.best ?? 0 });

@Injectable()
export class AuthService implements OnModuleInit {
  /** Compared against when nobody has the address, so that the answer takes as long as a real one. */
  private nobody = '';
  constructor(private readonly db: Prismas, private readonly jwt: JwtService) {}
  async onModuleInit() { this.nobody = await hashPassword(randomBytes(16).toString('hex')); }

  /** A guest who registers keeps the record made so far. */
  async register(b: { email: string; password: string; name: string; lang: string }, guestId?: string): Promise<Session> {
    const passwordHash = await hashPassword(b.password);
    try {
      return await this.db.$transaction(async (db) => {
        const guest = guestId ? await db.user.findFirst({ where: { id: guestId, guest: true } }) : null;
        const u = guest
          ? await db.user.update({ where: { id: guest.id }, data: { email: b.email, passwordHash, guest: false, profile: { update: { name: b.name } }, settings: { update: { lang: b.lang } } }, include: withProfile })
          : await db.user.create({ data: { email: b.email, passwordHash, profile: { create: { name: b.name } }, settings: { create: { lang: b.lang } } }, include: withProfile });
        return this.open(db, u, randomUUID());
      });
    } catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw new Fail('taken'); throw e; }
  }
  async guest(b: { name: string; lang: string }): Promise<Session> {
    return this.db.$transaction(async (db) => this.open(db, await db.user.create({ data: { guest: true, profile: { create: { name: b.name } }, settings: { create: { lang: b.lang } } }, include: withProfile }), randomUUID()));
  }
  async login(email: string, password: string): Promise<Session> {
    const u = await this.db.user.findUnique({ where: { email }, include: withProfile }), right = await verifyPassword(password, u?.passwordHash ?? this.nobody);
    if (!u || !right) throw new Fail('credentials');
    return this.db.$transaction(async (db) => { await db.refreshToken.deleteMany({ where: { userId: u.id, expiresAt: { lt: new Date() } } }); return this.open(db, u, randomUUID()); });
  }
  /** A refresh token works once. A used one that turns up later was copied, so its whole chain ends, for both sides. */
  async refresh(token: string): Promise<Session> {
    const now = new Date(), old = await this.db.refreshToken.findUnique({ where: { tokenHash: digest(token) }, include: { user: { include: withProfile } } });
    if (!old || old.expiresAt < now) throw new Fail('signin');
    const { count } = await this.db.refreshToken.updateMany({ where: { id: old.id, usedAt: null }, data: { usedAt: now } });
    if (!count) {
      const again = await this.db.refreshToken.findUnique({ where: { id: old.id } });
      if (!again || now.getTime() - (again.usedAt?.getTime() ?? 0) > CROSSING_MS) { await this.db.refreshToken.deleteMany({ where: { family: old.family } }); throw new Fail('signin'); }
    }
    return this.db.$transaction((db) => this.open(db, old.user, old.family));
  }
  async logout(token: string) { const t = await this.db.refreshToken.findUnique({ where: { tokenHash: digest(token) } }); if (t) await this.db.refreshToken.deleteMany({ where: { family: t.family } }); }

  private async open(db: Db, u: Full, family: string): Promise<Session> {
    const refreshToken = randomBytes(32).toString('base64url');
    await db.refreshToken.create({ data: { userId: u.id, family, tokenHash: digest(refreshToken), expiresAt: new Date(Date.now() + DAYS * 86_400_000) } });
    await db.user.update({ where: { id: u.id }, data: { lastSeenAt: new Date() } });
    return { accessToken: await this.jwt.signAsync({ sub: u.id }), refreshToken, user: toUser(u) };
  }
}
