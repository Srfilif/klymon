import { FAQS } from '../content';

export function FaqList(): React.JSX.Element {
  return (
    <section id="faq" className="section" aria-labelledby="faq-title">
      <p className="section-index">05 — FAQ</p>
      <h2 id="faq-title">Preguntas frecuentes</h2>
      <div className="faq">
        {FAQS.map((item, i) => (
          <details key={item.q} open={i === 0} name="faq">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
