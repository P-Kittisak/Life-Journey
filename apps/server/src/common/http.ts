import { applyDecorators, Body, createParamDecorator, type ExecutionContext, HttpCode, Param, type PipeTransform, Query, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import { z, type ZodType } from 'zod';
import { Fail } from './errors.ts';

export type Signed = Request & { userId?: string };
export const PUBLIC = 'public';
/** Lets everybody in. Without it a route needs a signed-in player. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(PUBLIC, true);
/** The id of the player who is asking. Routes never take it from the request itself. */
export const Me = createParamDecorator((_: unknown, c: ExecutionContext): string => c.switchToHttp().getRequest<Signed>().userId!);

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const r = schema.safeParse(value); if (r.success) return r.data;
  throw new Fail('invalid', undefined, r.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`));
}
class Checked<T> implements PipeTransform<unknown, T> { constructor(private readonly schema: ZodType<T>) {} transform(v: unknown): T { return parse(this.schema, v ?? {}); } }
/** The body, checked. Anything the schema does not know is dropped. */
export const ZBody = <T>(schema: ZodType<T>): ParameterDecorator => Body(new Checked(schema));
export const ZQuery = <T>(schema: ZodType<T>): ParameterDecorator => Query(new Checked(schema));
export const Id = (name = 'id'): ParameterDecorator => Param(name, new Checked(z.uuid()) as PipeTransform);

const json = (s: ZodType, io: 'input' | 'output') => { const { $schema: _s, ...rest } = z.toJSONSchema(s, { io, unrepresentable: 'any', target: 'openapi-3.0' }) as Record<string, unknown>; return rest; };
/** Everything the API description needs about a route, from the same schemas that check it. */
export function Route(summary: string, o: { body?: ZodType; query?: ZodType; reply?: ZodType; status?: number; open?: boolean } = {}) {
  const status = o.status ?? 200, list: (MethodDecorator & ClassDecorator)[] = [HttpCode(status) as never, ApiOperation({ summary }) as never];
  if (o.body) list.push(ApiBody({ schema: json(o.body, 'input') }) as never);
  if (o.query) { const q = json(o.query, 'input') as { properties?: Record<string, object>; required?: string[] }; for (const [name, schema] of Object.entries(q.properties ?? {})) list.push(ApiQuery({ name, schema, required: !!q.required?.includes(name) }) as never); }
  list.push(ApiResponse({ status, description: 'Done', ...(o.reply && { schema: json(o.reply, 'output') }) }) as never);
  if (o.open) list.push(Public() as never); else list.push(ApiBearerAuth() as never, ApiResponse({ status: 401, description: '{"error":"signin"}' }) as never);
  return applyDecorators(...list);
}
