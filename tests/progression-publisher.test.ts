import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildSnapshot, ProgressionPublisher } from '../apps/desktop/src/main/services/progression-publisher';

const text = { es: 'Hola', en: 'Hi' };
const quest = { id: 'q1', kind: 'daily', metric: 'play_minutes', target: 30, points: 50, name: text, description: text, windowKey: '2026-11-27', progress: 12, completed: false, claimed: false };

const reader = {
  profile: () =>
    ({
      balance: 90,
      lifetimePoints: 1500,
      spentPoints: 300,
      level: { level: 4, lifetimePoints: 1500, intoLevel: 120.4, neededForLevel: 399.6, fraction: 0.3 },
      playSeconds: 7200,
      sessions: 9,
      daysUsed: 5,
      streakCount: 2,
      firstSeenAt: '2026-01-01',
      identity: { rankId: 'klymon', rankPrefix: '[K]', rankColor: '#fff', ownedRankIds: [], ownedTitleIds: ['rookie'], titleId: 'rookie', titleText: text },
      loadout: { cape: 'c1' },
      inventoryCount: 1,
      integrityOk: true,
      localOnly: true,
    }) as never,
  quests: () => ({ daily: [quest], weekly: [], achievements: [{ ...quest, id: 'a1', kind: 'achievement', cosmeticId: 'c1' }] }) as never,
  claimQuest: () => ({}) as never,
  setTitle: () => ({}) as never,
  awardsToReport: () => [],
  daily: () => ({ dayKey: '2026-11-28', claimed: false, streak: 2, nextReward: 30, canClaim: true }),
  claimDaily: () => ({}) as never,
  syncFromAccount: () => undefined,
  catalog: () =>
    [{ id: 'c1', slot: 'cape', rarity: 'rare', name: text, description: text, price: 800, minLevel: 3, visual: {}, addedIn: '0.1', owned: true, equipped: true, lockedReason: null }] as never,
};

describe('buildSnapshot', () => {
  it('reduces the local state to display data the platform accepts', () => {
    const snapshot = buildSnapshot(reader, new Date('2026-11-27T12:00:00Z'));
    expect(snapshot.version).toBe(1);
    expect(snapshot.reportedAt).toBe('2026-11-27T12:00:00.000Z');
    expect(snapshot.profile).toEqual(expect.objectContaining({ level: 4, intoLevel: 120, neededForLevel: 400, playSeconds: 7200, rankPrefix: '[K]', title: text }));
    expect(snapshot.quests.achievements[0]).toEqual(expect.objectContaining({ cosmeticId: 'c1' }));
    expect(snapshot.quests.daily[0]).not.toHaveProperty('windowKey');
    expect(snapshot.shop.catalog[0]).not.toHaveProperty('visual');
    expect(snapshot.shop.loadout).toEqual({ cape: 'c1' });
  });
});

describe('ProgressionPublisher', () => {
  afterEach(() => vi.useRealTimers());
  const logger = { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() };

  it('merges a burst of changes into one upload and skips it when signed out', async () => {
    vi.useFakeTimers();
    const publishProgression = vi.fn(async () => ({ updatedAt: 'x' }));
    const pendingQuestClaims = vi.fn(async () => []);
    const signedIn = { value: true };
    const publisher = new ProgressionPublisher({
      progression: reader,
      platform: { status: () => ({ signedIn: signedIn.value }), getClient: () => ({ publishProgression, pendingQuestClaims, progression: async () => ({}), wallet: async () => ({ balance: 0 }) }) } as never,
      logger: logger as never,
      debounceMs: 1000,
    });
    publisher.schedule();
    publisher.schedule();
    publisher.schedule();
    await vi.advanceTimersByTimeAsync(1100);
    expect(publishProgression).toHaveBeenCalledTimes(1);

    signedIn.value = false;
    publisher.schedule();
    await vi.advanceTimersByTimeAsync(2000);
    expect(publishProgression).toHaveBeenCalledTimes(1);
    expect(await publisher.flush()).toBe(false);
  });

  it('survives a failing upload', async () => {
    const publisher = new ProgressionPublisher({
      progression: reader,
      platform: { status: () => ({ signedIn: true }), getClient: () => ({ pendingQuestClaims: async () => [], progression: async () => ({}), wallet: async () => ({ balance: 0 }), publishProgression: async () => { throw new Error('offline'); } }) } as never,
      logger: logger as never,
    });
    expect(await publisher.flush()).toBe(false);
    expect(logger.warn).toHaveBeenCalled();
  });
});

