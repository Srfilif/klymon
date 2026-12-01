import { Laptop, MonitorSmartphone } from 'lucide-react';
import { useSession } from '../../core/session';
import { describeAgent, formatRelative } from '../../core/format';
import { useAction } from '../../core/useAction';
import { useApiResource } from '../../core/useApiResource';
import { useToast } from '../../core/toast';
import { Alert, Badge, Button, EmptyState, Loading, Section } from '../../ui';

export function SessionsSection(): React.JSX.Element {
  const { client } = useSession();
  const { notify } = useToast();
  const devices = useApiResource((api) => api.devices());
  const sessions = useApiResource((api) => api.sessions());
  const action = useAction();

  const refresh = async (): Promise<void> => {
    await Promise.all([devices.reload(), sessions.reload()]);
  };

  const revokeDevice = (id: string): void => {
    void action.run(async () => {
      await client.revokeDevice(id);
      await refresh();
      notify('Dispositivo desconectado.');
    });
  };

  const revokeSession = (id: string): void => {
    void action.run(async () => {
      await client.revokeSession(id);
      await refresh();
      notify('Sesión cerrada.');
    });
  };

  const active = (devices.data ?? []).filter((device) => !device.revoked);
  const clientSessions = (sessions.data ?? []).filter((session) => session.clientSession);

  return (
    <Section id="devices" title="Dispositivos y sesiones" description="Dónde tienes la cuenta abierta. Desconecta lo que no reconozcas.">
      {devices.loading && !devices.data ? <Loading /> : null}
      {devices.error ? <Alert tone="danger">{devices.error}</Alert> : null}
      {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
      {devices.data && active.length === 0 ? <EmptyState title="Sin dispositivos activos" /> : null}
      <ul className="list">
        {active.map((device) => (
          <li key={device.id} className="list-item">
            <Laptop size={20} aria-hidden="true" className="list-icon" />
            <div className="list-main">
              <strong>{describeAgent(device.userAgent)}</strong>
              <span className="muted">
                {device.ip ?? 'IP desconocida'} · activo {formatRelative(device.lastSeenAt)} · {device.activeSessions} {device.activeSessions === 1 ? 'sesión' : 'sesiones'}
              </span>
            </div>
            <Button size="sm" variant="danger" onClick={() => revokeDevice(device.id)} disabled={action.busy}>
              Desconectar
            </Button>
          </li>
        ))}
      </ul>

      {clientSessions.length > 0 ? (
        <>
          <h3 className="subhead">Launcher y cliente de juego</h3>
          <ul className="list">
            {clientSessions.map((session) => (
              <li key={session.id} className="list-item">
                <MonitorSmartphone size={20} aria-hidden="true" className="list-icon" />
                <div className="list-main">
                  <strong>{describeAgent(session.userAgent)} <Badge tone="info">Cliente</Badge></strong>
                  <span className="muted">Iniciada {formatRelative(session.createdAt)}</span>
                </div>
                <Button size="sm" variant="danger" onClick={() => revokeSession(session.id)} disabled={action.busy}>
                  Cerrar
                </Button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </Section>
  );
}
