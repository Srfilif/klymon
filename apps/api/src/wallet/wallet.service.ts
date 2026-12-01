import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_POINTS_PER_DAY, type AwardBatchInput } from './dto/award.dto';

export type WalletEntryType = 'earn' | 'spend' | 'adjust';

export interface WalletBalance {
  balance: number;
  /** Everything ever credited (earned + gifts). Drives the player level. */
  lifetime: number;
}

export interface WalletEntry {
  id: string;
  amount: number;
  type: WalletEntryType;
  reason: string | null;
  reference: string | null;
  balanceAfter: number;
  createdAt: Date;
}

/**
 * Server-authoritative wallet foundation. The ledger is append-only: every
 * mutation writes a row with the running balance, so history is auditable.
 * No public earn/spend routes exist yet — quest/shop modules will call
 * earn()/spend() internally; only balance + history are exposed.
 */
@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getBalance(userId: string): Promise<WalletBalance> {
    const wallet = await this.prisma.wallet.upsert({
      where: { userId },
      create: { userId, balance: 0 },
      update: {},
      select: { id: true, balance: true },
    });
    return { balance: wallet.balance, lifetime: await this.lifetime(wallet.id) };
  }

  private async lifetime(walletId: string): Promise<number> {
    const sum = await this.prisma.walletTransaction.aggregate({ where: { walletId, amount: { gt: 0 } }, _sum: { amount: true } });
    return sum._sum.amount ?? 0;
  }

  /**
   * Credits launcher awards (the launcher is the only place gameplay is
   * measured). Idempotent per entry id, capped per day, and quest rewards
   * also unlock their cosmetic. Entries over the cap are recorded as 0 so
   * they are not retried.
   */
  async awardBatch(userId: string, entries: AwardBatchInput['entries']): Promise<WalletBalance> {
    await this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({ where: { userId }, create: { userId, balance: 0 }, update: {} });
      let balance = wallet.balance;
      const earnedByDay = new Map<string, number>();
      for (const entry of entries) {
        const reference = `L:${entry.dayKey}:${entry.id}`;
        if (await tx.walletTransaction.findFirst({ where: { walletId: wallet.id, reference }, select: { id: true } })) continue;
        if (!earnedByDay.has(entry.dayKey)) {
          const sum = await tx.walletTransaction.aggregate({
            where: { walletId: wallet.id, reference: { startsWith: `L:${entry.dayKey}:` } },
            _sum: { amount: true },
          });
          earnedByDay.set(entry.dayKey, sum._sum.amount ?? 0);
        }
        const earned = earnedByDay.get(entry.dayKey) ?? 0;
        const granted = Math.max(0, Math.min(entry.amount, MAX_POINTS_PER_DAY - earned));
        earnedByDay.set(entry.dayKey, earned + granted);
        balance += granted;
        await tx.walletTransaction.create({ data: { walletId: wallet.id, amount: granted, type: 'earn', reason: entry.source, reference, balanceAfter: balance } });
        if (entry.source.startsWith('quest:')) {
          const rewards = await tx.cosmetic.findMany({ where: { questUnlock: entry.source.slice(6) }, select: { id: true } });
          await tx.userCosmetic.createMany({ data: rewards.map((c) => ({ userId, cosmeticId: c.id, source: 'quest' })), skipDuplicates: true });
        }
      }
      await tx.wallet.update({ where: { id: wallet.id }, data: { balance } });
    });
    return this.getBalance(userId);
  }

  async history(userId: string, limit: number): Promise<WalletEntry[]> {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId }, select: { id: true } });
    if (!wallet) return [];
    return this.prisma.walletTransaction.findMany({
      // Zero-amount rows only mark capped awards as processed; they are not movements.
      where: { walletId: wallet.id, amount: { not: 0 } },
      orderBy: { createdAt: 'desc' },
      take: Math.max(1, Math.min(limit, 100)),
      select: { id: true, amount: true, type: true, reason: true, reference: true, balanceAfter: true, createdAt: true },
    }) as Promise<WalletEntry[]>;
  }

  async earn(userId: string, amount: number, reason: string, reference?: string): Promise<WalletEntry> {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new ConflictException('Amount must be a positive integer.');
    }
    return this.apply(userId, amount, 'earn', reason, reference ?? null);
  }

  async spend(userId: string, amount: number, reason: string, reference?: string): Promise<WalletEntry> {
    if (!Number.isInteger(amount) || amount <= 0) {
      throw new ConflictException('Amount must be a positive integer.');
    }
    return this.apply(userId, -amount, 'spend', reason, reference ?? null);
  }

  async adjust(userId: string, amount: number, reason: string): Promise<WalletEntry> {
    if (!Number.isInteger(amount) || amount === 0) {
      throw new ConflictException('Adjustment must be a non-zero integer.');
    }
    return this.apply(userId, amount, 'adjust', reason, null);
  }

  private async apply(
    userId: string,
    amount: number,
    type: WalletEntryType,
    reason: string,
    reference: string | null,
  ): Promise<WalletEntry> {
    return this.prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.upsert({ where: { userId }, create: { userId, balance: 0 }, update: {} });
      const balanceAfter = wallet.balance + amount;
      if (balanceAfter < 0) {
        throw new ConflictException('Insufficient funds.');
      }
      await tx.wallet.update({ where: { id: wallet.id }, data: { balance: balanceAfter } });
      return tx.walletTransaction.create({
        data: { walletId: wallet.id, amount, type, reason, reference, balanceAfter },
        select: { id: true, amount: true, type: true, reason: true, reference: true, balanceAfter: true, createdAt: true },
      }) as unknown as WalletEntry;
    });
  }
}
