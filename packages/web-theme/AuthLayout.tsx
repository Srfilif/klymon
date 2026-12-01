import type { ReactNode } from 'react';
import { BrandLockup } from './KlymonLogo';

interface AuthLayoutProps {
  title: string;
  /** Small product tag next to the logo, e.g. "Admin". */
  tag?: string;
  footer?: ReactNode;
  children: ReactNode;
}

/** Centered card used by every sign-in / sign-up screen (dashboard and admin). */
export function AuthLayout({ title, tag, footer, children }: AuthLayoutProps): React.JSX.Element {
  return (
    <main className="auth">
      <div className="auth-box">
        <BrandLockup tag={tag} size={40} />
        <h1>{title}</h1>
        {children}
        {footer ? <p className="muted auth-footer">{footer}</p> : null}
      </div>
    </main>
  );
}
