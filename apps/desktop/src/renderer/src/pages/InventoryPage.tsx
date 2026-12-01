import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TITLES } from '@klymon/progression';
import { errorMessage, invoke } from '../lib/api';
import { useApp } from '../lib/app-context';
import { useI18n, type TranslationKey } from '../lib/i18n';
import { useUnifiedCatalog } from '../lib/unified-catalog';
import { KlymonGate } from '../components/klymon/KlymonGate';
import { CosmeticCard } from '../components/progression/CosmeticCard';
import { Badge } from '../components/ui/badge';
import { Alert, EmptyState, PageHeader, Spinner } from '../components/ui/misc';

/** Everything the player owns and can equip (cosmetics and titles), from the unified catalog: account when signed in, local otherwise. */
export function InventoryPage(): React.JSX.Element {
  const { t, language } = useI18n();
  const { toast } = useApp();
  const { signedIn, items, balance, profile, loading, error, equip, reload } = useUnifiedCatalog();
  const [busy, setBusy] = useState<string | null>(null);
  const [slot, setSlot] = useState('');

  const run = async (id: string, action: () => Promise<unknown>): Promise<void> => {
    setBusy(id);
    try {
      await action();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(null);
    }
  };

  const owned = items.filter((item) => item.owned);
  const equippedItems = owned.filter((item) => item.equipped);
  const slots = [...new Set(owned.map((item) => item.slot))].sort();
  const visible = owned.filter((item) => !slot || item.slot === slot);
  const identity = profile.data?.identity;
  const titles = TITLES.filter((title) => identity?.ownedTitleIds.includes(title.id));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('kacct.inventoryTitle')} subtitle={t('kacct.inventorySubtitle')} />
      {signedIn ? null : <KlymonGate />}
      {loading ? <Spinner label={t('common.loading')} /> : null}
      {error ? <Alert variant="warning">{error}</Alert> : null}

      {titles.length > 0 ? (
        <section className="flex flex-wrap items-center gap-1.5">
          {titles.map((title) => {
            const active = identity?.titleId === title.id;
            return (
              <button
                key={title.id}
                type="button"
                disabled={busy === title.id}
                onClick={() => void run(title.id, async () => { await invoke('progression:set-title', { titleId: active ? null : title.id }); reload(); })}
                className={`focus-ring rounded-md border px-2.5 py-1 text-xs ${active ? 'border-primary/60 bg-primary/15' : 'border-border/60 text-muted-foreground hover:text-foreground'}`}
              >
                {language === 'es' ? title.text.es : title.text.en}
                {active ? <Badge variant="success" className="ml-1.5">{t('kacct.equipped')}</Badge> : null}
              </button>
            );
          })}
        </section>
      ) : null}

      {!loading && owned.length === 0 ? (
        <EmptyState
          title={t('kacct.inventoryEmpty')}
          action={<Link to="/shop" className="focus-ring inline-flex h-8 items-center rounded-md border border-border px-3 text-xs font-medium hover:bg-muted">{t('nav.shop')}</Link>}
        />
      ) : null}
      {equippedItems.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold">{t('prog.shop.equipped')}</h2>
          <ul className="flex flex-wrap gap-2">
            {equippedItems.map((item) => (
              <li key={item.id} className="flex items-center gap-2 rounded-md border border-border/60 px-2.5 py-1.5 text-xs">
                <span className="text-muted-foreground">{t(`prog.slot.${item.slot}` as TranslationKey)}</span>
                <strong>{language === 'es' ? item.name.es : item.name.en}</strong>
                <button type="button" disabled={busy === item.id} onClick={() => void run(item.id, () => equip(item.slot, null))} className="focus-ring text-muted-foreground hover:text-foreground">×</button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {slots.length > 1 ? (
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {['', ...slots].map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={slot === value}
              onClick={() => setSlot(value)}
              className={`focus-ring rounded-md border px-2.5 py-1 text-xs ${slot === value ? 'border-primary/60 bg-primary/15' : 'border-border/60 text-muted-foreground hover:text-foreground'}`}
            >
              {value ? t(`prog.slot.${value}` as TranslationKey) : t('common.all')}
            </button>
          ))}
        </div>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <CosmeticCard
            key={item.id}
            cosmetic={item}
            balance={balance}
            busy={busy === item.id}
            onBuy={() => undefined}
            onEquip={(id) => void run(id, () => equip(item.slot, id))}
            onUnequip={(slot) => void run(item.id, () => equip(slot, null))}
          />
        ))}
      </div>
    </div>
  );
}
