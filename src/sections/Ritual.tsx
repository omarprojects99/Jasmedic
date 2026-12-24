import type { ReactElement } from "react";

export function Ritual(): ReactElement | null {
  return (
    <section className="ritual-section" id="about" aria-labelledby="ritual-title">
      <div className="ritual-copy">
        <p className="section-eyebrow">Jasmedic</p>
        <h2 className="ritual-title" id="ritual-title">Ritual</h2>
        <p>TODO: Add approved ritual copy.</p>
      </div>
      <div className="ritual-stage-space" aria-hidden="true" />
      <ol className="benefit-list" aria-label="Benefits">
        <li><span>01</span> TODO: Add approved benefit claim.</li>
        <li><span>02</span> TODO: Add approved benefit claim.</li>
      </ol>
    </section>
  );
}
