import { STATS } from '../content';

export function Stats(): React.JSX.Element {
  return (
    <section className="stats" aria-label="Klymon en cifras">
      <ul>
        {STATS.map((stat) => (
          <li key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
