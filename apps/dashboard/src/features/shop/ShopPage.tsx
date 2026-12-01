import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Cosmetic } from '@klymon/api-client';
import { Coins } from 'lucide-react';
import { formatPoints, labelFor, RARITY_LABEL, SLOT_LABEL } from '../../core/format';
import { useAction } from '../../core/useAction';
import { useToast } from '../../core/toast';
import { Alert, Badge, Button, ConfirmDialog, CosmeticArt, EmptyState, Field, Loading, PageHeader, SelectField, SwitchRow, type Tone } from '../../ui';
import { useStore } from './useStore';

const RARITY_TONE: Record<string, Tone> = { common: 'neutral', uncommon: 'ok', rare: 'info', epic: 'info', legendary: 'warn' };
const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export function ShopPage(): React.JSX.Element {
  const store = useStore();
  const { notify } = useToast();
  const buy = useAction();
  const [search, setSearch] = useState('');
  const [slot, setSlot] = useState('');
  const [rarity, setRarity] = useState('');
  const [hideOwned, setHideOwned] = useState(false);
  const [pending, setPending] = useState<Cosmetic | null>(null);

  const data = store.data;
  const level = data ? Math.max(1, Math.floor((1 + Math.sqrt(1 + data.lifetime / 12.5)) / 2)) : 1;
  const ownedIds = useMemo(() => new Set((data?.inventory.owned ?? []).map((item) => item.id)), [data]);
  const slots = useMemo(() => [...new Set((data?.catalog ?? []).map((item) => item.slot))].sort(), [data]);

  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (data?.catalog ?? [])
      .filter((item) => (slot ? item.slot === slot : true) && (rarity ? item.rarity === rarity : true))
      .filter((item) => (hideOwned ? !ownedIds.has(item.id) : true))
      .filter((item) => (term ? `${item.name} ${item.description ?? ''}`.toLowerCase().includes(term) : true))
      .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity) || a.price - b.price);
  }, [data, search, slot, rarity, hideOwned, ownedIds]);

  if (!data) return store.error ? <Alert tone="danger">{store.error}</Alert> : <Loading />;

  const confirm = (): void => {
    if (!pending) return;
    void buy.run(async () => {
      await store.purchase(pending);
      notify(`Has comprado ${pending.name}.`);
      setPending(null);
    });
  };

  return (
    <div className="stack">
      <PageHeader
        title="Tienda"
        description="Cosméticos para tu cliente. Se pagan con los puntos de tu monedero."
        actions={
          <Link className="balance-pill" to="/wallet" aria-label={`Saldo: ${formatPoints(data.balance)}`}>
            <Coins size={16} aria-hidden="true" /> {formatPoints(data.balance)}
          </Link>
        }
      />

      <div className="filters">
        <Field label="Buscar" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nombre o descripción" />
        <SelectField label="Tipo" value={slot} onChange={(event) => setSlot(event.target.value)}>
          <option value="">Todos</option>
          {slots.map((value) => <option key={value} value={value}>{labelFor(SLOT_LABEL, value)}</option>)}
        </SelectField>
        <SelectField label="Rareza" value={rarity} onChange={(event) => setRarity(event.target.value)}>
          <option value="">Todas</option>
          {RARITY_ORDER.map((value) => <option key={value} value={value}>{labelFor(RARITY_LABEL, value)}</option>)}
        </SelectField>
        <SwitchRow label="Ocultar lo que ya tengo" checked={hideOwned} onChange={setHideOwned} />
      </div>

      {items.length === 0 ? <EmptyState title="Nada que mostrar">Prueba con otros filtros.</EmptyState> : null}
      <ul className="shop-grid">
        {items.map((item) => {
          const owned = ownedIds.has(item.id);
          const missing = item.price - data.balance;
          const minLevel = item.minLevel ?? 1;
          const lowLevel = level < minLevel;
          return (
            <li key={item.id} className={`shop-card rarity-${item.rarity}`}>
              <CosmeticArt rarity={item.rarity} slot={item.slot} />
              <div className="shop-info">
                <h3>{item.name}</h3>
                <div className="row-meta">
                  <Badge tone={RARITY_TONE[item.rarity] ?? 'neutral'}>{labelFor(RARITY_LABEL, item.rarity)}</Badge>
                  <Badge>{labelFor(SLOT_LABEL, item.slot)}</Badge>
                </div>
                <p className="muted">{item.description || 'Sin descripción.'}</p>
              </div>
              <div className="shop-foot">
                <strong className="price">{item.price === 0 ? 'Gratis' : formatPoints(item.price)}</strong>
                {owned ? (
                  <Link className="button small" to="/inventory">En tu inventario</Link>
                ) : lowLevel ? (
                  <Badge>Nivel {minLevel}</Badge>
                ) : item.questUnlock ? (
                  <Badge>Se logra con un logro</Badge>
                ) : item.price === 0 ? (
                  <Button size="sm" variant="primary" disabled={buy.busy} onClick={() => void buy.run(async () => { await store.claim(item); notify(`Has reclamado ${item.name}.`); })}>
                    Reclamar
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" disabled={missing > 0} onClick={() => setPending(item)} title={missing > 0 ? `Te faltan ${formatPoints(missing)}` : undefined}>
                    {missing > 0 ? `Faltan ${missing}` : 'Comprar'}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {pending ? (
        <ConfirmDialog
          title={`Comprar ${pending.name}`}
          description={`Se descontarán ${formatPoints(pending.price)} de tu monedero. Te quedarán ${formatPoints(data.balance - pending.price)}.`}
          confirmLabel="Confirmar compra"
          busy={buy.busy}
          error={buy.error}
          onConfirm={confirm}
          onClose={() => { setPending(null); buy.clearError(); }}
        />
      ) : null}
    </div>
  );
}
