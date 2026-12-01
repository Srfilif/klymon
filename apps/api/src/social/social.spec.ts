import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ACHIEVEMENTS, AchievementsService } from './achievements.service';
import { FriendsService } from './friends.service';
import { NotificationsService } from './notifications.service';

function friendsFixture(existing: unknown = null) {
  const prisma = {
    user: {
      findFirst: jest.fn(async (): Promise<{ id: string; username: string } | null> => ({ id: 'u2', username: 'bob' })),
      findUnique: jest.fn(async () => ({ username: 'alice' })),
    },
    friendship: {
      findFirst: jest.fn(async () => existing),
      create: jest.fn(async () => ({ id: 'f1' })),
      updateMany: jest.fn(async () => ({ count: 1 })),
      findUnique: jest.fn(async () => ({ requesterId: 'u1', addressee: { username: 'bob' } })),
      deleteMany: jest.fn(async () => ({ count: 1 })),
    },
  };
  const notifier = { notify: jest.fn(async () => undefined) } as unknown as NotificationsService;
  return { prisma, notifier, svc: new FriendsService(prisma as never, notifier) };
}

describe('FriendsService', () => {
  it('creates a pending request and notifies the target', async () => {
    const { svc, notifier } = friendsFixture();
    await expect(svc.request('u1', 'bob')).resolves.toEqual({ id: 'f1', status: 'pending' });
    expect(notifier.notify).toHaveBeenCalledWith('u2', 'friend_request', expect.any(String), expect.any(String));
  });

  it('rejects self, duplicates and unknown users', async () => {
    const self = friendsFixture();
    self.prisma.user.findFirst.mockResolvedValue({ id: 'u1', username: 'alice' });
    await expect(self.svc.request('u1', 'alice')).rejects.toBeInstanceOf(BadRequestException);
    const dup = friendsFixture({ id: 'x', status: 'pending', requesterId: 'u1' });
    await expect(dup.svc.request('u1', 'bob')).rejects.toBeInstanceOf(ConflictException);
    const none = friendsFixture();
    none.prisma.user.findFirst.mockResolvedValue(null);
    await expect(none.svc.request('u1', 'ghost')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('only the addressee can accept; others get 404', async () => {
    const { svc, prisma } = friendsFixture();
    await svc.accept('u2', 'f1');
    expect(prisma.friendship.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'f1', addresseeId: 'u2', status: 'pending' } }));
    prisma.friendship.updateMany.mockResolvedValue({ count: 0 });
    await expect(svc.accept('u3', 'f1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('a counter-request accepts the incoming one', async () => {
    const { svc, prisma } = friendsFixture({ id: 'f9', status: 'pending', requesterId: 'u2' });
    await expect(svc.request('u1', 'bob')).resolves.toEqual({ id: 'f9', status: 'accepted' });
    expect(prisma.friendship.create).not.toHaveBeenCalled();
  });
});

describe('AchievementsService', () => {
  it('unlocks earned achievements once and notifies', async () => {
    const created: string[] = [];
    const prisma = {
      user: { findUnique: jest.fn(async () => ({ emailVerifiedAt: new Date(), totpEnabledAt: null })) },
      minecraftAccount: { count: jest.fn(async () => 0) },
      userCosmetic: { count: jest.fn(async () => 0) },
      skin: { count: jest.fn(async () => 0) },
      friendship: { count: jest.fn(async () => 0) },
      addon: { count: jest.fn(async () => 0) },
      achievementUnlock: {
        findMany: jest.fn(async () => []),
        createMany: jest.fn(async (a: { data: Array<{ achievementId: string }> }) => {
          created.push(a.data[0]!.achievementId);
          return { count: 1 };
        }),
      },
    };
    const notifier = { notify: jest.fn(async () => undefined) } as unknown as NotificationsService;
    const list = await new AchievementsService(prisma as never, notifier).list('u1');
    expect(created).toEqual(['verified']);
    expect(list.find((a) => a.id === 'verified')?.unlockedAt).toBeInstanceOf(Date);
    expect(list.filter((a) => a.unlockedAt)).toHaveLength(1);
    expect(list).toHaveLength(ACHIEVEMENTS.length);
  });
});
