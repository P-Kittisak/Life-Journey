import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Fail } from './errors.ts';
import { PUBLIC, type Signed } from './http.ts';

/**
 * Only signed-in players get past, except on open routes. Requests that change something also need the header the web app
 * sends: a page on another site cannot add it without being allowed to, so it cannot act in a player's name.
 */
@Injectable()
export class Guard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly reflector: Reflector) {}
  async canActivate(c: ExecutionContext): Promise<boolean> {
    const q = c.switchToHttp().getRequest<Signed>();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method) && q.headers['x-life-journey'] !== '1') throw new Fail('forbidden');
    const [scheme, token] = (q.headers.authorization ?? '').split(' ');
    if (scheme === 'Bearer' && token) q.userId = await this.who(token);
    if (!q.userId && !this.reflector.getAllAndOverride<boolean>(PUBLIC, [c.getHandler(), c.getClass()])) throw new Fail('signin');
    return true;
  }
  private async who(token: string) { try { return (await this.jwt.verifyAsync<{ sub: string }>(token)).sub; } catch { return undefined; } }
}
