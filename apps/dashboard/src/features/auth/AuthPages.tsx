import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isTwoFactorRequired } from '@klymon/api-client';
import { AuthLayout } from '../../../../../packages/web-theme/AuthLayout';
import { useSession } from '../../core/session';
import { useAction } from '../../core/useAction';
import { Alert, Button, Field } from '../../ui';

export function LoginPage(): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const action = useAction();

  const submit = (): void => {
    void action.run(async () => {
      try {
        await client.login({ identifier: identifier.trim(), password, ...(needsCode ? { totpCode: code.trim() } : {}) });
      } catch (error) {
        if (isTwoFactorRequired(error)) {
          setNeedsCode(true);
          return;
        }
        throw error;
      }
      await refreshUser();
      navigate('/', { replace: true });
    });
  };

  return (
    <AuthLayout title="Iniciar sesión" tag="Cuenta" footer={<>¿Sin cuenta? <Link to="/register">Regístrate</Link></>}>
      <form className="form" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <Field label="Usuario o email" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" required disabled={needsCode} />
        <Field label="Contraseña" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required disabled={needsCode} />
        {needsCode ? (
          <Field label="Código de verificación" hint="Abre tu app de autenticación, o usa un código de recuperación." value={code} onChange={(event) => setCode(event.target.value)} autoComplete="one-time-code" inputMode="text" autoFocus required />
        ) : null}
        {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
        <p className="muted"><Link to="/forgot">¿Olvidaste tu contraseña?</Link></p>
        <Button type="submit" variant="primary" loading={action.busy}>
          {needsCode ? 'Verificar y entrar' : 'Entrar'}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage(): React.JSX.Element {
  const { client, refreshUser } = useSession();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();

  const submit = (): void => {
    void action.run(async () => {
      await client.register({ username: username.trim(), email: email.trim(), password });
      await refreshUser();
      navigate('/', { replace: true });
    });
  };

  return (
    <AuthLayout title="Crear cuenta" tag="Cuenta" footer={<>¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></>}>
      <form className="form" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <Field label="Usuario" hint="3 a 20 letras, números o _" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
        <Field label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        <Field label="Contraseña" hint="Mínimo 8 caracteres" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" required minLength={8} />
        {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
        <Button type="submit" variant="primary" loading={action.busy}>
          Crear cuenta
        </Button>
      </form>
    </AuthLayout>
  );
}

