import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_SKINS_PER_USER, type CommunityQuery, type CreateSkinInput, type UpdateSkinInput } from './dto/skins.dto';
import { inspectSkinPng } from './png';

export interface SkinView {
  id: string;
  name: string;
  model: string;
  visibility: string;
  owner: { id: string; username: string };
  /** Accounts currently wearing it. */
  uses: number;
  /** True when the viewer owns it. */
  mine: boolean;
  /** True when it is the viewer's active skin. */
  active: boolean;
  createdAt: Date;
}

export interface SkinPage {
  items: SkinView[];
  total: number;
}

interface SkinRow {
  id: string;
  name: string;
  model: string;
  visibility: string;
  createdAt: Date;
  owner: { id: string; username: string };
  _count: { activeFor: number };
}

const viewSelect = {
  id: true,
  name: true,
  model: true,
  visibility: true,
  createdAt: true,
  owner: { select: { id: true, username: true } },
  _count: { select: { activeFor: true } },
} as const;

/**
 * Klymon skin library: upload, share and wear. A private skin is visible and
 * usable only by its owner; a public one is listed in the community explorer
 * and any account can wear it. "Wearing" is the account's `activeSkinId`.
 */
@Injectable()
export class SkinsService {
  constructor(private readonly prisma: PrismaService) {}

  private toView(row: SkinRow, viewerId: string | null, activeId: string | null): SkinView {
    return {
      id: row.id,
      name: row.name,
      model: row.model,
      visibility: row.visibility,
      owner: row.owner,
      uses: row._count.activeFor,
      mine: viewerId !== null && row.owner.id === viewerId,
      active: activeId !== null && row.id === activeId,
      createdAt: row.createdAt,
    };
  }

