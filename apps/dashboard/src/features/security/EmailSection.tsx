import { useState } from 'react';
import type { SecurityOverview } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Badge, Button, Field, Section } from '../../ui';

interface EmailSectionProps {
  overview: SecurityOverview;
  onChanged: () => Promise<void>;
}

export function EmailSection({ overview, onChanged }: EmailSectionProps): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const { notify } = useToast();
  const verify = useAction();
  const change = useAction();
  const [editing, setEditing] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  // Only present when the API runs with DEV_EXPOSE_TOKENS: lets you finish the flow without a mailbox.
  const [devToken, setDevToken] = useState<string | null>(null);

  const sendVerification = (): void => {
    void verify.run(async () => {
      const result = await client.requestEmailVerification();
      setDevToken(result.devToken ?? null);
      notify(result.alreadyVerified ? 'Tu correo ya estaba verificado.' : 'Te hemos enviado un enlace de verificación.');
    });
  };

  const confirmWithToken = (): void => {
    if (!devToken) return;
    void verify.run(async () => {
      await client.verifyEmail(devToken);
      setDevToken(null);
      await Promise.all([onChanged(), refreshUser()]);
      notify('Correo verificado.');
    });
  };

  const submitChange = (): void => {
    void change.run(async () => {
      const result = await client.changeEmail({ newEmail: newEmail.trim(), password, ...(overview.twoFactor.enabled ? { code: code.trim() } : {}) });
      setDevToken(result.devToken ?? null);
      setEditing(false);
      setPassword('');
      setCode('');
      setNewEmail('');
      await onChanged();
      notify('Revisa la bandeja del nuevo correo para confirmar el cambio.');
    });
  };

  const cancelChange = (): void => {
    void change.run(async () => {
      await client.cancelEmailChange();
      setDevToken(null);
      await onChanged();
    });
  };

  return (
    <Section id="email" title="Correo electrónico" description="Lo usamos para verificar tu cuenta y recuperar el acceso.">
      <div className="row">
        <div>
          <strong>{overview.email}</strong>
          <div className="row-meta">{overview.emailVerified ? <Badge tone="ok">Verificado</Badge> : <Badge tone="warn">Sin verificar</Badge>}</div>
        </div>
        <div className="row-actions">
          {!overview.emailVerified ? (
            <Button size="sm" variant="primary" onClick={sendVerification} loading={verify.busy}>
              Enviar verificación
            </Button>
          ) : null}
          {!editing ? (
            <Button size="sm" onClick={() => setEditing(true)}>
              Cambiar correo
            </Button>
          ) : null}
        </div>
      </div>

      {verify.error ? <Alert tone="danger">{verify.error}</Alert> : null}

      {overview.pendingEmail ? (
        <Alert tone="info" title="Cambio pendiente" action={<Button size="sm" onClick={cancelChange} loading={change.busy}>Cancelar</Button>}>
          Esperando confirmación en {overview.pendingEmail}. Tu correo actual sigue activo hasta entonces.
        </Alert>
      ) : null}

      {devToken ? (
        <Alert tone="info" title="Modo desarrollo" action={<Button size="sm" onClick={confirmWithToken} loading={verify.busy}>Confirmar ahora</Button>}>
          La API expone el token de verificación. En producción solo llega por correo.
        </Alert>
      ) : null}

      {editing ? (
        <form className="form" onSubmit={(event) => { event.preventDefault(); submitChange(); }}>
          <Field label="Nuevo correo" type="email" value={newEmail} onChange={(event) => setNewEmail(event.target.value)} autoComplete="email" required />
          <Field label="Contraseña actual" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          {overview.twoFactor.enabled ? <Field label="Código de verificación" value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" required /> : null}
          {change.error ? <Alert tone="danger">{change.error}</Alert> : null}
          <div className="form-actions">
            <Button type="submit" variant="primary" loading={change.busy}>Enviar confirmación</Button>
            <Button onClick={() => setEditing(false)}>Cancelar</Button>
          </div>
        </form>
      ) : null}
    </Section>
  );
}
