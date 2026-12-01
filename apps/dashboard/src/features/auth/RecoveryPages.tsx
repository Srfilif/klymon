import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../../../../packages/web-theme/AuthLayout';
import { errorText, useSession } from '../../core/session';
import { useAction } from '../../core/useAction';
import { Alert, Button, Field } from '../../ui';

/** Step 1 of a password reset: ask for the email. Also opened from the launcher's "forgot password". */
export function ForgotPasswordPage(): React.JSX.Element {
  const { client } = useSession();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const action = useAction();

  return (
    <AuthLayout title="Recuperar contraseña" tag="Cuenta" footer={<Link to="/login">Volver a iniciar sesión</Link>}>
      {sent ? (
        <Alert tone="ok" title="Revisa tu correo">Si existe una cuenta con ese correo, te hemos enviado un enlace para elegir una contraseña nueva. Caduca en 1 hora.</Alert>
      ) : (
        <form className="form" onSubmit={(event) => { event.preventDefault(); void action.run(async () => { await client.requestPasswordReset(email.trim()); setSent(true); }); }}>
          <Field label="Correo de tu cuenta" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
          <Button type="submit" variant="primary" loading={action.busy}>Enviar enlace</Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Step 2: the emailed link carries `?token=`. */
export function ResetPasswordPage(): React.JSX.Element {
  const { client } = useSession();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const action = useAction();
  const mismatch = confirm.length > 0 && password !== confirm;
  const valid = token.length > 0 && password.length >= 8 && password === confirm;

  return (
    <AuthLayout title="Nueva contraseña" tag="Cuenta" footer={<Link to="/login">Volver a iniciar sesión</Link>}>
      {!token ? (
        <Alert tone="danger" title="Enlace no válido">Falta el código del enlace. <Link to="/forgot">Pide uno nuevo</Link>.</Alert>
      ) : done ? (
        <Alert tone="ok" title="Contraseña cambiada" action={<Button size="sm" variant="primary" onClick={() => navigate('/login')}>Iniciar sesión</Button>}>Ya puedes entrar con la nueva contraseña. Se cerraron las sesiones anteriores.</Alert>
      ) : (
        <form className="form" onSubmit={(event) => { event.preventDefault(); if (valid) void action.run(async () => { await client.resetPassword(token, password); setDone(true); }); }}>
          <Field label="Nueva contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" hint="Mínimo 8 caracteres" required minLength={8} />
          <Field label="Repite la contraseña" type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="new-password" error={mismatch ? 'No coinciden.' : null} required />
          {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
          <Button type="submit" variant="primary" loading={action.busy} disabled={!valid}>Cambiar contraseña</Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Opened from the verification / email-change link (`?token=`). Confirms once on load. */
export function VerifyEmailPage(): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'working' | 'ok' | 'error'>('working');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setState('error');
      setMessage('Falta el código del enlace.');
      return;
    }
    client.verifyEmail(token).then(
      async () => {
        setState('ok');
        await refreshUser();
      },
      (error: unknown) => {
        setState('error');
        setMessage(errorText(error));
      },
    );
  }, [client, token, refreshUser]);

  return (
    <AuthLayout title="Verificar correo" tag="Cuenta" footer={<Link to="/">Ir a mi cuenta</Link>}>
      {state === 'working' ? <p className="muted">Verificando…</p> : null}
      {state === 'ok' ? <Alert tone="ok" title="Correo verificado">Tu correo queda confirmado. Si pediste cambiarlo, ya es el principal.</Alert> : null}
      {state === 'error' ? <Alert tone="danger" title="No se pudo verificar">{message || 'El enlace ha caducado o ya se usó.'} Pide uno nuevo desde Seguridad.</Alert> : null}
    </AuthLayout>
  );
}
