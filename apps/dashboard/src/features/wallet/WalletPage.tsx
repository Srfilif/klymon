import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { formatDateTime, formatPoints, walletLabel } from '../../core/format';
import { useApiResource } from '../../core/useApiResource';
import { Alert, EmptyState, Loading, PageHeader, Stat, cx } from '../../ui';

type Filter = 'all' | 'in' | 'out';

export function WalletPage(): React.JSX.Element {
  const wallet = useApiResource(async (client) => {
    const [balance, entries] = await Promise.all([client.wallet(), client.transactions(100)]);
    return { balance: balance.balance, entries };
  });
  const [filter, setFilter] = useState<Filter>('all');

  const entries = wallet.data?.entries ?? [];
  const totals = useMemo(
    () => ({
      earned: entries.filter((entry) => entry.amount > 0).reduce((sum, entry) => sum + entry.amount, 0),
      spent: entries.filter((entry) => entry.amount < 0).reduce((sum, entry) => sum - entry.amount, 0),
    }),
    [entries],
  );
  const visible = entries.filter((entry) => (filter === 'in' ? entry.amount > 0 : filter === 'out' ? entry.amount < 0 : true));

  if (!wallet.data) return wallet.error ? <Alert tone="danger">{wallet.error}</Alert> : <Loading />;

  return (
    <div className="stack">
      <PageHeader title="Monedero" description="Puntos que ganas jugando y gastas en la tienda." actions={<Link className="button small primary" to="/shop">Gastar puntos</Link>} />
      <div className="stats">
        <Stat label="Saldo" value={formatPoints(wallet.data.balance)} />
        <Stat label="Ganado" value={formatPoints(totals.earned)} hint="últimos 100 movimientos" />
        <Stat label="Gastado" value={formatPoints(totals.spent)} hint="últimos 100 movimientos" />
      </div>

      <div className="tabs" role="tablist" aria-label="Filtrar movimientos">
        {([['all', 'Todos'], ['in', 'Ingresos'], ['out', 'Gastos']] as const).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={filter === value} className={cx('tab', filter === value && 'is-active')} onClick={() => setFilter(value)}>
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? <EmptyState title="Sin movimientos">Los puntos aparecen aquí cuando juegas o compras.</EmptyState> : null}
      <ul className="list">
        {visible.map((entry) => (
          <li key={entry.id} className="list-item">
            {entry.amount >= 0 ? <ArrowUpRight size={20} className="list-icon ok" aria-hidden="true" /> : <ArrowDownRight size={20} className="list-icon error" aria-hidden="true" />}
            <div className="list-main">
              <strong>{walletLabel(entry)}</strong>
              <span className="muted">{formatDateTime(entry.createdAt)} · saldo {formatPoints(entry.balanceAfter)}</span>
            </div>
            <strong className={entry.amount >= 0 ? 'ok' : 'error'}>{entry.amount >= 0 ? '+' : ''}{entry.amount}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
