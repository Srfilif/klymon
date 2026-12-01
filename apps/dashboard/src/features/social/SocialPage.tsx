import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDateTime } from '../../core/format';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { useApiResource } from '../../core/useApiResource';
import { useSession } from '../../core/session';
import { Alert, Badge, Button, EmptyState, Field, Loading, PageHeader, Section, cx } from '../../ui';

type Tab = 'notifications' | 'friends' | 'achievements';

export function SocialPage(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('notifications');
  return (
    <div className="stack">
      <PageHeader title="Social" description="Notificaciones, amigos y logros de tu cuenta Klymon." />
      <div className="tabs" role="tablist" aria-label="Social">
        {([['notifications', 'Notificaciones'], ['friends', 'Amigos'], ['achievements', 'Logros']] as const).map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value} className={cx('tab', tab === value && 'is-active')} onClick={() => setTab(value)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'notifications' ? <Notifications /> : tab === 'friends' ? <Friends /> : <Achievements />}
    </div>
  );
}

function Notifications(): React.JSX.Element {
  const { client } = useSession();
  const list = useApiResource((c) => c.notifications(50));
  const action = useAction();
  if (!list.data) return list.error ? <Alert tone="danger">{list.error}</Alert> : <Loading />;
  const { items, unread } = list.data;
  const act = async (task: () => Promise<unknown>): Promise<void> => {
    if ((await action.run(task)) !== undefined) await list.reload();
  };
  return (
    <Section title={`Notificaciones${unread ? ` (${unread} sin leer)` : ''}`}>
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
      {unread > 0 ? (
        <Button size="sm" loading={action.busy} onClick={() => void act(async () => (await client.markAllNotificationsRead(), true))}>
          Marcar todo como leído
        </Button>
      ) : null}
      {items.length === 0 ? <EmptyState title="Sin notificaciones">Aquí verás solicitudes de amistad y logros.</EmptyState> : null}
      <ul className="list">
        {items.map((n) => (
          <li key={n.id} className="list-item">
            <div className="list-main">
              <strong>{n.title}</strong>
              {n.body ? <span>{n.body}</span> : null}
              <span className="muted">{formatDateTime(n.createdAt)}</span>
            </div>
            {!n.read ? <Badge tone="info">Nueva</Badge> : null}
            {!n.read ? (
              <Button size="sm" disabled={action.busy} onClick={() => void act(async () => (await client.markNotificationRead(n.id), true))}>
                Leída
              </Button>
            ) : null}
            <Button size="sm" variant="ghost" disabled={action.busy} onClick={() => void act(async () => (await client.deleteNotification(n.id), true))}>
              Borrar
            </Button>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Friends(): React.JSX.Element {
  const { client } = useSession();
  const toast = useToast();
  const overview = useApiResource((c) => c.friends());
  const action = useAction();
  const [username, setUsername] = useState('');
  if (!overview.data) return overview.error ? <Alert tone="danger">{overview.error}</Alert> : <Loading />;
  const { friends, incoming, outgoing } = overview.data;
  const act = async (task: () => Promise<unknown>, message?: string): Promise<void> => {
    if ((await action.run(task)) !== undefined) {
      if (message) toast.notify(message, 'ok');
      await overview.reload();
    }
  };
  return (
    <>
      <Section title="Añadir amigo">
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            const name = username.trim();
            if (name) void act(async () => (await client.requestFriend(name), setUsername(''), true), 'Solicitud enviada');
          }}
        >
          <Field label="Nombre de usuario" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={20} />
          <Button type="submit" variant="primary" loading={action.busy} disabled={username.trim().length < 3}>Enviar solicitud</Button>
        </form>
        {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
      </Section>
      {incoming.length > 0 ? (
        <Section title="Solicitudes recibidas">
          <ul className="list">
            {incoming.map((r) => (
              <li key={r.id} className="list-item">
                <div className="list-main"><Link to={`/u/${r.username}`}>{r.username}</Link></div>
                <Button size="sm" variant="primary" disabled={action.busy} onClick={() => void act(async () => (await client.acceptFriend(r.id), true), 'Amigo añadido')}>Aceptar</Button>
                <Button size="sm" variant="ghost" disabled={action.busy} onClick={() => void act(async () => (await client.removeFriend(r.id), true))}>Rechazar</Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {outgoing.length > 0 ? (
        <Section title="Solicitudes enviadas">
          <ul className="list">
            {outgoing.map((r) => (
              <li key={r.id} className="list-item">
                <div className="list-main">{r.username}</div>
                <Button size="sm" variant="ghost" disabled={action.busy} onClick={() => void act(async () => (await client.removeFriend(r.id), true))}>Cancelar</Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title={`Amigos (${friends.length})`}>
        {friends.length === 0 ? <EmptyState title="Aún no tienes amigos">Envía una solicitud con su nombre de usuario.</EmptyState> : null}
        <ul className="list">
          {friends.map((f) => (
            <li key={f.id} className="list-item">
              <div className="list-main">
                <Link to={`/u/${f.username}`}>{f.username}</Link>
                <span className="muted">desde {formatDateTime(f.since)}</span>
              </div>
              <Button size="sm" variant="ghost" disabled={action.busy} onClick={() => void act(async () => (await client.removeFriend(f.id), true))}>Eliminar</Button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

function Achievements(): React.JSX.Element {
  const list = useApiResource((c) => c.achievements());
  if (!list.data) return list.error ? <Alert tone="danger">{list.error}</Alert> : <Loading />;
  const done = list.data.filter((a) => a.unlockedAt).length;
  return (
    <Section title={`Logros (${done}/${list.data.length})`}>
      <ul className="list">
        {list.data.map((a) => (
          <li key={a.id} className="list-item">
            <div className="list-main">
              <strong>{a.name}</strong>
              <span className="muted">{a.description}</span>
            </div>
            {a.unlockedAt ? <Badge tone="ok">{formatDateTime(a.unlockedAt)}</Badge> : <Badge tone="neutral">Pendiente</Badge>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