  private async activeSkinId(userId: string | null): Promise<string | null> {
    if (!userId) return null;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { activeSkinId: true } });
    return user?.activeSkinId ?? null;
  }

  async create(userId: string, input: CreateSkinInput): Promise<SkinView> {
    const bytes = Buffer.from(input.texture, 'base64');
    let info;
    try {
      info = inspectSkinPng(bytes);
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
    if ((await this.prisma.skin.count({ where: { ownerId: userId } })) >= MAX_SKINS_PER_USER) {
      throw new ConflictException(`You can keep up to ${MAX_SKINS_PER_USER} skins. Delete one first.`);
    }
    const row = await this.prisma.skin.create({
      data: {
        ownerId: userId,
        name: input.name,
        model: input.model,
        visibility: input.visibility,
        texture: bytes,
        sha256: createHash('sha256').update(bytes).digest('hex'),
        width: info.width,
        height: info.height,
      },
      select: viewSelect,
    });
    return this.toView(row, userId, await this.activeSkinId(userId));
  }

  async listMine(userId: string): Promise<SkinView[]> {
    const [rows, active] = await Promise.all([
      this.prisma.skin.findMany({ where: { ownerId: userId }, orderBy: { createdAt: 'desc' }, select: viewSelect }),
      this.activeSkinId(userId),
    ]);
    return rows.map((row) => this.toView(row, userId, active));
  }

  async community(query: CommunityQuery, viewerId: string | null): Promise<SkinPage> {
    const where = {
      visibility: 'public',
      owner: { disabledAt: null },
      ...(query.model ? { model: query.model } : {}),
      ...(query.search
        ? { OR: [{ name: { contains: query.search, mode: 'insensitive' as const } }, { owner: { username: { contains: query.search, mode: 'insensitive' as const } } }] }
        : {}),
    };
    const [rows, total, active] = await Promise.all([
      this.prisma.skin.findMany({
        where,
        orderBy: query.sort === 'popular' ? [{ activeFor: { _count: 'desc' } }, { createdAt: 'desc' }] : { createdAt: 'desc' },
        skip: query.offset,
        take: query.limit,
        select: viewSelect,
      }),
      this.prisma.skin.count({ where }),
      this.activeSkinId(viewerId),
    ]);
    return { items: rows.map((row) => this.toView(row, viewerId, active)), total };
  }

  private async visibleRow(id: string, viewerId: string | null) {
    const row = await this.prisma.skin.findUnique({ where: { id }, select: { ...viewSelect, texture: true, sha256: true, ownerId: true } });
    if (!row || (row.visibility !== 'public' && row.ownerId !== viewerId)) throw new NotFoundException('Skin not found.');
    return row;
  }

  async get(id: string, viewerId: string | null): Promise<SkinView> {
    const row = await this.visibleRow(id, viewerId);
    return this.toView(row, viewerId, await this.activeSkinId(viewerId));
  }

  async texture(id: string, viewerId: string | null): Promise<{ bytes: Buffer; sha256: string; isPublic: boolean }> {
    const row = await this.visibleRow(id, viewerId);
    return { bytes: Buffer.from(row.texture), sha256: row.sha256, isPublic: row.visibility === 'public' };
  }

  async update(userId: string, id: string, input: UpdateSkinInput): Promise<SkinView> {
    const owned = await this.prisma.skin.findFirst({ where: { id, ownerId: userId }, select: { id: true } });
    if (!owned) throw new NotFoundException('Skin not found.');
    const [row] = await this.prisma.$transaction([
      this.prisma.skin.update({ where: { id }, data: input, select: viewSelect }),
      // Going private ends everyone else's use of it; the owner keeps wearing theirs.
      ...(input.visibility === 'private'
        ? [
            this.prisma.user.updateMany({ where: { activeSkinId: id, NOT: { id: userId } }, data: { activeSkinId: null } }),
            this.prisma.minecraftAccount.updateMany({ where: { skinId: id, NOT: { userId } }, data: { skinId: null } }),
          ]
        : []),
    ]);
    return this.toView(row, userId, await this.activeSkinId(userId));
  }

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await this.prisma.skin.deleteMany({ where: { id, ownerId: userId } });
    if (deleted.count === 0) throw new NotFoundException('Skin not found.');
  }

  /**
   * Makes a game account wear a skin (own, or public from the community) or, with null, takes it off.
   * Skins belong to game accounts: `accountId` picks one, otherwise the account shown on the profile (or the
   * first linked one). The profile skin (`activeSkinId`) follows the profile account.
   */
  async use(userId: string, skinId: string | null, accountId?: string): Promise<{ activeSkinId: string | null; accountId: string | null }> {
    if (skinId) {
      const skin = await this.prisma.skin.findUnique({ where: { id: skinId }, select: { ownerId: true, visibility: true } });
      if (!skin || (skin.visibility !== 'public' && skin.ownerId !== userId)) throw new NotFoundException('Skin not found.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { displaySkinId: true, activeSkinId: true } });
    const account = accountId
      ? await this.prisma.minecraftAccount.findFirst({ where: { id: accountId, userId }, select: { id: true } })
      : user?.displaySkinId
        ? { id: user.displaySkinId }
        : await this.prisma.minecraftAccount.findFirst({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true } });
    if (!account) {
      if (accountId) throw new NotFoundException('Minecraft account not found.');
      if (skinId) throw new BadRequestException('Link a Minecraft account first: skins belong to a game account.');
      await this.prisma.user.update({ where: { id: userId }, data: { activeSkinId: null } });
      return { activeSkinId: null, accountId: null };
    }
    const isProfileAccount = account.id === (user?.displaySkinId ?? account.id);
    await this.prisma.$transaction([
      this.prisma.minecraftAccount.update({ where: { id: account.id }, data: { skinId } }),
      ...(isProfileAccount ? [this.prisma.user.update({ where: { id: userId }, data: { activeSkinId: skinId } })] : []),
    ]);
    return { activeSkinId: isProfileAccount ? skinId : (user?.activeSkinId ?? null), accountId: account.id };
  }
}
