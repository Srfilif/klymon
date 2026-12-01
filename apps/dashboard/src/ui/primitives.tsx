import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

/* ── Button ─────────────────────────────────────────────── */
type ButtonVariant = 'default' | 'primary' | 'danger' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  loading?: boolean;
}

export function Button({ variant = 'default', size = 'md', loading = false, className, children, disabled, type = 'button', ...rest }: ButtonProps): React.JSX.Element {
  return (
    <button
      {...rest}
      type={type}
      className={cx('button', variant !== 'default' && variant, size === 'sm' && 'small', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

/* ── Badge / Alert ──────────────────────────────────────── */
export type Tone = 'neutral' | 'ok' | 'warn' | 'danger' | 'info';

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }): React.JSX.Element {
  return <span className={cx('badge', `badge-${tone}`)}>{children}</span>;
}

export function Alert({ tone = 'info', title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }): React.JSX.Element {
  return (
    <div className={cx('alert', `alert-${tone}`)} role={tone === 'danger' ? 'alert' : 'status'}>
      <div className="alert-body">
        {title ? <strong>{title}</strong> : null}
        {children ? <p>{children}</p> : null}
      </div>
      {action ? <div className="alert-action">{action}</div> : null}
    </div>
  );
}

/* ── Fields ─────────────────────────────────────────────── */
interface FieldChrome {
  label: string;
  hint?: ReactNode;
  error?: string | null;
}

function FieldShell({ id, label, hint, error, children }: FieldChrome & { id: string; children: ReactNode }): React.JSX.Element {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-msg`}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-msg`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Field({ label, hint, error, id, ...input }: FieldChrome & InputHTMLAttributes<HTMLInputElement>): React.JSX.Element {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error}>
      <input {...input} id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${fieldId}-msg` : undefined} />
    </FieldShell>
  );
}

export function TextAreaField({ label, hint, error, id, ...input }: FieldChrome & TextareaHTMLAttributes<HTMLTextAreaElement>): React.JSX.Element {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error}>
      <textarea {...input} id={fieldId} aria-invalid={error ? true : undefined} aria-describedby={error || hint ? `${fieldId}-msg` : undefined} />
    </FieldShell>
  );
}

export function SelectField({ label, hint, error, id, children, ...input }: FieldChrome & SelectHTMLAttributes<HTMLSelectElement>): React.JSX.Element {
  const auto = useId();
  const fieldId = id ?? auto;
  return (
    <FieldShell id={fieldId} label={label} hint={hint} error={error}>
      <select {...input} id={fieldId}>
        {children}
      </select>
    </FieldShell>
  );
}

/** Accessible on/off row: the whole row is the control. */
export function SwitchRow({ label, description, checked, onChange, disabled }: { label: string; description?: string; checked: boolean; onChange: (next: boolean) => void; disabled?: boolean }): React.JSX.Element {
  const id = useId();
  return (
    <div className={cx('switch-row', disabled && 'is-disabled')}>
      <div className="switch-text">
        <span id={`${id}-l`}>{label}</span>
        {description ? <small id={`${id}-d`}>{description}</small> : null}
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-labelledby={`${id}-l`} aria-describedby={description ? `${id}-d` : undefined} className="switch" disabled={disabled} onClick={() => onChange(!checked)}>
        <span className="switch-knob" />
      </button>
    </div>
  );
}

/* ── Layout blocks ──────────────────────────────────────── */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }): React.JSX.Element {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {description ? <p className="muted">{description}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </header>
  );
}

export function Section({ id, title, description, actions, tone, children }: { id?: string; title: string; description?: string; actions?: ReactNode; tone?: 'danger'; children: ReactNode }): React.JSX.Element {
  return (
    <section id={id} className={cx('section', tone === 'danger' && 'section-danger')} aria-labelledby={id ? `${id}-title` : undefined}>
      <div className="section-head">
        <div>
          <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
          {description ? <p className="muted">{description}</p> : null}
        </div>
        {actions ? <div className="section-actions">{actions}</div> : null}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }): React.JSX.Element {
  return (
    <div className="empty">
      <strong>{title}</strong>
      {children ? <p className="muted">{children}</p> : null}
      {action}
    </div>
  );
}

export function Loading({ label = 'Cargando…' }: { label?: string }): React.JSX.Element {
  return (
    <p className="loading muted" role="status">
      <span className="spinner" aria-hidden="true" /> {label}
    </p>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }): React.JSX.Element {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {hint ? <span className="stat-hint">{hint}</span> : null}
    </div>
  );
}
