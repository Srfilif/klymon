import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate, labelFor, RARITY_LABEL, SLOT_LABEL } from '../../core/format';
import { useAction } from '../../core/useAction';
import { useToast } from '../../core/toast';
import { Alert, Badge, Button, CosmeticArt, EmptyState, Loading, PageHeader, Section, cx } from '../../ui';
import { useStore } from '../shop/useStore';
import { useProgression } from '../progress/useProgression';
import { useSession } from '../../core/session';

export function InventoryPage(): React.JSX.Element {
  const store = useStore();
  const { client } = useSession();
  const progression = useProgression();
  const { notify } = useToast();
  const action = useAction();
  const [slot, setSlot] = useState('');

  const owned = store.data?.inventory.owned ?? [];
  const equipped = store.data?.inventory.equipped ?? {};
  const slots = useMemo(() => [...new Set(owned.map((item) => item.slot))].sort(), [owned]);
  const visible = owned.filter((item) => (slot ? item.slot === slot : true));

  const titles = progression.data?.snapshot?.titles;
  const requested = progression.data?.titleRequest ?? null;
  const activeTitle = requested ? (requested === '-' ? null : requested) : (titles?.activeId ?? null);

  const setTitle = (id: string | null): void => {
    void action.run(async () => {
      await client.requestTitle(id);
      await progression.reload();
      notify('Título solicitado: el launcher lo aplicará en menos de un minuto.');
    });
  };

  if (!store.data) return store.error ? <Alert tone="danger">{store.error}</Alert> : <Loading />;

  const toggle = (itemSlot: string, id: string): void => {
    void action.run(async () => {
      const isEquipped = equipped[itemSlot] === id;
      await store.equip(itemSlot, isEquipped ? null : id);
      notify(isEquipped ? 'Cosmético retirado.' : 'Cosmético equipado.');
    });
  };

  return (
    <div className="stack">
      <PageHeader title="Inventario" description="Tus cosméticos y lo que llevas equipado en el cliente." actions={<Link className="button small primary" to="/shop">Ir a la tienda</Link>} />
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}

      {titles && titles.owned.length > 0 ? (
        <Section id="titles" title="Títulos" description="Se muestra junto a tu nombre. Se aplica cuando el launcher sincroniza.">
          <div className="tabs" role="group" aria-label="Títulos">
            {titles.owned.map((title) => (
              <button key={title.id} type="button" className={cx('tab', activeTitle === title.id && 'is-active')} disabled={action.busy} onClick={() => setTitle(activeTitle === title.id ? null : title.id)}>
                <span style={{ color: title.color }}>{title.text.es}</span>
                {activeTitle === title.id ? ' ✓' : ''}
              </button>
            ))}
          </div>
          {requested ? <p className="muted">Cambio pendiente de aplicar en el launcher.</p> : null}
        </Section>
      ) : null}

      {owned.length === 0 ? (
        <EmptyState title="Tu inventario está vacío" action={<Link className="button primary" to="/shop">Explorar la tienda</Link>}>
          Compra tu primer cosmético con los puntos del monedero.
        </EmptyState>
      ) : (
        <>
          <Section id="loadout" title="Equipado ahora" description="Un cosmético por tipo. Se aplica la próxima vez que abras el cliente.">
            {Object.keys(equipped).length === 0 ? <p className="muted">No llevas nada equipado.</p> : null}
            <ul className="loadout">
              {Object.entries(equipped).map(([equippedSlot, id]) => {
                const item = owned.find((entry) => entry.id === id);
                if (!item) return null;
                return (
                  <li key={equippedSlot} className="loadout-slot">
                    <CosmeticArt rarity={item.rarity} slot={item.slot} />
                    <div>
                      <small className="muted">{labelFor(SLOT_LABEL, equippedSlot)}</small>
                      <strong>{item.name}</strong>
                    </div>
                    <Button size="sm" onClick={() => toggle(equippedSlot, id)} disabled={action.busy}>Quitar</Button>
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section id="owned" title={`Tus cosméticos (${owned.length})`}>
            <div className="tabs" role="tablist" aria-label="Filtrar por tipo">
              <button type="button" role="tab" aria-selected={slot === ''} className={cx('tab', slot === '' && 'is-active')} onClick={() => setSlot('')}>Todos</button>
              {slots.map((value) => (
                <button key={value} type="button" role="tab" aria-selected={slot === value} className={cx('tab', slot === value && 'is-active')} onClick={() => setSlot(value)}>
                  {labelFor(SLOT_LABEL, value)}
                </button>
              ))}
            </div>
            <ul className="shop-grid">
              {visible.map((item) => {
                const on = equipped[item.slot] === item.id;
                return (
                  <li key={item.id} className={`shop-card rarity-${item.rarity}`}>
                    <CosmeticArt rarity={item.rarity} slot={item.slot} />
                    <div className="shop-info">
                      <h3>{item.name}</h3>
                      <div className="row-meta">
                        <Badge>{labelFor(RARITY_LABEL, item.rarity)}</Badge>
                        <Badge>{labelFor(SLOT_LABEL, item.slot)}</Badge>
                        {on ? <Badge tone="ok">Equipado</Badge> : null}
                      </div>
                      <p className="muted">{item.source === 'purchase' ? 'Comprado' : item.source === 'import' ? 'Del launcher' : item.source === 'free' ? 'Gratis' : 'Regalo'} el {formatDate(item.acquiredAt)}</p>
                    </div>
                    <div className="shop-foot">
                      <span />
                      <Button size="sm" variant={on ? 'default' : 'primary'} onClick={() => toggle(item.slot, item.id)} disabled={action.busy}>
                        {on ? 'Quitar' : 'Equipar'}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        </>
      )}
    </div>
  );
}
