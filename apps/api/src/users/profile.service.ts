import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { UsersService, type PublicUser } from '../identity/users.service';
import { PrismaService } from '../prisma/prisma.service';
import { MAX_ALIASES, type UpdateProfileInput } from './dto/profile.dto';

export interface UserAlias {
  id: string;
  alias: string;
  createdAt: Date;
}

export interface ProfileStats {
  memberSince: Date;
  cosmeticsOwned: number;
  addonsPublished: number;
  minecraftLinked: number;
  /** From the launcher's last report; null until the player syncs. */
  level: number | null;
  playSeconds: number | null;
}

export interface ProfileInventory {
  equipped: Record<string, string>;
  items: Array<{ id: string; name: string; slot: string; rarity: string }>;
}

export interface PublicProfile {
  id: string;
  username: string;
  bio: string | null;
  banner: string | null;
  skinPose: string;
  createdAt: Date;
  minecraftAccounts: Array<{ username: string; kind: string; verified: boolean }>;
  displaySkin: { uuid: string; username: string; kind: string } | null;
  /** Klymon library skin worn by the owner; only present when that skin is public. */
  klymonSkin: { id: string; name: string; model: string } | null;
  /** Null unless the owner chose to show it. */
  stats: ProfileStats | null;
  inventory: ProfileInventory | null;
}

/** Level and play time from the launcher's report, tolerating a missing or odd snapshot. */
function reportedStats(data: unknown): { level: number | null; playSeconds: number | null } {
  const profile = (data as { profile?: { level?: unknown; playSeconds?: unknown } } | null | undefined)?.profile;
  return {
    level: typeof profile?.level === 'number' ? profile.level : null,
    playSeconds: typeof profile?.playSeconds === 'number' ? profile.playSeconds : null,
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Profile presentation, privacy and aliases: everything a player controls about how others see them. */
@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
  ) {}

  async update(userId: string, input: UpdateProfileInput): Promise<PublicUser> {
    if (input.displaySkinId) {
      const owned = await this.prisma.minecraftAccount.findFirst({ where: { id: input.displaySkinId, userId }, select: { id: true } });
      if (!owned) throw new BadRequestException('That Minecraft account is not linked to your profile.');
    }
    const updated = await this.users.updateFields(userId, input);
    if (input.displaySkinId !== undefined) {
      // The profile skin is the skin worn by the account shown on the profile.
      const worn = input.displaySkinId ? await this.prisma.minecraftAccount.findFirst({ where: { id: input.displaySkinId, userId }, select: { skinId: true } }) : null;
      return this.users.updateFields(userId, { activeSkin: worn?.skinId ? { connect: { id: worn.skinId } } : { disconnect: true } });
    }
    return updated;
  }

  listAliases(userId: string): Promise<UserAlias[]> {
    return this.prisma.userAlias.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
      select: { id: true, alias: true, createdAt: true },
    });
  }

  async addAlias(userId: string, alias: string): Promise<UserAlias> {
    if ((await this.prisma.userAlias.count({ where: { userId } })) >= MAX_ALIASES) {
      throw new ConflictException(`You can have up to ${MAX_ALIASES} aliases.`);
    }
    const key = alias.toLowerCase();
    const clash = await this.prisma.user.findFirst({ where: { username: { equals: alias, mode: 'insensitive' } }, select: { id: true } });
    if (clash) throw new ConflictException('That name is already taken.');
    try {
      return await this.prisma.userAlias.create({
        data: { userId, alias, aliasKey: key },
        select: { id: true, alias: true, createdAt: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That name is already taken.');
      }
      throw error;
    }
  }

  async removeAlias(userId: string, aliasId: string): Promise<void> {
    const removed = await this.prisma.userAlias.deleteMany({ where: { id: aliasId, userId } });
    if (removed.count === 0) throw new NotFoundException('Alias not found.');
  }

  /**
   * Public profile by user id, username or alias. Private or deactivated
   * profiles are indistinguishable from missing ones (null).
   */
  async publicProfile(identifier: string): Promise<PublicProfile | null> {
    const trimmed = identifier.trim();
    const where: Prisma.UserWhereInput = UUID_RE.test(trimmed)
      ? { id: trimmed }
      : { OR: [{ username: trimmed }, { aliases: { some: { aliasKey: trimmed.toLowerCase() } } }] };
    const row = await this.prisma.user.findFirst({
      where: { ...where, profilePublic: true, disabledAt: null },
      select: {
        id: true,
        username: true,
        bio: true,
        banner: true,
        createdAt: true,
        showInventory: true,
        showStats: true,
        skinPose: true,
        minecraft: { select: { username: true, kind: true, verifiedAt: true }, orderBy: { createdAt: 'asc' } },
        displaySkin: { select: { uuid: true, username: true, kind: true } },
        activeSkin: { select: { id: true, name: true, model: true, visibility: true } },
        loadout: { select: { equipped: true } },
        cosmetics: { select: { cosmetic: { select: { id: true, name: true, slot: true, rarity: true } } }, orderBy: { createdAt: 'asc' } },
        progression: { select: { data: true } },
        _count: { select: { cosmetics: true, addons: true, minecraft: true } },
      },
    });
    if (!row) return null;
    const equipped: Record<string, string> = {};
    for (const [slot, id] of Object.entries((row.loadout?.equipped ?? {}) as Record<string, unknown>)) {
      if (typeof id === 'string') equipped[slot] = id;
    }
    return {
      id: row.id,
      username: row.username,
      bio: row.bio,
      banner: row.banner,
      skinPose: row.skinPose,
      createdAt: row.createdAt,
      minecraftAccounts: row.minecraft.map((entry) => ({ username: entry.username, kind: entry.kind, verified: entry.verifiedAt !== null })),
      displaySkin: row.displaySkin,
      klymonSkin:
        row.activeSkin && row.activeSkin.visibility === 'public'
          ? { id: row.activeSkin.id, name: row.activeSkin.name, model: row.activeSkin.model }
          : null,
      stats: row.showStats
        ? {
            memberSince: row.createdAt,
            cosmeticsOwned: row._count.cosmetics,
            addonsPublished: row._count.addons,
            minecraftLinked: row._count.minecraft,
            ...reportedStats(row.progression?.data),
          }
        : null,
      inventory: row.showInventory ? { equipped, items: row.cosmetics.map((entry) => entry.cosmetic) } : null,
    };
  }
}
