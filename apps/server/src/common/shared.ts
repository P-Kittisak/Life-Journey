import { Inject, Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { Redis } from 'ioredis';
import { CONFIG, type Config } from '../config.ts';

/** The few things that several servers have to agree on. With Redis they do; without it there is only this one server. */
@Injectable()
export class Shared implements OnApplicationShutdown {
  readonly redis: Redis | null;
  private readonly hashes = new Map<string, Map<string, string>>();
  constructor(@Inject(CONFIG) config: Config) { this.redis = config.REDIS_URL ? new Redis(config.REDIS_URL, { maxRetriesPerRequest: 3 }) : null; }
  onApplicationShutdown() { this.redis?.disconnect(); }

  private hash(name: string) { let h = this.hashes.get(name); if (!h) this.hashes.set(name, (h = new Map())); return h; }
  async put(name: string, key: string, value: string) { if (this.redis) await this.redis.hset(`lj:${name}`, key, value); else this.hash(name).set(key, value); }
  async all(name: string): Promise<Record<string, string>> { return this.redis ? this.redis.hgetall(`lj:${name}`) : Object.fromEntries(this.hash(name)); }
  /** Takes an entry away. Only one asker gets `true`, however many servers try. */
  async take(name: string, key: string): Promise<boolean> { return this.redis ? (await this.redis.hdel(`lj:${name}`, key)) === 1 : this.hash(name).delete(key); }
  /** One server at a time may do a chore. */
  async turn(name: string, ms: number): Promise<boolean> { return this.redis ? (await this.redis.set(`lj:turn:${name}`, '1', 'PX', ms, 'NX')) === 'OK' : true; }
  async ok(): Promise<boolean> { return this.redis ? (await this.redis.ping()) === 'PONG' : true; }
}
