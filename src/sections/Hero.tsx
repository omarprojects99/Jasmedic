import type { ReactElement } from "react";
import { Link } from "react-router-dom";

export function Hero(): ReactElement | null {
  return (
    <section className="hero-section" id="home" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="section-eyebrow">TODO: Add approved hero eyebrow.</p>
        <h1 className="hero-title" id="hero-title">JASMEDIC</h1>
        <Link className="discover-button" to="/#shop">
          Discover Now
        </Link>
      </div>
      <Link className="scroll-cue" to="/#about">
        <span>Scroll to explore</span>
        <span className="scroll-cue__arrow" aria-hidden="true">↓</span>
      </Link>
    </section>
  );
}
