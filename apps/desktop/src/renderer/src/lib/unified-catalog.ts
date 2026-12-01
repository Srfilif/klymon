import type { CosmeticModel, PlatformInventoryModel, PlatformWalletModel } from '@klymon/shared-types';
import { invoke, useAsync, useEvent } from './api';
import { useProgressionProfile } from './progression';
import { usePlatform } from './platform';

/**
 * The single catalog: ownership, loadout and balance come from the Klymon
 * account. Signed out there is nothing to show (pages are gated by RequireKlymon).
 */
export function useUnifiedCatalog() {
  const profile = useProgressionProfile();
  const { status } = usePlatform();
  const signedIn = Boolean(status?.signedIn);
  const base = useAsync<CosmeticModel[]>(() => invoke('progression:catalog'), []);
  const inventory = useAsync<PlatformInventoryModel | null>(
    async () => {
      if (!signedIn) return null;
      return invoke('platform:inventory');
    },
    [signedIn],
  );
  const wallet = useAsync<PlatformWalletModel | null>(() => (signedIn ? invoke('platform:wallet') : Promise.resolve(null)), [signedIn]);

  const level = profile.data?.level.level ?? 1;
  const balance = wallet.data?.balance ?? 0;
  const ownedIds = new Set((inventory.data?.owned ?? []).map((item) => item.id));
  const items = signedIn
    ? (base.data ?? []).map((entry) => {
        const owned = ownedIds.has(entry.id);
        const lockedReason = entry.questUnlock && !owned ? 'quest' : level < entry.minLevel ? 'level' : !owned && balance < entry.price ? 'funds' : null;
        const equipped = inventory.data?.equipped[entry.slot] === entry.id;
        return { ...entry, owned, equipped, lockedReason } as CosmeticModel;
      })
    : [];

  const reload = (): void => {
    base.reload();
    inventory.reload();
    wallet.reload();
    profile.reload();
  };
  useEvent('data:changed', ({ scope }) => {
    if (scope === 'progression') reload();
  });

  /** The account is the only truth: no local fallback. */
  const equip = async (slot: string, id: string | null): Promise<void> => {
    await invoke('platform:equip', { slot, id });
    reload();
  };
  const buy = async (id: string): Promise<void> => {
    const free = (base.data ?? []).find((entry) => entry.id === id)?.price === 0;
    await invoke(free ? 'platform:claim' : 'platform:purchase', { id });
    reload();
  };

  return {
    signedIn,
    items,
    balance,
    profile,
    loading: base.loading || (signedIn && (inventory.loading || wallet.loading)),
    error: base.error ?? inventory.error ?? wallet.error,
    reload,
    equip,
    buy,
  };
}
