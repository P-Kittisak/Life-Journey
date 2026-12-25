import { Inject, Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { type Prisma, PrismaClient } from '@prisma/client';
import { CONFIG, type Config } from '../config.ts';

export type Db = Prisma.TransactionClient;
@Injectable()
export class Prismas extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
  constructor(@Inject(CONFIG) config: Config) { super({ datasourceUrl: config.DATABASE_URL, transactionOptions: { maxWait: 5000, timeout: 15_000 } }); }
  async onModuleInit() { await this.$connect(); }
  async onApplicationShutdown() { await this.$disconnect(); }
}
