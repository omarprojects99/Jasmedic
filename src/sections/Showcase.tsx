import type { ReactElement } from "react";

export function Showcase(): ReactElement | null {
  return (
    <section className="home-section home-section--sage showcase-section" id="journal" aria-labelledby="showcase-title">
      <div className="showcase-copy">
        <p className="section-eyebrow">Jasmedic</p>
        <h2 className="section-title" id="showcase-title">Designed for your skin</h2>
        <p>TODO: Add approved brand and product information.</p>
      </div>
    </section>
  );
}
