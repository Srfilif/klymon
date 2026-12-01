import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import type { PrismaService } from '../prisma/prisma.service';

export const welcomeGrantSchema = z
  .object({
    name: z.string().min(1).max(80),
    points: z.number().int().min(0).max(1_000_000),
    cosmeticIds: z.array(z.string().min(1).max(64)).max(50),
    active: z.boolean(),
  })
  .strict();
export const updateWelcomeGrantSchema = welcomeGrantSchema.partial().refine((v) => Object.keys(v).length > 0, 'Nothing to update.');
export type WelcomeGrantInput = z.infer<typeof welcomeGrantSchema>;

/** Swagger shape (runtime validation is the zod schema above). */
export class WelcomeGrantDto {
  @ApiProperty({ example: 'Bienvenida' }) name!: string;
  @ApiProperty({ example: 500 }) points!: number;
  @ApiProperty({ type: [String], example: ['cape-basic'] }) cosmeticIds!: string[];
  @ApiProperty({ example: true }) active!: boolean;
}

/** Credits every active welcome rule to a new account: wallet points and cosmetics (source "gift"). */
export async function applyWelcomeGrants(prisma: PrismaService, userId: string): Promise<void> {
  const rules = await prisma.welcomeGrant.findMany({ where: { active: true } });
  if (rules.length === 0) return;
  const points = rules.reduce((sum, rule) => sum + rule.points, 0);
  const ids = [...new Set(rules.flatMap((rule) => rule.cosmeticIds))];
  await prisma.$transaction(async (tx) => {
    if (points > 0) {
      const wallet = await tx.wallet.upsert({ where: { userId }, create: { userId, balance: points }, update: { balance: { increment: points } } });
      await tx.walletTransaction.create({
        data: { walletId: wallet.id, amount: points, type: 'grant', reason: 'Welcome gift', reference: 'welcome', balanceAfter: wallet.balance },
      });
    }
    const known = await tx.cosmetic.findMany({ where: { id: { in: ids } }, select: { id: true } });
    await tx.userCosmetic.createMany({ data: known.map((c) => ({ userId, cosmeticId: c.id, source: 'gift' })), skipDuplicates: true });
  });
}
