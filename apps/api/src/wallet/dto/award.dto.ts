import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

/** Same ceiling the launcher applies (packages/progression MAX_POINTS_PER_DAY): the server enforces it too. */
export const MAX_POINTS_PER_DAY = 1500;

export const awardBatchSchema = z
  .object({
    entries: z
      .array(
        z
          .object({
            id: z.string().min(1).max(40),
            source: z.string().regex(/^(playtime|first-session|session-complete|daily|quest:[a-z0-9-]{1,60})$/),
            amount: z.number().int().min(1).max(MAX_POINTS_PER_DAY),
            dayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          })
          .strict(),
      )
      .min(1)
      .max(100),
  })
  .strict();

export type AwardBatchInput = z.infer<typeof awardBatchSchema>;

/** Swagger shape (runtime validation is the zod schema above). */
export class AwardBatchDto {
  @ApiProperty({ type: 'array', items: { type: 'object' }, description: 'Launcher ledger entries: {id, source, amount, dayKey}. Idempotent by id.' })
  entries!: AwardBatchInput['entries'];
}
