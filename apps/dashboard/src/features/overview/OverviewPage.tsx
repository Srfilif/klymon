import { Link } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { useSession } from '../../core/session';
import { formatPoints, formatRelative, labelFor, RARITY_LABEL, walletLabel } from '../../core/format';
import { useApiResource } from '../../core/useApiResource';
import { LauncherStats } from '../progress/LauncherStats';
import { useProgression } from '../progress/useProgression';
import { Alert, Badge, BannerArt, CosmeticArt, KlymonName, Loading, McKindBadge, Section, SkinImage, Stat } from '../../ui';

interface Task {
  done: boolean;
  label: string;
  hint: string;
  to: string;
}

export function OverviewPage(): React.JSX.Element {
  const { user } = useSession();
  const launcher = useProgression();
  const summary = useApiResource(async (client) => {
    const [wallet, entries, security, accounts, inventory, catalog, sessions] = await Promise.all([
      client.wallet(),
      client.transactions(5),
      client.securityOverview(),
      client.minecraftAccounts(),
      client.inventory(),
      client.catalog(),
      client.sessions(),
    ]);
    return { wallet, entries, security, accounts, inventory, catalog, sessions };
  });

  if (!user) return <Loading />;
  const data = summary.data;

  const tasks: Task[] = data
    ? [
        { done: data.security.emailVerified, label: 'Verifica tu correo', hint: 'Protege tu cuenta y desbloquea la recuperación.', to: '/security' },
        { done: data.security.twoFactor.enabled, label: 'Activa la verificación en dos pasos', hint: 'Un código extra al iniciar sesión.', to: '/security' },
        { done: data.accounts.length > 0, label: 'Vincula tu cuenta de Minecraft', hint: 'Muestra tu skin y tu progreso.', to: '/minecraft' },
        { done: user.displaySkinId !== null || Boolean(user.bio), label: 'Personaliza tu perfil', hint: 'Banner, skin y biografía.', to: '/profile' },
      ]
    : [];
  const doneCount = tasks.filter((task) => task.done).length;
  const skin = data?.accounts.find((account) => account.id === user.displaySkinId) ?? null;
  const featured = data ? data.catalog.filter((item) => item.price > 0 && !data.inventory.owned.some((owned) => owned.id === item.id)).sort((a, b) => a.price - b.price).slice(0, 3) : [];

  return (
    <div className="stack">
      <section className="welcome">
        <BannerArt preset={user.banner} className="welcome-banner" />
        <div className="welcome-body">
          <SkinImage uuid={skin?.uuid ?? null} name={skin?.username ?? user.username} size={88} />
          <div className="welcome-text">
            <h1>Hola, <KlymonName name={user.username} /></h1>
            {skin ? <p className="muted">Jugando como <strong>{skin.username}</strong> <McKindBadge kind={skin.kind} /></p> : null}
            <p className="muted">{user.email}</p>
            <div className="row-meta">
              {user.emailVerified ? <Badge tone="ok">Correo verificado</Badge> : <Badge tone="warn">Correo sin verificar</Badge>}
              {user.twoFactorEnabled ? <Badge tone="ok">2FA activo</Badge> : <Badge>2FA desactivado</Badge>}
              {user.profilePublic ? <Badge tone="info">Perfil público</Badge> : <Badge>Perfil privado</Badge>}
            </div>
          </div>
          <Link className="button small" to={`/u/${user.username}`}>Ver mi perfil público</Link>
        </div>
      </section>

      {summary.error ? <Alert tone="danger">{summary.error}</Alert> : null}
      {!data && !summary.error ? <Loading /> : null}

      {data ? (
        <>
          <div className="stats">
            <Link className="stat stat-link" to="/wallet"><Stat label="Monedero" value={formatPoints(data.wallet.balance)} /></Link>
            <Link className="stat stat-link" to="/inventory"><Stat label="Cosméticos" value={data.inventory.owned.length} hint={`${Object.keys(data.inventory.equipped).length} equipados`} /></Link>
            <Link className="stat stat-link" to="/minecraft"><Stat label="Cuentas Minecraft" value={data.accounts.length} /></Link>
            <Link className="stat stat-link" to="/security"><Stat label="Sesiones activas" value={data.sessions.length} /></Link>
          </div>

          {launcher.data ? <LauncherStats stored={launcher.data} /> : null}

          {doneCount < tasks.length ? (
            <Section id="setup" title="Completa tu cuenta" description={`${doneCount} de ${tasks.length} pasos`}>
              <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={doneCount}>
                <span style={{ width: `${(doneCount / tasks.length) * 100}%` }} />
              </div>
              <ul className="list">
                {tasks.map((task) => (
                  <li key={task.label} className="list-item">
                    <span className={task.done ? 'task-dot is-done' : 'task-dot'}>{task.done ? <Check size={14} aria-hidden="true" /> : null}</span>
                    <div className="list-main">
                      <strong>{task.label}</strong>
                      <span className="muted">{task.hint}</span>
                    </div>
                    {!task.done ? <Link className="button small" to={task.to}>Ir <ChevronRight size={14} aria-hidden="true" /></Link> : <Badge tone="ok">Hecho</Badge>}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <div className="two-col">
            <Section id="activity" title="Actividad reciente" actions={<Link to="/wallet">Ver todo</Link>}>
              {data.entries.length === 0 ? <p className="muted">Todavía no hay movimientos en tu monedero.</p> : null}
              <ul className="list">
                {data.entries.map((entry) => (
                  <li key={entry.id} className="list-item">
                    <div className="list-main">
                      <strong>{walletLabel(entry)}</strong>
                      <span className="muted">{formatRelative(entry.createdAt)}</span>
                    </div>
                    <strong className={entry.amount >= 0 ? 'ok' : 'error'}>{entry.amount >= 0 ? '+' : ''}{entry.amount}</strong>
                  </li>
                ))}
              </ul>
            </Section>

            <Section id="featured" title="En la tienda" actions={<Link to="/shop">Ver tienda</Link>}>
              {featured.length === 0 ? <p className="muted">Ya tienes todo lo disponible.</p> : null}
              <ul className="list">
                {featured.map((item) => (
                  <li key={item.id} className="list-item">
                    <CosmeticArt rarity={item.rarity} slot={item.slot} />
                    <div className="list-main">
                      <strong>{item.name}</strong>
                      <span className="muted">{labelFor(RARITY_LABEL, item.rarity)} · {formatPoints(item.price)}</span>
                    </div>
                    <Link className="button small" to="/shop">Ver</Link>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
        </>
      ) : null}
    </div>
  );
}
