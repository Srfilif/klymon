import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { PlayService } from './play.service';

describe('PlayService', () => {
  const entry = { id: 's1', accountUuid: 'ABC', accountName: 'Steve_Real', accountKind: 'offline' as const, instance: 'Klymon Client', startedAt: '2026-11-28T10:00:00.000Z', seconds: 600 };

  async function setup() {
    const prisma = {
      playSession: {
        createMany: jest.fn(async () => ({ count: 1 })),
        findMany: jest.fn(),
        groupBy: jest.fn(async () => [
          { accountUuid: 'a', _sum: { seconds: 600 }, _count: { _all: 1 }, _max: { startedAt: new Date('2026-11-28T10:00:00Z') } },
          { accountUuid: 'b', _sum: { seconds: 7200 }, _count: { _all: 3 }, _max: { startedAt: new Date('2026-11-29T10:00:00Z') } },
        ]),
      },
    };
    prisma.playSession.findMany
      .mockResolvedValueOnce([{ id: 'x' }])
      .mockResolvedValueOnce([
        { accountUuid: 'a', accountName: 'Steve_Real', accountKind: 'offline' },
        { accountUuid: 'b', accountName: 'Premium_Pat', accountKind: 'microsoft' },
      ]);
    const module = await Test.createTestingModule({ providers: [PlayService, { provide: PrismaService, useValue: prisma }] }).compile();
    return { service: module.get(PlayService), prisma };
  }

  it('stores sessions idempotently with a lowercase uuid', async () => {
    const { service, prisma } = await setup();
    await expect(service.report('u1', [entry])).resolves.toEqual({ stored: 1 });
    expect(prisma.playSession.createMany).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true, data: [expect.objectContaining({ userId: 'u1', clientId: 's1', accountUuid: 'abc' })] }),
    );
  });

  it('summarises per account, most recently played first, with the latest name and kind', async () => {
    const { service } = await setup();
    const { accounts } = await service.overview('u1', 30);
    expect(accounts.map((a) => [a.accountName, a.accountKind, a.totalSeconds, a.sessions])).toEqual([
      ['Premium_Pat', 'microsoft', 7200, 3],
      ['Steve_Real', 'offline', 600, 1],
    ]);
  });
});
