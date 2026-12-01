import { docsUrl, releasesUrl, repoUrl } from '../lib/api';

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <p className="footer-title">Klymon</p>
          <p>Launcher y cliente de código abierto para Minecraft Java Edition.</p>
        </div>
        <nav aria-label="Producto">
          <p className="footer-head">Producto</p>
          <ul>
            <li><a href="#features">Características</a></li>
            <li><a href="#client">Cliente</a></li>
            <li><a href="#download">Descargar</a></li>
            <li><a href="#faq">FAQ</a></li>
          </ul>
        </nav>
        <nav aria-label="Recursos">
          <p className="footer-head">Recursos</p>
          <ul>
            <li><a href={repoUrl()} target="_blank" rel="noreferrer">Código fuente</a></li>
            <li><a href={releasesUrl()} target="_blank" rel="noreferrer">Versiones</a></li>
            <li><a href={`${repoUrl()}/issues`} target="_blank" rel="noreferrer">Reportar un error</a></li>
            <li><a href={docsUrl()} target="_blank" rel="noreferrer">Documentación de la API</a></li>
          </ul>
        </nav>
      </div>
      <div className="footer-base">
        <span>Klymon · licencia MIT</span>
        <span className="disclaimer">
          Proyecto de fans no afiliado a Mojang ni a Microsoft. Minecraft es marca de Mojang Synergies AB.
        </span>
      </div>
    </footer>
  );
}
