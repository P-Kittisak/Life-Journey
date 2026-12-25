import { Controller, Inject, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { Fail } from '../common/errors.ts';
import { Me, Route, ZBody } from '../common/http.ts';
import { CONFIG, type Config } from '../config.ts';
import { Lang, Name, UserReply } from '../players/players.schema.ts';
import { AuthService, type Session } from './auth.service.ts';

const Email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const Register = z.object({ email: Email, password: z.string().min(8).max(128), name: Name, lang: Lang.default('th') });
const Login = z.object({ email: Email, password: z.string().min(1).max(128) });
const Guest = z.object({ name: Name, lang: Lang.default('th') });
const Reply = z.object({ accessToken: z.string(), user: UserReply });
type Reply = z.infer<typeof Reply>;
const COOKIE = 'lj_refresh';
// guessing passwords must be slow
const slow = Throttle({ default: { limit: () => Number(process.env.AUTH_RATE_LIMIT ?? 20), ttl: 60_000 } });

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;
  constructor(@Inject(AuthService) private readonly auth: AuthService, @Inject(CONFIG) c: Config) { this.cookie = { httpOnly: true, secure: c.COOKIE_SECURE, sameSite: c.COOKIE_SAMESITE, path: '/api/v1/auth' }; }
  /** The long-lived token goes into a cookie that scripts cannot read. */
  private give(r: Response, s: Session): Reply { r.cookie(COOKIE, s.refreshToken, { ...this.cookie, maxAge: 60 * 86_400_000 }); return { accessToken: s.accessToken, user: s.user }; }
  private token(q: Request): string { const t: unknown = (q.cookies as Record<string, unknown> | undefined)?.[COOKIE]; if (typeof t !== 'string' || t.length > 200) throw new Fail('signin'); return t; }

  @slow @Post('register') @Route('Open an account. A signed-in guest keeps the record.', { body: Register, reply: Reply, status: 201, open: true })
  async register(@ZBody(Register) b: z.infer<typeof Register>, @Me() me: string | undefined, @Res({ passthrough: true }) r: Response) { return this.give(r, await this.auth.register(b, me)); }
  @slow @Post('guest') @Route('Play without an account', { body: Guest, reply: Reply, status: 201, open: true })
  async guest(@ZBody(Guest) b: z.infer<typeof Guest>, @Res({ passthrough: true }) r: Response) { return this.give(r, await this.auth.guest(b)); }
  @slow @Post('login') @Route('Sign in', { body: Login, reply: Reply, open: true })
  async login(@ZBody(Login) b: z.infer<typeof Login>, @Res({ passthrough: true }) r: Response) { return this.give(r, await this.auth.login(b.email, b.password)); }
  @Post('refresh') @Route('A new access token, by the cookie from signing in', { reply: Reply, open: true })
  async refresh(@Req() q: Request, @Res({ passthrough: true }) r: Response) { try { return this.give(r, await this.auth.refresh(this.token(q))); } catch (e) { r.clearCookie(COOKIE, this.cookie); throw e; } }
  @Post('logout') @Route('Sign out on this device', { status: 204, open: true })
  async logout(@Req() q: Request, @Res({ passthrough: true }) r: Response) { const t: unknown = (q.cookies as Record<string, unknown> | undefined)?.[COOKIE]; if (typeof t === 'string') await this.auth.logout(t); r.clearCookie(COOKIE, this.cookie); }
}
