import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { inspectSkinPng, MAX_SKIN_BYTES } from './png';
import { SkinsService } from './skins.service';

/** Minimal structurally valid PNG header + IEND trailer with the given size (pixels are never decoded). */
function fakePng(width: number, height: number, padding = 0): Buffer {
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write('IHDR', 4, 'ascii');
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ihdr, Buffer.alloc(padding), iend]);
}

describe('inspectSkinPng', () => {
  it('accepts 64x64 and legacy 64x32 skins', () => {
    expect(inspectSkinPng(fakePng(64, 64))).toEqual({ width: 64, height: 64 });
    expect(inspectSkinPng(fakePng(64, 32))).toEqual({ width: 64, height: 32 });
  });

  it('rejects other sizes, non-PNG data, truncated files and oversized uploads', () => {
    expect(() => inspectSkinPng(fakePng(128, 128))).toThrow(/64x64/);
    expect(() => inspectSkinPng(Buffer.from('GIF89a'.repeat(10)))).toThrow(/not a PNG/);
    expect(() => inspectSkinPng(fakePng(64, 64).subarray(0, 40))).toThrow(/truncated/);
    expect(() => inspectSkinPng(fakePng(64, 64, MAX_SKIN_BYTES))).toThrow(/too large/);
  });
});

function build(overrides: Record<string, unknown> = {}) {
  const row = { id: 's1', name: 'Blue', model: 'classic', visibility: 'private', createdAt: new Date(), owner: { id: 'u1', username: 'steve' }, _count: { activeFor: 0 } };
  const prisma = {
    skin: {
      count: jest.fn(async () => 0),
      create: jest.fn(async () => row),
      findMany: jest.fn(async (_args?: unknown) => [row]),
      findUnique: jest.fn(async () => ({ ...row, ownerId: 'u1', texture: Buffer.from('x'), sha256: 'abc' })),
      findFirst: jest.fn(async () => ({ id: 's1' })),
      update: jest.fn(async () => row),
      deleteMany: jest.fn(async () => ({ count: 1 })),
    },
    user: {
      findUnique: jest.fn(async () => ({ activeSkinId: 's1', displaySkinId: null })),
      update: jest.fn(async () => ({})),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
    minecraftAccount: {
      findFirst: jest.fn(async (_args?: unknown) => ({ id: 'a1' })),
      update: jest.fn(async (_args?: unknown) => ({})),
      updateMany: jest.fn(async () => ({ count: 1 })),
    },
    $transaction: jest.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
    ...overrides,
  };
  return { skins: new SkinsService(prisma as never), prisma, row };
}

describe('SkinsService', () => {
  const upload = { name: 'Blue', model: 'classic' as const, visibility: 'private' as const, texture: fakePng(64, 64).toString('base64') };

  it('stores a valid upload as private by default and flags it as mine/active', async () => {
    const { skins, prisma } = build();
    const view = await skins.create('u1', upload);
    expect(prisma.skin.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ ownerId: 'u1', visibility: 'private', width: 64, height: 64 }) }));
    expect(view).toEqual(expect.objectContaining({ mine: true, active: true, uses: 0 }));
  });

  it('rejects invalid images and enforces the per-user limit', async () => {
    const { skins, prisma } = build();
    await expect(skins.create('u1', { ...upload, texture: Buffer.from('nope').toString('base64') })).rejects.toBeInstanceOf(BadRequestException);
    prisma.skin.count.mockResolvedValueOnce(20 as never);
    await expect(skins.create('u1', upload)).rejects.toBeInstanceOf(ConflictException);
  });

  it('hides private skins from everyone but the owner', async () => {
    const { skins } = build();
    await expect(skins.get('s1', 'u1')).resolves.toBeDefined();
    await expect(skins.get('s1', 'other')).rejects.toBeInstanceOf(NotFoundException);
    await expect(skins.texture('s1', null)).rejects.toBeInstanceOf(NotFoundException);
    expect((await skins.texture('s1', 'u1')).isPublic).toBe(false);
  });

  it('lists only public skins in the community explorer', async () => {
    const ctx = build();
    ctx.prisma.skin.count.mockResolvedValue(1 as never);
    await ctx.skins.community({ sort: 'popular', limit: 24, offset: 0, search: 'blu' }, null);
    const args = ctx.prisma.skin.findMany.mock.calls[0]![0] as unknown as { where: Record<string, unknown>; orderBy: unknown };
    expect(args.where).toEqual(expect.objectContaining({ visibility: 'public', owner: { disabledAt: null } }));
    expect(JSON.stringify(args.where)).toContain('blu');
    expect(JSON.stringify(args.orderBy)).toContain('_count');
  });

  it('kicks other wearers out when a skin goes private, and refuses to wear a skin you cannot see', async () => {
    const { skins, prisma } = build();
    await skins.update('u1', 's1', { visibility: 'private' });
    expect(prisma.user.updateMany).toHaveBeenCalledWith({ where: { activeSkinId: 's1', NOT: { id: 'u1' } }, data: { activeSkinId: null } });

    await expect(skins.use('other', 's1')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.minecraftAccount.updateMany).toHaveBeenCalledWith({ where: { skinId: 's1', NOT: { userId: 'u1' } }, data: { skinId: null } });
    // Skins belong to a game account: with none picked, the first linked account wears it (and it is the profile skin).
    await expect(skins.use('u1', 's1')).resolves.toEqual({ activeSkinId: 's1', accountId: 'a1' });
    expect(prisma.minecraftAccount.update).toHaveBeenCalledWith({ where: { id: 'a1' }, data: { skinId: 's1' } });
    await expect(skins.use('u1', null)).resolves.toEqual({ activeSkinId: null, accountId: 'a1' });
    // A named account that is not yours, or no account at all, is refused.
    prisma.minecraftAccount.findFirst.mockResolvedValueOnce(null as never);
    await expect(skins.use('u1', 's1', 'not-mine')).rejects.toBeInstanceOf(NotFoundException);
    prisma.minecraftAccount.findFirst.mockResolvedValueOnce(null as never);
    await expect(skins.use('u1', 's1')).rejects.toBeInstanceOf(BadRequestException);
    prisma.skin.findFirst.mockResolvedValueOnce(null as never);
    await expect(skins.update('other', 's1', { name: 'x' })).rejects.toBeInstanceOf(NotFoundException);
  });
});
