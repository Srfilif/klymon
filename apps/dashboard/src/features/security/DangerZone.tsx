import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../../core/session';
import { useAction } from '../../core/useAction';
import { Button, ConfirmDialog, Field, Section } from '../../ui';

type Mode = 'disable' | 'delete';

export function DangerZone({ twoFactorEnabled }: { twoFactorEnabled: boolean }): React.JSX.Element {
  const { client, user, refreshUser } = useSession();
  const navigate = useNavigate();
  const action = useAction();
  const [mode, setMode] = useState<Mode | null>(null);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [confirmUsername, setConfirmUsername] = useState('');

  const close = (): void => {
    setMode(null);
    setPassword('');
    setCode('');
    setConfirmUsername('');
    action.clearError();
  };

  const confirm = (): void => {
    void action.run(async () => {
      const second = twoFactorEnabled ? { code: code.trim() } : {};
      if (mode === 'disable') await client.disableAccount({ password, ...second });
      else await client.deleteAccount({ password, confirmUsername, ...second });
      close();
      await refreshUser();
      navigate('/login', { replace: true });
    });
  };

  const needsUsername = mode === 'delete';
  const ready = password.length > 0 && (!twoFactorEnabled || code.trim().length >= 6) && (!needsUsername || confirmUsername === user?.username);

  return (
    <Section id="danger" tone="danger" title="Zona de peligro" description="Acciones que cierran tu cuenta. Pedimos tu contraseña para confirmarlas.">
      <div className="row">
        <div>
          <strong>Desactivar cuenta</strong>
          <p className="muted">Oculta tu perfil y cierra todas las sesiones. Vuelve a iniciar sesión cuando quieras para reactivarla.</p>
        </div>
        <Button onClick={() => setMode('disable')}>Desactivar</Button>
      </div>
      <div className="row">
        <div>
          <strong>Eliminar cuenta</strong>
          <p className="muted">Borra tu cuenta, inventario, monedero, addons y copias en la nube. No se puede deshacer.</p>
        </div>
        <Button variant="danger" onClick={() => setMode('delete')}>Eliminar</Button>
      </div>

      {mode ? (
        <ConfirmDialog
          title={mode === 'disable' ? 'Desactivar cuenta' : 'Eliminar cuenta para siempre'}
          description={mode === 'disable' ? 'Se cerrará tu sesión en todos los dispositivos.' : 'Esta acción es permanente. Perderás todo lo asociado a tu cuenta.'}
          confirmLabel={mode === 'disable' ? 'Desactivar cuenta' : 'Eliminar definitivamente'}
          danger
          busy={action.busy}
          error={action.error}
          canConfirm={ready}
          onConfirm={confirm}
          onClose={close}
        >
          <Field label="Contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          {twoFactorEnabled ? <Field label="Código de verificación" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" required /> : null}
          {needsUsername ? <Field label={`Escribe "${user?.username}" para confirmar`} value={confirmUsername} onChange={(event) => setConfirmUsername(event.target.value)} autoComplete="off" required /> : null}
        </ConfirmDialog>
      ) : null}
    </Section>
  );
}
