import { SHOWCASES, type Showcase } from '../content';
import { Icon } from './Icon';

function HudVisual(): React.JSX.Element {
  return (
    <div className="visual hud" aria-hidden="true">
      <p className="hud-watermark">[K] Klymon 1.21.1</p>
      <ul className="hud-lines">
        <li><b>240</b> FPS</li>
        <li><b>7/9</b> CPS</li>
        <li className="ping"><b>23</b> ms</li>
        <li className="dim">Nv.12 · 1 240 pts</li>
      </ul>
      <div className="hud-keys">
        <span>W</span><span>A</span><span>S</span><span>D</span>
      </div>
      <p className="hud-coords">x: 128 · y: 64 · z: -256</p>
    </div>
  );
}

function LauncherVisual(): React.JSX.Element {
  return (
    <div className="visual mods" aria-hidden="true">
      <ul>
        <li><i className="dot ok" /><span>Sodium <small>rendimiento</small></span><b>¡Instalado!</b></li>
        <li><i className="dot ok" /><span>Iris <small>shaders</small></span><b>¡Instalado!</b></li>
        <li><i className="dot ok" /><span>Lithium <small>tick</small></span><b>¡Instalado!</b></li>
        <li><i className="dot busy" /><span>FerriteCore <small>memoria</small></span><b className="busy">82 %</b></li>
      </ul>
      <p className="mods-foot">Java 21 · Mojang · verificado por hash</p>
    </div>
  );
}

function ContentVisual(): React.JSX.Element {
  return (
    <div className="visual quest" aria-hidden="true">
      <p className="quest-head"><Icon name="trophy" /> Racha diaria · día 4 de 7</p>
      <ol>
        <li className="done"><Icon name="check" /> Juega 30 min <b>+60</b></li>
        <li className="done"><Icon name="check" /> Gana una partida <b>+40</b></li>
        <li><span className="todo" /> Coloca 64 bloques <b>+25</b></li>
      </ol>
      <div className="quest-bar"><i style={{ width: '68%' }} /></div>
      <p className="quest-foot">Nv.12 · 1 240 / 1 800 pts</p>
    </div>
  );
}

function Visual({ kind }: { kind: Showcase['visual'] }): React.JSX.Element {
  if (kind === 'hud') return <HudVisual />;
  if (kind === 'launcher') return <LauncherVisual />;
  return <ContentVisual />;
}

export function Showcase(): React.JSX.Element {
  return (
    <section id="client" className="section" aria-labelledby="client-title">
      <p className="section-index">02 — El producto</p>
      <h2 id="client-title">Tres piezas, una sola descarga</h2>
      {SHOWCASES.map((item, i) => (
        <article key={item.kicker} className={`showcase${i % 2 === 1 ? ' flip' : ''}`}>
          <div className="showcase-copy">
            <p className="showcase-kicker">{item.index} · {item.kicker}</p>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
            <ul>
              {item.bullets.map((bullet) => (
                <li key={bullet}><Icon name="check" />{bullet}</li>
              ))}
            </ul>
          </div>
          <Visual kind={item.visual} />
        </article>
      ))}
    </section>
  );
}
