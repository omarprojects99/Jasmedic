import type { ReactElement } from "react";
import { Link } from "react-router-dom";

export function Closing(): ReactElement | null {
  return (
    <section className="closing-section" id="contact" aria-labelledby="closing-title">
      <p className="section-eyebrow">Jasmedic</p>
      <h2 className="section-title" id="closing-title">TODO: Add approved closing headline.</h2>
      <Link className="closing-link" to="/#shop">Shop the collection</Link>
    </section>
  );
}
