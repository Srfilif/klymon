import { Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { compare, hash } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

const BCRYPT_COST = 12;

const publicSelect = {
  id: true,
  username: true,
  email: true,
  emailVerifiedAt: true,
  bio: true,
  banner: true,
  skinPose: true,
  displaySkinId: true,
  activeSkinId: true,
  profilePublic: true,
  showInventory: true,
  showStats: true,
  totpEnabledAt: true,
  createdAt: true,
} as const;

export interface PublicUser {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  bio: string | null;
  banner: string | null;
  skinPose: string;
  displaySkinId: string | null;
  activeSkinId: string | null;
  profilePublic: boolean;
  showInventory: boolean;
  showStats: boolean;
  twoFactorEnabled: boolean;
  createdAt: Date;
}

interface PublicRow {
  id: string;
  username: string;
  email: string;
  emailVerifiedAt: Date | null;
  bio: string | null;
  banner?: string | null;
  skinPose?: string;
  displaySkinId?: string | null;
  activeSkinId?: string | null;
  profilePublic?: boolean;
  showInventory?: boolean;
  showStats?: boolean;
  totpEnabledAt?: Date | null;
  createdAt: Date;
}

function toPublic(row: PublicRow): PublicUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    emailVerified: row.emailVerifiedAt !== null,
    bio: row.bio,
    banner: row.banner ?? null,
    skinPose: row.skinPose ?? 'idle',
    displaySkinId: row.displaySkinId ?? null,
    activeSkinId: row.activeSkinId ?? null,
    profilePublic: row.profilePublic ?? true,
    showInventory: row.showInventory ?? false,
    showStats: row.showStats ?? false,
    twoFactorEnabled: Boolean(row.totpEnabledAt),
    createdAt: row.createdAt,
  };
}

import { applyWelcomeGrants } from '../inventory/welcome-grants';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: { username: string; email: string; password: string }): Promise<PublicUser> {
    const row = await this.prisma.user.create({
      data: {
        username: input.username,
        email: input.email.toLowerCase(),
        passwordHash: await hash(input.password, BCRYPT_COST),
      },
      select: publicSelect,
    });
    // Best effort: a failed welcome gift must never block sign-up.
    await applyWelcomeGrants(this.prisma, row.id).catch(() => undefined);
    return toPublic(row);
  }

  findByIdentifier(identifier: string): Promise<{ id: string; passwordHash: string; disabledAt: Date | null } | null> {
    const trimmed = identifier.trim();
    if (trimmed.includes('@')) {
      return this.prisma.user.findUnique({
        where: { email: trimmed.toLowerCase() },
        select: { id: true, passwordHash: true, disabledAt: true },
      });
    }
    return this.prisma.user.findUnique({ where: { username: trimmed }, select: { id: true, passwordHash: true, disabledAt: true } });
  }

  async findPublicById(id: string): Promise<PublicUser | null> {
    const row = await this.prisma.user.findUnique({ where: { id }, select: publicSelect });
    return row ? toPublic(row) : null;
  }

  async setPassword(userId: string, password: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { passwordHash: await hash(password, BCRYPT_COST) } });
  }

  async setEmailVerified(userId: string): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { emailVerifiedAt: new Date() } });
  }

  verifyPassword(passwordHash: string, password: string): Promise<boolean> {
    return compare(password, passwordHash);
  }

  /** Applies a partial update and returns the refreshed public view (single query). */
  async updateFields(userId: string, data: Prisma.UserUpdateInput): Promise<PublicUser> {
    return toPublic(await this.prisma.user.update({ where: { id: userId }, data, select: publicSelect }));
  }

  /** Re-authentication gate for sensitive actions (email change, 2FA, account removal). */
  async assertPassword(userId: string, password: string): Promise<void> {
    const record = await this.prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!record || !(await compare(password, record.passwordHash))) {
      throw new UnauthorizedException('Password is incorrect.');
    }
  }
}
