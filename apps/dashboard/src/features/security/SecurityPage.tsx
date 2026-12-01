import { Link } from 'react-router-dom';
import { Check, Circle } from 'lucide-react';
import { useApiResource } from '../../core/useApiResource';
import { Alert, Loading, PageHeader, Section } from '../../ui';
import { DangerZone } from './DangerZone';
import { EmailSection } from './EmailSection';
import { PasswordSection } from './PasswordSection';
import { SessionsSection } from './SessionsSection';
import { TwoFactorSection } from './TwoFactorSection';

/** One page for everything that protects the account. Sections are independent and share only the overview. */
export function SecurityPage(): React.JSX.Element {
  const overview = useApiResource((client) => client.securityOverview());
  const data = overview.data;

  if (!data) return overview.error ? <Alert tone="danger">{overview.error}</Alert> : <Loading />;

  const checks = [
    { done: data.emailVerified, label: 'Correo verificado', href: '#email' },
    { done: data.twoFactor.enabled, label: 'Verificación en dos pasos', href: '#two-factor' },
  ];
  const score = checks.filter((check) => check.done).length;

  return (
    <div className="stack">
      <PageHeader title="Seguridad" description="Correo, contraseña, verificación en dos pasos, dispositivos y gestión de la cuenta." />

      <div className="security-summary" aria-label="Estado de seguridad">
        <div className="security-score">
          <strong>{score}/{checks.length}</strong>
          <span className="muted">protecciones activas</span>
        </div>
        <ul className="checklist">
          {checks.map((check) => (
            <li key={check.label} className={check.done ? 'is-done' : undefined}>
              {check.done ? <Check size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
              {check.done ? check.label : <a href={check.href}>{check.label}</a>}
            </li>
          ))}
        </ul>
      </div>

      <EmailSection overview={data} onChanged={overview.reload} />
      <PasswordSection />
      <TwoFactorSection status={data.twoFactor} onChanged={overview.reload} />
      <SessionsSection />
      <DangerZone twoFactorEnabled={data.twoFactor.enabled} />
      <p className="muted">
        ¿Has perdido el acceso? <Link to="/login">Vuelve a iniciar sesión</Link> con un código de recuperación.
      </p>
    </div>
  );
}
