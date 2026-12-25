import { Controller, type DynamicModule, Get, Inject, Module, Res } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Response } from 'express';
import { AuthController } from './auth/auth.controller.ts';
import { AuthService } from './auth/auth.service.ts';
import { ErrorFilter } from './common/errors.ts';
import { Guard } from './common/guard.ts';
import { Public } from './common/http.ts';
import { Metrics } from './common/metrics.ts';
import { Prismas } from './common/prisma.ts';
import { Shared } from './common/shared.ts';
import { CONFIG, type Config } from './config.ts';
import { contentVersion } from './content/seed.ts';
import { WorldsController } from './content/worlds.controller.ts';
import { GameService } from './game/game.service.ts';
import { GamesController } from './game/games.controller.ts';
import { CareersController, EconomyController, InventoryController, Lives, QuestsController } from './game/life.controllers.ts';
import { MatchService } from './game/match.service.ts';
import { Sockets } from './game/sockets.ts';
import { Wire } from './game/wire.ts';
import { PlayersController } from './players/players.controller.ts';

@Public() @SkipThrottle() @ApiExcludeController() @Controller()
class HealthController {
  constructor(@Inject(Prismas) private readonly db: Prismas, @Inject(Shared) private readonly shared: Shared, @Inject(Metrics) private readonly metrics: Metrics) {}
  @Get('health')
  async check(@Res() r: Response) {
    const [database, redis] = await Promise.all([this.db.$queryRaw`SELECT 1`.then(() => true, () => false), this.shared.ok().catch(() => false)]), ok = database && redis;
    r.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'down', database, redis, content: contentVersion });
  }
  @Get('metrics')
  async numbers(@Res() r: Response) { r.type(this.metrics.registry.contentType).send(await this.metrics.registry.metrics()); }
}

@Module({})
export class AppModule {
  static with(config: Config): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ThrottlerModule.forRoot([{ limit: config.RATE_LIMIT, ttl: 60_000 }]),
        JwtModule.register({ global: true, secret: config.JWT_SECRET, signOptions: { expiresIn: '15m', algorithm: 'HS256' }, verifyOptions: { algorithms: ['HS256'] } }),
      ],
      controllers: [HealthController, AuthController, PlayersController, WorldsController, GamesController, CareersController, EconomyController, QuestsController, InventoryController],
      providers: [
        { provide: CONFIG, useValue: config }, Prismas, Shared, Metrics, Wire, AuthService, GameService, MatchService, Sockets, Lives,
        { provide: APP_FILTER, useClass: ErrorFilter },
        // the limit comes first: it also holds for requests that are turned away
        { provide: APP_GUARD, useClass: ThrottlerGuard }, { provide: APP_GUARD, useClass: Guard },
      ],
    };
  }
}
