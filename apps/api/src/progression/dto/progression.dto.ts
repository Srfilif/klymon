import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

const text = z.object({ es: z.string().max(240), en: z.string().max(240) }).strict();
const count = z.number().int().min(0).max(2_000_000_000);

const quest = z
  .object({
    id: z.string().min(1).max(64),
    kind: z.string().max(16),
    metric: z.string().max(40),
    name: text,
    description: text,
    target: count,
    points: count,
    progress: count,
    completed: z.boolean(),
    claimed: z.boolean(),
    cosmeticId: z.string().max(64).optional(),
  })
  .strict();

const cosmetic = z
  .object({
    id: z.string().min(1).max(64),
    slot: z.string().max(24),
    rarity: z.string().max(16),
    name: text,
    description: text,
    price: count,
    minLevel: count,
    owned: z.boolean(),
    equipped: z.boolean(),
    lockedReason: z.string().max(240).nullable(),
  })
  .strict();

/**
 * What the launcher reports about local progression. It is display data
 * (stats, quest progress, shop state), never an input to wallets or
 * inventory: the launcher is not a trusted source for those.
 */
export const progressionSnapshotSchema = z
  .object({
    version: z.literal(1),
    reportedAt: z.string().max(40),
    profile: z
      .object({
        level: z.number().int().min(1).max(999),
        intoLevel: count,
        neededForLevel: count,
        balance: count,
        lifetimePoints: count,
        spentPoints: count,
        playSeconds: count,
        sessions: count,
        daysUsed: count,
        streakCount: count,
        title: text.nullable(),
        rankPrefix: z.string().max(16),
      })
      .strict(),
    quests: z
      .object({ daily: z.array(quest).max(20), weekly: z.array(quest).max(20), achievements: z.array(quest).max(120) })
      .strict(),
    daily: z.object({ canClaim: z.boolean(), claimed: z.boolean(), streak: count, nextReward: count }).strict().optional(),
    titles: z
      .object({
        owned: z.array(z.object({ id: z.string().min(1).max(32), text, color: z.string().max(16) }).strict()).max(40),
        activeId: z.string().max(32).nullable(),
      })
      .strict()
      .optional(),
    shop: z.object({ catalog: z.array(cosmetic).max(200), loadout: z.record(z.string().max(24), z.string().max(64).nullable()) }).strict(),
  })
  .strict();

export type ProgressionSnapshotInput = z.infer<typeof progressionSnapshotSchema>;

export const requestClaimSchema = z.object({ questId: z.string().min(1).max(64) }).strict();
export type RequestClaimInput = z.infer<typeof requestClaimSchema>;

export const requestTitleSchema = z.object({ titleId: z.string().min(1).max(32).nullable() }).strict();
export type RequestTitleInput = z.infer<typeof requestTitleSchema>;

export class RequestTitleDto {
  @ApiProperty({ nullable: true, example: 'explorer', description: 'Null removes the title.' })
  titleId!: string | null;
}

export const ackClaimSchema = z.object({ ok: z.boolean() }).strict();
export type AckClaimInput = z.infer<typeof ackClaimSchema>;

/** Swagger shape (runtime validation is the zod schema above). */
export class ProgressionSnapshotDto {
  @ApiProperty({ example: 1 })
  version!: 1;

  @ApiProperty({ description: 'ISO time of the launcher state.' })
  reportedAt!: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  profile!: Record<string, unknown>;

  @ApiProperty({ type: 'object', additionalProperties: true })
  quests!: Record<string, unknown>;

  @ApiProperty({ type: 'object', additionalProperties: true })
  shop!: Record<string, unknown>;
}

export class RequestClaimDto {
  @ApiProperty({ example: 'daily-play-30' })
  questId!: string;
}

export class AckClaimDto {
  @ApiProperty({ description: 'True when the launcher applied the claim.' })
  ok!: boolean;
}
