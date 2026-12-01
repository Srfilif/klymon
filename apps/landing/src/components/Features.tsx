import { FEATURES } from '../content';
import { Icon } from './Icon';

export function Features(): React.JSX.Element {
  return (
    <section id="features" className="section" aria-labelledby="features-title">
      <p className="section-index">01 — Por qué Klymon</p>
      <h2 id="features-title">El launcher que juega contigo, no contra ti</h2>
      <p className="section-lede">
        Otros launchers instalan el juego y se acabó. Klymon además te da el cliente, los mods,
        la música y la progresión — y te explica los errores en cristiano.
      </p>
      <ul className="feature-grid">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <Icon name={feature.icon} />
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
