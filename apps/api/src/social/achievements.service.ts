import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

interface Facts {
  emailVerified: boolean;
  twoFactor: boolean;
  minecraftLinked: number;
  cosmeticsOwned: number;
  skins: number;
  friends: number;
  addons: number;
}

/** Every rule reads server-side data only; nothing here trusts the launcher. */
export const ACHIEVEMENTS: ReadonlyArray<{ id: string; name: string; description: string; earned: (f: Facts) => boolean }> = [
  { id: 'verified', name: 'Verified', description: 'Verify your email.', earned: (f) => f.emailVerified },
  { id: 'secured', name: 'Secured', description: 'Enable two-factor authentication.', earned: (f) => f.twoFactor },
  { id: 'linked', name: 'Linked', description: 'Link a Minecraft account.', earned: (f) => f.minecraftLinked > 0 },
  { id: 'first-purchase', name: 'First purchase', description: 'Own your first cosmetic.', earned: (f) => f.cosmeticsOwned > 0 },
  { id: 'collector', name: 'Collector', description: 'Own 10 cosmetics.', earned: (f) => f.cosmeticsOwned >= 10 },
  { id: 'skin-artist', name: 'Skin artist', description: 'Upload a skin.', earned: (f) => f.skins > 0 },
  { id: 'social', name: 'Social', description: 'Make your first friend.', earned: (f) => f.friends > 0 },
  { id: 'publisher', name: 'Publisher', description: 'Create an addon.', earned: (f) => f.addons > 0 },
];

export interface AchievementView {
  id: string;
  name: string;
  description: string;
  unlockedAt: Date | null;
}

@Injectable()
export class AchievementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Evaluates the rules, persists new unlocks once (notifying), returns the full list. */
  async list(userId: string): Promise<AchievementView[]> {
    const [user, minecraftLinked, cosmeticsOwned, skins, friends, addons, unlocked] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { emailVerifiedAt: true, totpEnabledAt: true } }),
      this.prisma.minecraftAccount.count({ where: { userId } }),
      this.prisma.userCosmetic.count({ where: { userId } }),
      this.prisma.skin.count({ where: { ownerId: userId } }),
      this.prisma.friendship.count({ where: { status: 'accepted', OR: [{ requesterId: userId }, { addresseeId: userId }] } }),
      this.prisma.addon.count({ where: { authorId: userId } }),
      this.prisma.achievementUnlock.findMany({ where: { userId } }),
    ]);
    const facts: Facts = {
      emailVerified: !!user?.emailVerifiedAt,
      twoFactor: !!user?.totpEnabledAt,
      minecraftLinked,
      cosmeticsOwned,
      skins,
      friends,
      addons,
    };
    const have = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));
    for (const a of ACHIEVEMENTS) {
      if (have.has(a.id) || !a.earned(facts)) continue;
      // The unique (userId, achievementId) index makes a concurrent double-evaluation harmless.
      const created = await this.prisma.achievementUnlock.createMany({ data: [{ userId, achievementId: a.id }], skipDuplicates: true });
      if (created.count > 0) {
        have.set(a.id, new Date());
        await this.notifications.notify(userId, 'achievement', `Achievement unlocked: ${a.name}`, a.description);
      }
    }
    return ACHIEVEMENTS.map((a) => ({ id: a.id, name: a.name, description: a.description, unlockedAt: have.get(a.id) ?? null }));
  }
}
