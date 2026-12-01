import { releasesUrl } from '../lib/api';
import { usePlatform } from '../hooks/usePlatform';
import { PLATFORMS } from '../content';
import { Icon } from './Icon';

export function Download(): React.JSX.Element {
  const platform = usePlatform();
  const current = PLATFORMS.find((p) => p.id === platform) ?? PLATFORMS.find((p) => p.id === 'windows')!;
  return (
    <section id="download" className="section" aria-labelledby="download-title">
      <p className="section-index">04 — Descargar</p>
      <h2 id="download-title">Empieza gratis en tu sistema</h2>
      <p className="section-lede">
        Todas las versiones salen de GitHub Releases e incluyen los metadatos de auto-actualización.
      </p>
      <div className="dl-hero">
        <a className="button primary big" href={releasesUrl()} target="_blank" rel="noreferrer">
          <Icon name="download" />
          Descargar para {current.name}
        </a>
        <p className="fine">Detectamos {current.name} · {current.formats}. ¿Otro sistema? Elige abajo.</p>
      </div>
      <div className="grid">
        {PLATFORMS.map((item) => (
          <a
            key={item.id}
            className={`card platform${item.id === platform ? ' current' : ''}`}
            href={releasesUrl()}
            target="_blank"
            rel="noreferrer"
          >
            <h3>
              {item.name}
              {item.id === platform && <span className="you">tu sistema</span>}
            </h3>
            <p className="mono">{item.formats}</p>
            <p className="muted">{item.note}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