describe('web quest claims', () => {
  it('applies each requested claim, acknowledges it and then publishes the new state', async () => {
    const claimQuest = vi.fn((id: string) => {
      if (id === 'bad') throw new Error('not claimable');
      return {} as never;
    });
    const ackQuestClaim = vi.fn(async () => undefined);
    const publishProgression = vi.fn(async () => ({ updatedAt: 'x' }));
    const logger = { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() };
    const publisher = new ProgressionPublisher({
      progression: { ...reader, claimQuest },
      platform: {
        status: () => ({ signedIn: true }),
        getClient: () => ({ pendingQuestClaims: async () => [{ id: 'c1', questId: 'q1' }, { id: 'c2', questId: 'bad' }], progression: async () => ({}), wallet: async () => ({ balance: 0 }), ackQuestClaim, publishProgression }),
      } as never,
      logger: logger as never,
    });
    expect(await publisher.flush()).toBe(true);
    expect(claimQuest).toHaveBeenCalledWith('q1');
    expect(ackQuestClaim).toHaveBeenNthCalledWith(1, 'c1', true);
    expect(ackQuestClaim).toHaveBeenNthCalledWith(2, 'c2', false);
    expect(publishProgression).toHaveBeenCalledTimes(1);
  });
});

describe('web title request', () => {
  it('applies the title the web asked for ("-" removes it) before publishing', async () => {
    const setTitle = vi.fn(() => ({}) as never);
    const publishProgression = vi.fn(async () => ({ updatedAt: 'x' }));
    const request = { value: 'explorer' };
    const publisher = new ProgressionPublisher({
      progression: { ...reader, setTitle },
      platform: { status: () => ({ signedIn: true }), getClient: () => ({ pendingQuestClaims: async () => [], progression: async () => ({ titleRequest: request.value }), wallet: async () => ({ balance: 0 }), publishProgression }) } as never,
      logger: { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() } as never,
    });
    await publisher.flush();
    request.value = '-';
    await publisher.flush();
    expect(setTitle).toHaveBeenNthCalledWith(1, 'explorer');
    expect(setTitle).toHaveBeenNthCalledWith(2, null);
  });
});

describe('web daily reward', () => {
  it('routes the "daily" claim to the streak reward, not to a quest', async () => {
    const claimDaily = vi.fn(() => ({}) as never);
    const claimQuest = vi.fn(() => ({}) as never);
    const publisher = new ProgressionPublisher({
      progression: { ...reader, claimDaily, claimQuest },
      platform: {
        status: () => ({ signedIn: true }),
        getClient: () => ({ pendingQuestClaims: async () => [{ id: 'c1', questId: 'daily' }], ackQuestClaim: async () => undefined, progression: async () => ({}), wallet: async () => ({ balance: 0 }), publishProgression: async () => ({ updatedAt: 'x' }) }),
      } as never,
      logger: { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() } as never,
    });
    await publisher.flush();
    expect(claimDaily).toHaveBeenCalledTimes(1);
    expect(claimQuest).not.toHaveBeenCalled();
  });
});

describe('play sessions', () => {
  it('reports finished sessions (which Minecraft account played) before publishing', async () => {
    const reportPlaySessions = vi.fn(async () => ({ stored: 1 }));
    const session = { id: 's1', accountUuid: 'u', accountName: 'Steve_Real', accountKind: 'offline' as const, instance: 'Klymon Client', startedAt: '2026-11-28T10:00:00.000Z', seconds: 900 };
    const publisher = new ProgressionPublisher({
      progression: reader,
      platform: {
        status: () => ({ signedIn: true }),
        getClient: () => ({ pendingQuestClaims: async () => [], progression: async () => ({}), wallet: async () => ({ balance: 0 }), reportPlaySessions, publishProgression: async () => ({ updatedAt: 'x' }) }),
      } as never,
      logger: { warn: vi.fn(), info: vi.fn(), debug: vi.fn(), error: vi.fn() } as never,
      playSessions: () => [session],
    });
    expect(await publisher.flush()).toBe(true);
    expect(reportPlaySessions).toHaveBeenCalledWith([session]);
  });
});
