import 'reflect-metadata';
import { ConsoleLogger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookies from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import type { Server } from 'node:http';
import { AppModule } from './app.module.ts';
import { Metrics } from './common/metrics.ts';
import { Prismas } from './common/prisma.ts';
import type { Config } from './config.ts';
import { seed } from './content/seed.ts';
import { Sockets } from './game/sockets.ts';

export async function createServer(config: Config, quiet = false): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.with(config), { logger: quiet ? false : new ConsoleLogger({ json: process.env.NODE_ENV === 'production', logLevels: ['fatal', 'error', 'warn', 'log'] }) });
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookies());
  app.useBodyParser('json', { limit: '64kb' });
  app.enableCors({ origin: config.WEB_ORIGINS, credentials: true, methods: ['GET', 'POST', 'PATCH'], allowedHeaders: ['content-type', 'authorization', 'x-life-journey'], maxAge: 86_400 });
  const { http } = app.get(Metrics);
  app.use((q: Request, r: Response, next: NextFunction) => { const t = http.startTimer(); r.on('finish', () => t({ method: q.method, status: r.statusCode })); next(); });
  app.setGlobalPrefix('api/v1', { exclude: ['metrics'] });
  if (config.API_DOCS) SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('LIFE JOURNEY').setVersion('1').setDescription('Requests that change something need the header `X-Life-Journey: 1`. Errors are `{"error": key}`.').addBearerAuth().build()));
  app.enableShutdownHooks();
  await app.init();
  await seed(app.get(Prismas));
  app.get(Sockets).attach(app.getHttpServer() as Server);
  return app;
}
