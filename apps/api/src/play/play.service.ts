import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ReportSessionsInput } from './play.dto';

export interface PlayAccountSummary {
  accountUuid: string;
  accountName: string;
  accountKind: string;
  sessions: number;
  totalSeconds: number;
  lastPlayedAt: Date | null;
}

/** Which Minecraft account played, when and for how long. Reported by the launcher; display/history only. */
@Injectable()
export class PlayService {
  constructor(private readonly prisma: PrismaService) {}

  async report(userId: string, sessions: ReportSessionsInput['sessions']): Promise<{ stored: number }> {
    const result = await this.prisma.playSession.createMany({
      data: sessions.map((entry) => ({
        userId,
        clientId: entry.id,
        accountUuid: entry.accountUuid.toLowerCase(),
        accountName: entry.accountName,
        accountKind: entry.accountKind,
        instance: entry.instance,
        startedAt: new Date(entry.startedAt),
        seconds: entry.seconds,
      })),
      skipDuplicates: true,
    });
    return { stored: result.count };
  }

  async overview(userId: string, limit: number) {
    const [recent, totals, names] = await Promise.all([
      this.prisma.playSession.findMany({
        where: { userId },
        orderBy: { startedAt: 'desc' },
        take: limit,
        select: { id: true, accountUuid: true, accountName: true, accountKind: true, instance: true, startedAt: true, seconds: true },
      }),
      this.prisma.playSession.groupBy({ by: ['accountUuid'], where: { userId }, _sum: { seconds: true }, _count: { _all: true }, _max: { startedAt: true } }),
      this.prisma.playSession.findMany({
        where: { userId },
        distinct: ['accountUuid'],
        orderBy: { startedAt: 'desc' },
        select: { accountUuid: true, accountName: true, accountKind: true },
      }),
    ]);
    const label = new Map(names.map((row) => [row.accountUuid, row]));
    const accounts: PlayAccountSummary[] = totals
      .map((row) => ({
        accountUuid: row.accountUuid,
        accountName: label.get(row.accountUuid)?.accountName ?? '?',
        accountKind: label.get(row.accountUuid)?.accountKind ?? 'manual',
        sessions: row._count._all,
        totalSeconds: row._sum.seconds ?? 0,
        lastPlayedAt: row._max.startedAt ?? null,
      }))
      .sort((a, b) => (b.lastPlayedAt?.getTime() ?? 0) - (a.lastPlayedAt?.getTime() ?? 0));
    return { accounts, recent };
  }
}
