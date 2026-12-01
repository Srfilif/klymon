import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ProgressionSnapshotInput } from './dto/progression.dto';

export interface StoredSnapshot {
  snapshot: ProgressionSnapshotInput | null;
  /** When the platform received it. */
  updatedAt: Date | null;
  /** Quest ids whose claim was requested from the web and is waiting for the launcher. */
  pendingClaims: string[];
  /** Title the web asked for and the launcher has not applied yet ('-' = remove). */
  titleRequest: string | null;
}

export interface PendingClaim {
  id: string;
  questId: string;
  createdAt: Date;
}

/**
 * Stores the latest launcher progression report per account (display only;
 * wallets and inventory are never derived from it) and relays quest claims
 * requested from the web: the launcher owns the points ledger, so it applies
 * each claim and acknowledges it.
 */
@Injectable()
export class ProgressionService {
  constructor(private readonly prisma: PrismaService) {}

  async publish(userId: string, snapshot: ProgressionSnapshotInput): Promise<{ updatedAt: Date }> {
    const data = snapshot as unknown as Prisma.InputJsonValue;
    const row = await this.prisma.progressionSnapshot.upsert({
      where: { userId },
      create: { userId, data },
      update: { data, titleRequest: null },
      select: { updatedAt: true },
    });
    return { updatedAt: row.updatedAt };
  }

  async get(userId: string): Promise<StoredSnapshot> {
    const [row, pending] = await Promise.all([
      this.prisma.progressionSnapshot.findUnique({ where: { userId }, select: { data: true, updatedAt: true, titleRequest: true } }),
      this.prisma.questClaim.findMany({ where: { userId, status: 'pending' }, select: { questId: true } }),
    ]);
    const pendingClaims = pending.map((claim) => claim.questId);
    return row
      ? { snapshot: row.data as unknown as ProgressionSnapshotInput, updatedAt: row.updatedAt, pendingClaims, titleRequest: row.titleRequest ?? null }
      : { snapshot: null, updatedAt: null, pendingClaims, titleRequest: null };
  }

  /** Queues a claim for a quest the last report shows as completed and unclaimed. */
  async requestClaim(userId: string, questId: string): Promise<PendingClaim> {
    const { snapshot } = await this.get(userId);
    if (!snapshot) throw new NotFoundException('The launcher has not reported any progress yet.');
    if (questId === 'daily') {
      // The daily streak reward is not a quest: the launcher reports whether it can be claimed.
      if (!snapshot.daily?.canClaim) throw new BadRequestException('The daily reward is not available.');
    }
    const quest = questId === 'daily' ? { claimed: false, completed: true } : [...snapshot.quests.daily, ...snapshot.quests.weekly, ...snapshot.quests.achievements].find((entry) => entry.id === questId);
    if (!quest) throw new NotFoundException('Quest not found.');
    if (quest.claimed) throw new ConflictException('That quest was already claimed.');
    if (!quest.completed) throw new BadRequestException('That quest is not completed yet.');
    const existing = await this.prisma.questClaim.findFirst({ where: { userId, questId, status: 'pending' }, select: { id: true, questId: true, createdAt: true } });
    if (existing) return existing;
    return this.prisma.questClaim.create({ data: { userId, questId }, select: { id: true, questId: true, createdAt: true } });
  }

  /** Web: ask the launcher to equip (or remove) a title the last report shows as owned. */
  async requestTitle(userId: string, titleId: string | null): Promise<{ titleRequest: string }> {
    const { snapshot } = await this.get(userId);
    if (!snapshot) throw new NotFoundException('The launcher has not reported any progress yet.');
    if (titleId !== null && !snapshot.titles?.owned.some((title) => title.id === titleId)) {
      throw new BadRequestException('That title is not unlocked.');
    }
    const titleRequest = titleId ?? '-';
    await this.prisma.progressionSnapshot.update({ where: { userId }, data: { titleRequest } });
    return { titleRequest };
  }

  pending(userId: string): Promise<PendingClaim[]> {
    return this.prisma.questClaim.findMany({ where: { userId, status: 'pending' }, orderBy: { createdAt: 'asc' }, take: 20, select: { id: true, questId: true, createdAt: true } });
  }

  async acknowledge(userId: string, claimId: string, ok: boolean): Promise<void> {
    const updated = await this.prisma.questClaim.updateMany({
      where: { id: claimId, userId, status: 'pending' },
      data: { status: ok ? 'done' : 'failed', handledAt: new Date() },
    });
    if (updated.count === 0) throw new NotFoundException('Claim not found.');
  }
}
