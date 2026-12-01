import { progressionSnapshotSchema } from './dto/progression.dto';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ProgressionService } from './progression.service';

const text = { es: 'Hola', en: 'Hi' };
const quest = { id: 'q1', kind: 'daily', metric: 'play_minutes', name: text, description: text, target: 30, points: 50, progress: 12, completed: false, claimed: false };
const cosmetic = { id: 'c1', slot: 'cape', rarity: 'rare', name: text, description: text, price: 800, minLevel: 3, owned: true, equipped: false, lockedReason: null };

const valid = {
  version: 1 as const,
  reportedAt: '2026-11-27T12:00:00.000Z',
  profile: { level: 4, intoLevel: 120, neededForLevel: 400, balance: 90, lifetimePoints: 1500, spentPoints: 300, playSeconds: 7200, sessions: 9, daysUsed: 5, streakCount: 2, title: text, rankPrefix: '[K]' },
  quests: { daily: [quest], weekly: [], achievements: [] },
  shop: { catalog: [cosmetic], loadout: { cape: 'c1', hat: null } },
};

describe('progression snapshot', () => {
  it('accepts what the launcher reports', () => {
    expect(progressionSnapshotSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects unknown fields, bad versions and absurd sizes', () => {
    expect(progressionSnapshotSchema.safeParse({ ...valid, wallet: { balance: 999999 } }).success).toBe(false);
    expect(progressionSnapshotSchema.safeParse({ ...valid, version: 2 }).success).toBe(false);
    expect(progressionSnapshotSchema.safeParse({ ...valid, profile: { ...valid.profile, level: 5000 } }).success).toBe(false);
    expect(progressionSnapshotSchema.safeParse({ ...valid, profile: { ...valid.profile, playSeconds: -1 } }).success).toBe(false);
    expect(progressionSnapshotSchema.safeParse({ ...valid, quests: { ...valid.quests, daily: Array(21).fill(quest) } }).success).toBe(false);
  });
});

describe('ProgressionService', () => {
  it('upserts the latest report and reads it back, or reports nothing yet', async () => {
    let stored: { data: unknown; updatedAt: Date } | null = null;
    const prisma = {
      progressionSnapshot: {
        upsert: jest.fn(async (args: { create: { data: unknown } }) => {
          stored = { data: args.create.data, updatedAt: new Date('2026-11-27T12:00:01Z') };
          return { updatedAt: stored.updatedAt };
        }),
        findUnique: jest.fn(async () => stored),
      },
      questClaim: { findMany: jest.fn(async () => []) },
    };
    const service = new ProgressionService(prisma as never);
    expect(await service.get('u1')).toEqual({ snapshot: null, updatedAt: null, pendingClaims: [], titleRequest: null });
    await service.publish('u1', valid);
    expect(prisma.progressionSnapshot.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'u1' } }));
    expect(await service.get('u1')).toEqual({ snapshot: valid, updatedAt: new Date('2026-11-27T12:00:01Z'), pendingClaims: [], titleRequest: null });
  });
});

describe('quest claims from the web', () => {
  const build = (snapshot: unknown) => {
    const prisma = {
      progressionSnapshot: { findUnique: jest.fn(async () => (snapshot ? { data: snapshot, updatedAt: new Date() } : null)) },
      questClaim: {
        findMany: jest.fn(async () => []),
        findFirst: jest.fn(async () => null),
        create: jest.fn(async (args: { data: { questId: string } }) => ({ id: 'c1', questId: args.data.questId, createdAt: new Date() })),
        updateMany: jest.fn(async () => ({ count: 1 })),
      },
    };
    return { service: new ProgressionService(prisma as never), prisma };
  };
  const withQuest = (patch: object) => ({ ...valid, quests: { ...valid.quests, daily: [{ ...quest, ...patch }] } });

  it('queues a claim only for completed, unclaimed quests', async () => {
    const ok = build(withQuest({ completed: true }));
    await expect(ok.service.requestClaim('u1', 'q1')).resolves.toEqual(expect.objectContaining({ questId: 'q1' }));
    expect(ok.prisma.questClaim.create).toHaveBeenCalled();

    await expect(build(withQuest({ completed: false })).service.requestClaim('u1', 'q1')).rejects.toBeInstanceOf(BadRequestException);
    await expect(build(withQuest({ completed: true, claimed: true })).service.requestClaim('u1', 'q1')).rejects.toBeInstanceOf(ConflictException);
    await expect(build(withQuest({ completed: true })).service.requestClaim('u1', 'nope')).rejects.toBeInstanceOf(NotFoundException);
    await expect(build(null).service.requestClaim('u1', 'q1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not queue the same claim twice and only the owner can acknowledge', async () => {
    const dup = build(withQuest({ completed: true }));
    dup.prisma.questClaim.findFirst.mockResolvedValueOnce({ id: 'old', questId: 'q1', createdAt: new Date() } as never);
    expect((await dup.service.requestClaim('u1', 'q1')).id).toBe('old');
    expect(dup.prisma.questClaim.create).not.toHaveBeenCalled();

    const ack = build(null);
    await ack.service.acknowledge('u1', 'c1', true);
    expect(ack.prisma.questClaim.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'c1', userId: 'u1', status: 'pending' }, data: expect.objectContaining({ status: 'done' }) }));
    ack.prisma.questClaim.updateMany.mockResolvedValueOnce({ count: 0 } as never);
    await expect(ack.service.acknowledge('other', 'c1', true)).rejects.toBeInstanceOf(NotFoundException);
  });
});
