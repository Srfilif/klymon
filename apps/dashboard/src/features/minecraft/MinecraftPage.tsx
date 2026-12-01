import { useMemo, useState } from 'react';
import { useSession } from '../../core/session';
import { useAction } from '../../core/useAction';
import { useApiResource } from '../../core/useApiResource';
import { useToast } from '../../core/toast';
import { formatDateTime, formatDuration } from '../../core/format';
import { Alert, Badge, Button, EmptyState, Field, KlymonName, Loading, McKindBadge, PageHeader, Section, SkinImage } from '../../ui';

const UUID_RE = /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i;

function dashed(uuid: string): string {
  const raw = uuid.replace(/-/g, '').toLowerCase();
  return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
}

export function MinecraftPage(): React.JSX.Element {
  const { client, user, refreshUser } = useSession();
  const { notify } = useToast();
  const accounts = useApiResource((api) => api.minecraftAccounts());
  const play = useApiResource((api) => api.playSessions(30));
  const played = useMemo(() => new Map((play.data?.accounts ?? []).map((entry) => [entry.accountUuid.toLowerCase(), entry])), [play.data]);
  const action = useAction();
  const [uuid, setUuid] = useState('');
  const [username, setUsername] = useState('');
  const validUuid = UUID_RE.test(uuid.trim());

  const link = (): void => {
    void action.run(async () => {
      await client.linkMinecraft({ uuid: dashed(uuid.trim()), username: username.trim() });
      setUuid('');
      setUsername('');
      await accounts.reload();
      notify('Cuenta vinculada.');
    });
  };

  const unlink = (id: string): void => {
    void action.run(async () => {
      await client.unlinkMinecraft(id);
      await Promise.all([accounts.reload(), refreshUser()]);
    });
  };

  const useAsSkin = (id: string): void => {
    void action.run(async () => {
      await client.updateProfile({ displaySkinId: id });
      await refreshUser();
      notify('Skin del perfil actualizada.');
    });
  };

  if (!accounts.data) return accounts.error ? <Alert tone="danger">{accounts.error}</Alert> : <Loading />;

  return (
    <div className="stack">
      <PageHeader
        title="Jugadores de Minecraft"
        description={<>Aquí van tus nombres dentro del juego. Son distintos de tu cuenta Klymon <KlymonName name={user?.username ?? ''} />, que es con la que entras a Klymon.</>}
      />
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}

      {accounts.data.length === 0 ? <EmptyState title="Sin cuentas vinculadas">Añade tu UUID y nombre de jugador abajo.</EmptyState> : null}
      <ul className="list">
        {accounts.data.map((account) => (
          <li key={account.id} className="list-item">
            <SkinImage uuid={account.uuid} name={account.username} variant="head" size={44} />
            <div className="list-main">
              <strong>{account.username}</strong>
              <div className="row-meta">
                <McKindBadge kind={account.kind} />
                {account.verified ? <Badge tone="ok">Verificada</Badge> : <Badge tone="warn">Sin verificar</Badge>}
                {user?.displaySkinId === account.id ? <Badge tone="info">Skin del perfil</Badge> : null}
              </div>
              {played.get(account.uuid.toLowerCase()) ? (
                <span className="muted">
                  Jugado {formatDuration(played.get(account.uuid.toLowerCase())?.totalSeconds ?? 0)} · {played.get(account.uuid.toLowerCase())?.sessions} sesiones · última vez {formatDateTime(played.get(account.uuid.toLowerCase())?.lastPlayedAt ?? '')}
                </span>
              ) : (
                <span className="muted">Sin partidas registradas todavía</span>
              )}
              <span className="muted mono">Nombre en el juego · {account.uuid}</span>
            </div>
            <div className="row-actions">
              {user?.displaySkinId !== account.id ? <Button size="sm" onClick={() => useAsSkin(account.id)} disabled={action.busy}>Usar en mi perfil</Button> : null}
              <Button size="sm" variant="danger" onClick={() => unlink(account.id)} disabled={action.busy}>Desvincular</Button>
            </div>
          </li>
        ))}
      </ul>

      <Section id="history" title="Historial de partidas" description="Con qué cuenta de Minecraft jugaste, en qué instancia y cuánto tiempo. Lo reporta el launcher al cerrar el juego.">
        {play.data && play.data.recent.length === 0 ? <p className="muted">Todavía no hay partidas. Aparecerán cuando juegues con el launcher y la sesión Klymon iniciada.</p> : null}
        <ul className="list">
          {(play.data?.recent ?? []).map((session) => (
            <li key={session.id} className="list-item">
              <SkinImage uuid={session.accountUuid} name={session.accountName} variant="head" size={32} />
              <div className="list-main">
                <strong>{session.accountName} <McKindBadge kind={session.accountKind} /></strong>
                <span className="muted">{session.instance} · {formatDateTime(session.startedAt)}</span>
              </div>
              <Badge>{formatDuration(session.seconds)}</Badge>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="link" title="Vincular cuenta" description="Aquí se vincula a mano y queda como Manual, sin verificar. Desde el launcher, las cuentas Microsoft se verifican y las Offline se marcan como Offline.">
        <form className="form" onSubmit={(event) => { event.preventDefault(); if (validUuid) link(); }}>
          <Field label="UUID" value={uuid} onChange={(event) => setUuid(event.target.value)} placeholder="069a79f4-44e9-4726-a5be-fca90e38aaf5" error={uuid && !validUuid ? 'No parece un UUID válido.' : null} required />
          <Field label="Nombre en el juego (Minecraft)" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={16} placeholder="Notch" required />
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={action.busy} disabled={!validUuid || username.trim().length === 0}>Vincular</Button>
          </div>
        </form>
      </Section>
    </div>
  );
}
