import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const MAX_SESSION_SECONDS = 12 * 3600;

export const reportSessionsSchema = z
  .object({
    sessions: z
      .array(
        z
          .object({
            id: z.string().min(1).max(40),
            accountUuid: z.string().min(1).max(36),
            accountName: z.string().regex(/^[A-Za-z0-9_]{3,16}$/),
            accountKind: z.enum(['microsoft', 'offline', 'manual']),
            instance: z.string().min(1).max(80),
            startedAt: z.string().datetime(),
            seconds: z.number().int().min(1).max(MAX_SESSION_SECONDS),
          })
          .strict(),
      )
      .min(1)
      .max(50),
  })
  .strict();
export type ReportSessionsInput = z.infer<typeof reportSessionsSchema>;

export const listSessionsSchema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30) }).strict();
export type ListSessionsInput = z.infer<typeof listSessionsSchema>;

/** Swagger shapes (runtime validation is the zod schemas above). */
export class ReportSessionsDto {
  @ApiProperty({ type: 'array', items: { type: 'object' }, description: '{id, accountUuid, accountName, accountKind, instance, startedAt, seconds}. Idempotent by id.' })
  sessions!: ReportSessionsInput['sessions'];
}

export class ListSessionsDto {
  @ApiProperty({ required: false, default: 30 })
  limit?: number;
}
