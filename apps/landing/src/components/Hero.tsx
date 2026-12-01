import { releasesUrl } from '../lib/api';
import { usePlatform } from '../hooks/usePlatform';
import { Icon } from './Icon';
import { LauncherPreview } from './LauncherPreview';

const PLATFORM_LABEL: Record<string, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export function Hero(): React.JSX.Element {
  const platform = usePlatform();
  return (
    <section className="hero">
      <div className="hero-copy">
        <p className="kicker">
          <span className="kicker-dot" aria-hidden="true" />
          Launcher + cliente · Java Edition · v0.1.x
        </p>
        <h1>
          Todo Minecraft, <span className="hl">un solo clic</span>.
        </h1>
        <p className="lede">
          Klymon instala el juego, los mods y Java por ti, y añade un cliente con HUD profesional,
          cosméticos y progresión local. Gratis, de código abierto y sin cuentas obligatorias.
        </p>
        <div className="cta">
          <a className="button primary big" href="#download">
            <Icon name="download" />
            Descargar para {PLATFORM_LABEL[platform]}
          </a>
          <a className="button big" href="#features">Ver características</a>
        </div>
        <ul className="trust" aria-label="Garantías">
          <li><Icon name="check" /> Gratis y MIT</li>
          <li><Icon name="check" /> Funciona offline</li>
          <li><Icon name="check" /> Win · Mac · Linux</li>
        </ul>
        <p className="fine">
          Instaladores sin firmar por ahora (SmartScreen avisará) ·{' '}
          <a href={releasesUrl()} target="_blank" rel="noreferrer">notas de versión</a>
        </p>
      </div>
      <LauncherPreview />
    </section>
  );
}
