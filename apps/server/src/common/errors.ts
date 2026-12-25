import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';

const STATUS: Record<string, number> = { signin: 401, credentials: 401, forbidden: 403, notHost: 403, notFound: 404, noRoom: 404, taken: 409, roomFull: 409, started: 409, notReady: 409, tooFew: 409, inRoom: 409, busy: 429, invalid: 400 };
export type Params = Record<string, string | number>;
/** A refusal with a name the web app has a text for. Reasons of the rules start with `why.`. */
export class Fail extends HttpException {
  readonly key: string;
  readonly params: Params | undefined;
  constructor(key: string, params?: Params, issues?: string[]) {
    super({ error: key, ...(params && { params }), ...(issues && { issues }) }, STATUS[key] ?? 409); this.key = key; this.params = params;
  }
}
const log = new Logger('Error');
/** What a stranger may know about a failure. Everything else goes to the log. */
export function explain(e: unknown): { status: number; body: { error: string; params?: Params } } {
  if (e instanceof HttpException) {
    const status = e.getStatus(), body = e.getResponse();
    if (typeof body === 'object' && 'error' in body && e instanceof Fail) return { status, body: body as { error: string } };
    return { status, body: { error: status === 429 ? 'busy' : status === 404 ? 'notFound' : status === 401 ? 'signin' : status === 403 ? 'forbidden' : status < 500 ? 'invalid' : 'unknown' } };
  }
  const code = (e as { code?: string } | null)?.code, type = (e as { type?: string } | null)?.type, status = (e as { status?: number } | null)?.status;
  // broken or oversized bodies come from the body parser
  if (type?.startsWith('entity.') && status) return { status, body: { error: 'invalid' } };
  // an account that was deleted while its access token still worked
  if (code === 'P2003') return { status: 401, body: { error: 'signin' } };
  log.error(e instanceof Error ? e.stack ?? e.message : String(e));
  const down = e instanceof Error && e.name.startsWith('PrismaClient') && ['P1001', 'P1002', 'P1008', 'P1017', 'P2024', 'P2028'].includes(code ?? '');
  return { status: down ? 503 : 500, body: { error: 'unknown' } };
}
@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(e: unknown, host: ArgumentsHost) { const { status, body } = explain(e), r = host.switchToHttp().getResponse<Response>(); if (!r.headersSent) r.status(status).json(body); }
}
