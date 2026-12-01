import { COMPARE_ROWS } from '../content';
import { Icon } from './Icon';

function Cell({ value, head }: { value: boolean | 'some'; head?: boolean }): React.JSX.Element {
  if (value === true) {
    return (
      <span className={`mark yes${head ? ' head' : ''}`}>
        <Icon name="check" />
        <span className="sr">Sí</span>
      </span>
    );
  }
  if (value === 'some') {
    return (
      <span className="mark some">
        ◐<span className="sr">Solo algunos</span>
      </span>
    );
  }
  return (
    <span className="mark no">
      <Icon name="cross" />
      <span className="sr">No</span>
    </span>
  );
}

export function Compare(): React.JSX.Element {
  return (
    <section id="compare" className="section" aria-labelledby="compare-title">
      <p className="section-index">03 — Comparativa</p>
      <h2 id="compare-title">Klymon frente al resto</h2>
      <p className="section-lede">
        Los clientes PvP brillan en el juego pero no gestionan tus mods. Los launchers clásicos
        instalan el juego pero se quedan ahí. Klymon hace las dos cosas.
      </p>
      <div className="table-wrap">
        <table className="compare">
          <thead>
            <tr>
              <th scope="col"><span className="sr">Característica</span></th>
              <th scope="col" className="us">Klymon</th>
              <th scope="col">Clientes PvP</th>
              <th scope="col">Launchers clásicos</th>
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td className="us"><Cell value={row.klymon} head /></td>
                <td><Cell value={row.clients} /></td>
                <td><Cell value={row.launchers} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="fine">◐ = solo algunos productos de esa categoría lo incluyen.</p>
    </section>
  );
}
