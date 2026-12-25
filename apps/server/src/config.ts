import { z } from 'zod';

const flag = z.enum(['true', 'false', '1', '0', '']).transform((v) => v === 'true' || v === '1');
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'needs at least 32 random characters'),
  /** Web addresses that may call this server from a browser, separated by commas. The address the server itself is reached at needs no entry. */
  WEB_ORIGINS: z.string().default('').transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
  PORT: z.coerce.number().int().min(0).max(65535).default(3400),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  /** Empty: one server that keeps queues in memory. Set: several servers can share the work. */
  REDIS_URL: z.string().default(''),
  /** Cookies only over HTTPS. Turn off only for testing without HTTPS. */
  COOKIE_SECURE: flag.default(true),
  /** `none` is needed when the web app lives on another site than the server. */
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),
  API_DOCS: flag.default(true),
  MATCH_WAIT_MS: z.coerce.number().int().min(0).default(20_000),
  AWAY_AFTER_MS: z.coerce.number().int().min(0).default(10_000),
  /** Overrides how long a turn may take. For tests. */
  TURN_MS: z.coerce.number().int().min(100).optional(),
  RATE_LIMIT: z.coerce.number().int().min(1).default(240),
  AUTH_RATE_LIMIT: z.coerce.number().int().min(1).default(20),
});
export type Config = z.infer<typeof schema>;
export const CONFIG = Symbol('config');

/** Reads the environment once, at the start, and says everything that is wrong with it. */
export function readConfig(env: NodeJS.ProcessEnv): Config {
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  throw new Error(`The configuration is not usable:\n${result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
}
