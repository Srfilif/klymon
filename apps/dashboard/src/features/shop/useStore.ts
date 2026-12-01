import { useCallback } from 'react';
import type { Cosmetic, Inventory } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { useApiResource } from '../../core/useApiResource';

export interface StoreState {
  catalog: Cosmetic[];
  inventory: Inventory;
  balance: number;
  /** Lifetime points: the level is derived from them (same curve as the server). */
  lifetime: number;
}

/**
 * Use-cases of the shop and inventory in one place: load everything, buy,
 * equip. Pages stay presentational and only call these functions.
 */
export function useStore() {
  const { client } = useSession();
  const resource = useApiResource<StoreState>(async (api) => {
    const [catalog, inventory, wallet] = await Promise.all([api.catalog(), api.inventory(), api.wallet()]);
    return { catalog, inventory, balance: wallet.balance, lifetime: wallet.lifetime ?? 0 };
  });
  const { setData, reload } = resource;

  const purchase = useCallback(
    async (item: Cosmetic): Promise<void> => {
      await client.purchase(item.id);
      await reload();
    },
    [client, reload],
  );

  const claim = useCallback(
    async (item: Cosmetic): Promise<void> => {
      await client.claim(item.id);
      await reload();
    },
    [client, reload],
  );

  /** Equips `cosmeticId` in `slot`, or empties the slot when null. */
  const equip = useCallback(
    async (slot: string, cosmeticId: string | null): Promise<void> => {
      const equipped = await client.equip(slot, cosmeticId);
      setData((current) => (current ? { ...current, inventory: { ...current.inventory, equipped } } : current));
    },
    [client, setData],
  );

  return { ...resource, purchase, claim, equip };
}
