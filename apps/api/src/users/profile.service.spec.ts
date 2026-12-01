import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ProfileService } from './profile.service';

function build(overrides: Record<string, unknown> = {}) {
  const prisma = {
    minecraftAccount: { findFirst: jest.fn(async () => ({ id: 'mc1' })) },
    user: { findFirst: jest.fn(async () => null) },
    userAlias: {
      count: jest.fn(async () => 0),
      create: jest.fn(async (args: { data: { alias: string; aliasKey: string } }) => ({ id: 'a1', alias: args.data.alias, createdAt: new Date() })),
      findMany: jest.fn(async () => []),
      deleteMany: jest.fn(async () => ({ count: 1 })),
    },
    ...overrides,
  };
  const users = { updateFields: jest.fn(async (_id: string, data: unknown) => ({ id: 'u1', ...(data as object) })) };
  return { profiles: new ProfileService(prisma as never, users as never), prisma, users };
}

describe('ProfileService', () => {
  it('only lets a user display a skin from their own linked accounts', async () => {
    const { profiles, prisma, users } = build();
    await profiles.update('u1', { displaySkinId: '123e4567-e89b-12d3-a456-426614174000', showStats: true });
    expect(prisma.minecraftAccount.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: '123e4567-e89b-12d3-a456-426614174000', userId: 'u1' } }),
    );
    expect(users.updateFields).toHaveBeenCalled();
    prisma.minecraftAccount.findFirst.mockResolvedValueOnce(null as never);
    await expect(profiles.update('u1', { displaySkinId: '123e4567-e89b-12d3-a456-426614174000' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('clears the displayed skin without a lookup', async () => {
    const { profiles, prisma } = build();
    await profiles.update('u1', { displaySkinId: null });
    expect(prisma.minecraftAccount.findFirst).not.toHaveBeenCalled();
  });

  it('caps aliases at two and rejects names that match a username', async () => {
    const { profiles, prisma } = build();
    await expect(profiles.addAlias('u1', 'Steve_Alt')).resolves.toEqual(expect.objectContaining({ alias: 'Steve_Alt' }));
    expect(prisma.userAlias.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { userId: 'u1', alias: 'Steve_Alt', aliasKey: 'steve_alt' } }),
    );
    prisma.userAlias.count.mockResolvedValueOnce(2 as never);
    await expect(profiles.addAlias('u1', 'third')).rejects.toBeInstanceOf(ConflictException);
    prisma.user.findFirst.mockResolvedValueOnce({ id: 'other' } as never);
    await expect(profiles.addAlias('u1', 'taken')).rejects.toBeInstanceOf(ConflictException);
  });

  it('removes only the caller\'s alias', async () => {
    const { profiles, prisma } = build();
    await profiles.removeAlias('u1', 'a1');
    expect(prisma.userAlias.deleteMany).toHaveBeenCalledWith({ where: { id: 'a1', userId: 'u1' } });
    prisma.userAlias.deleteMany.mockResolvedValueOnce({ count: 0 } as never);
    await expect(profiles.removeAlias('u1', 'nope')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('shows stats and inventory only when the owner opted in, and hides private profiles', async () => {
    const row = {
      id: 'u1',
      username: 'steve',
      bio: null,
      banner: 'aurora',
      createdAt: new Date(),
      showInventory: false,
      showStats: true,
      minecraft: [{ username: 'Steve', verifiedAt: new Date() }],
      displaySkin: { uuid: 'abc', username: 'Steve' },
      loadout: { equipped: { cape: 'c1' } },
      cosmetics: [{ cosmetic: { id: 'c1', name: 'Cape', slot: 'cape', rarity: 'rare' } }],
      _count: { cosmetics: 1, addons: 2, minecraft: 1 },
    };
    const { profiles, prisma } = build({ user: { findFirst: jest.fn(async () => row) } });
    const view = await profiles.publicProfile('steve');
    expect(view?.stats).toEqual(expect.objectContaining({ cosmeticsOwned: 1, addonsPublished: 2, minecraftLinked: 1 }));
    expect(view?.inventory).toBeNull();
    expect(view?.displaySkin).toEqual({ uuid: 'abc', username: 'Steve' });
    expect(view).not.toHaveProperty('email');
    const where = (prisma.user.findFirst as jest.Mock).mock.calls[0]![0].where;
    expect(where).toEqual(expect.objectContaining({ profilePublic: true, disabledAt: null }));
    expect(JSON.stringify(where)).toContain('aliasKey');

    row.showInventory = true;
    expect((await profiles.publicProfile('steve'))?.inventory).toEqual({
      equipped: { cape: 'c1' },
      items: [{ id: 'c1', name: 'Cape', slot: 'cape', rarity: 'rare' }],
    });
    (prisma.user.findFirst as jest.Mock).mockResolvedValueOnce(null);
    await expect(profiles.publicProfile('ghost')).resolves.toBeNull();
  });
});
