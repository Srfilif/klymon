import { repoUrl, type ApiStatus } from '../lib/api';
import { NAV_LINKS } from '../content';
import { KlymonLogo } from '../../../../packages/web-theme/KlymonLogo';
import { StatusPill } from './StatusPill';

export function SiteNav({ status }: { status: ApiStatus }): React.JSX.Element {
  return (
    <header className="nav">
      <a className="brand" href="#top" aria-label="Klymon, inicio">
        <KlymonLogo size={32} simple />
        Klymon
      </a>
      <nav className="nav-links" aria-label="Principal">
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href}>{link.label}</a>
        ))}
        <a href={repoUrl()} target="_blank" rel="noreferrer">GitHub</a>
      </nav>
      <div className="nav-side">
        <StatusPill status={status} />
        <a className="button primary small" href="#download">Descargar</a>
      </div>
    </header>
  );
}
