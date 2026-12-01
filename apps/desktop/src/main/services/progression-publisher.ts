import type { LauncherLogger } from '@klymon/core';
import { TITLES } from '@klymon/progression';
import type { ProgressionSnapshot } from '@klymon/api-client';
import type { ProgressionService } from './progression';
import type { PlatformAuthService } from './platform';

type Reader = Pick<ProgressionService, 'profile' | 'quests' | 'catalog' | 'claimQuest' | 'setTitle' | 'awardsToReport' | 'syncFromAccount' | 'daily' | 'claimDaily'>;

const quest = (state: ReturnType<Reader['quests']>['daily'][number]) => ({
  id: state.id,
  kind: state.kind,
  metric: state.metric,
  name: state.name,
  description: state.description,
  target: state.target,
  points: state.points,
  progress: state.progress,
  completed: state.completed,
  claimed: state.claimed,
  ...(state.cosmeticId ? { cosmeticId: state.cosmeticId } : {}),
});

/** Plain-data view of the local progression, shaped for the platform. */
export function buildSnapshot(progression: Reader, now = new Date()): ProgressionSnapshot {
  const profile = progression.profile();
  const quests = progression.quests();
  return {
    version: 1,
    reportedAt: now.toISOString(),
    profile: {
      level: profile.level.level,
      intoLevel: Math.round(profile.level.intoLevel),
      neededForLevel: Math.round(profile.level.neededForLevel),
      balance: profile.balance,
      lifetimePoints: profile.lifetimePoints,
      spentPoints: profile.spentPoints,
      playSeconds: profile.playSeconds,
      sessions: profile.sessions,
      daysUsed: profile.daysUsed,
      streakCount: profile.streakCount,
      title: profile.identity.titleText,
      rankPrefix: profile.identity.rankPrefix,
    },
    quests: { daily: quests.daily.map(quest), weekly: quests.weekly.map(quest), achievements: quests.achievements.map(quest) },
    daily: (({ canClaim, claimed, streak, nextReward }) => ({ canClaim, claimed, streak, nextReward }))(progression.daily()),
    titles: {
      owned: TITLES.filter((title) => profile.identity.ownedTitleIds.includes(title.id)).map((title) => ({ id: title.id, text: title.text, color: title.color })),
      activeId: profile.identity.titleId,
    },
    shop: {
      catalog: progression.catalog().map((item) => ({
        id: item.id,
        slot: item.slot,
        rarity: item.rarity,
        name: item.name,
        description: item.description,
        price: item.price,
        minLevel: item.minLevel,
        owned: item.owned,
        equipped: item.equipped,
        lockedReason: item.lockedReason,
      })),
      loadout: profile.loadout,
    },
  };
}

export interface PlaySessionReport {
  id: string;
  accountUuid: string;
  accountName: string;
  accountKind: 'microsoft' | 'offline' | 'manual';
  instance: string;
  startedAt: string;
  seconds: number;
}

export interface PublisherDeps {
  progression: Reader;
  platform: Pick<PlatformAuthService, 'status' | 'getClient'>;
  logger: LauncherLogger;
  /** Quiet period that merges bursts of changes (a session end touches several things). */
  debounceMs?: number;
  /** Recent finished sessions to report (the server dedupes by id). */
  playSessions?: () => PlaySessionReport[];
}

/**
 * Keeps the platform copy of stats, quests and shop state current. Fire and
 * forget: a failure (offline, signed out) only logs, and the next change retries.
 */
export class ProgressionPublisher {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private poller: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly deps: PublisherDeps) {}

  schedule(): void {
    if (this.timer || !this.deps.platform.status().signedIn) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.deps.debounceMs ?? 4000);
    this.timer.unref?.();
  }

  /** Checks the web for claim requests now and then (the dashboard cannot reach into the launcher). */
  start(intervalMs = 60_000): void {
    if (this.poller) return;
    this.poller = setInterval(() => void this.flush(), intervalMs);
    this.poller.unref?.();
  }

  stop(): void {
    if (this.poller) clearInterval(this.poller);
    this.poller = null;
  }

  /** Applies quest claims requested from the dashboard. Each one is acknowledged, applied or not. */
  private async applyWebClaims(): Promise<void> {
    const client = this.deps.platform.getClient();
    for (const claim of await client.pendingQuestClaims()) {
      let ok = true;
      try {
        if (claim.questId === 'daily') this.deps.progression.claimDaily();
        else this.deps.progression.claimQuest(claim.questId);
      } catch (error) {
        ok = false;
        this.deps.logger.warn('platform', `Web quest claim ${claim.questId} was not applied: ${error instanceof Error ? error.message : String(error)}`);
      }
      await client.ackQuestClaim(claim.id, ok);
    }
  }

  /** Applies a title the web asked for (an unknown or locked one is simply dropped). */
  private async applyWebTitle(): Promise<void> {
    const { titleRequest } = await this.deps.platform.getClient().progression();
    if (!titleRequest) return;
    try {
      this.deps.progression.setTitle(titleRequest === '-' ? null : titleRequest);
    } catch (error) {
      this.deps.logger.warn('platform', `Web title ${titleRequest} was not applied: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** Reports finished play sessions (which Minecraft account played, when and how long). Idempotent by id; failures are retried next flush. */
  private async syncPlaySessions(): Promise<void> {
    const sessions = this.deps.playSessions?.() ?? [];
    if (sessions.length > 0) await this.deps.platform.getClient().reportPlaySessions(sessions.slice(0, 50));
  }

  /** Sends earned points to the account wallet and mirrors the server balance back. */
  private async syncWallet(): Promise<void> {
    const awards = this.deps.progression.awardsToReport();
    const client = this.deps.platform.getClient();
    const wallet = awards.length > 0 ? await client.reportAwards(awards.slice(0, 100)) : await client.wallet();
    if (typeof wallet.lifetime === 'number') this.deps.progression.syncFromAccount({ balance: wallet.balance, lifetime: wallet.lifetime });
  }

  async flush(): Promise<boolean> {
    if (!this.deps.platform.status().signedIn) return false;
    try {
      // Wallet first: the local level mirrors the server, and titles/claims depend on it.
      await this.syncWallet();
      await this.applyWebClaims();
      await this.applyWebTitle();
      await this.syncPlaySessions().catch((error: unknown) => this.deps.logger.warn('platform', `Play sessions not reported: ${error instanceof Error ? error.message : String(error)}`));
      await this.syncWallet(); // claims just earned points: report them so the published state matches the server
      await this.deps.platform.getClient().publishProgression(buildSnapshot(this.deps.progression));
      return true;
    } catch (error) {
      this.deps.logger.warn('platform', `Could not publish progression: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }
}
