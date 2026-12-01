import { Icon } from './Icon';

/** Decorative sketch of the launcher window. Purely illustrative, hidden from assistive tech. */
const NAV: readonly string[] = ['Inicio', 'Jugar', 'Mods', 'Skins', 'Música'];

const ROWS: ReadonlyArray<{ name: string; meta: string; active?: boolean }> = [
  { name: 'Klymon Client', meta: 'Fabric · 1.21.1', active: true },
  { name: 'Survival', meta: 'Vanilla · 1.21' },
  { name: 'Pruebas de mods', meta: 'NeoForge' },
];

export function LauncherPreview(): React.JSX.Element {
  return (
    <div className="preview-wrap" aria-hidden="true">
      <div className="preview">
        <div className="preview-bar">
          <span />
          <span />
          <span />
          <b>Klymon Launcher</b>
          <i className="preview-chip">[K] Nv.12</i>
        </div>
        <div className="preview-body">
          <ul className="preview-side">
            {NAV.map((item, i) => (
              <li key={item} className={i === 1 ? 'is-active' : undefined}>{item}</li>
            ))}
          </ul>
          <div className="preview-main">
            <ul className="preview-list">
              {ROWS.map((row) => (
                <li key={row.name} className={row.active ? 'is-active' : undefined}>
                  <span className="preview-icon" />
                  <span>
                    <strong>{row.name}</strong>
                    <small>{row.meta}</small>
                  </span>
                </li>
              ))}
            </ul>
            <div className="preview-play">
              <Icon name="play" /> Jugar
            </div>
          </div>
        </div>
      </div>
      <span className="float-badge b1">Sodium · Iris</span>
      <span className="float-badge b2">15 addons</span>
      <span className="float-badge b3">1.21.1</span>
    </div>
  );
}
