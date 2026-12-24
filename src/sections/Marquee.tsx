import type { ReactElement } from "react";

export function Marquee(): ReactElement | null {
  const word = (
    <>
      <span>JASMEDIC</span><span aria-hidden="true">·</span><span>JASMEDIC</span>
      <span aria-hidden="true">·</span><span>JASMEDIC</span>
    </>
  );

  return (
    <section className="marquee-section" id="marquee" aria-labelledby="marquee-title">
      <h2 className="visually-hidden" id="marquee-title">Jasmedic</h2>
      <div className="marquee-row marquee-row--forward" aria-hidden="true">
        <div className="marquee-row__track">{word}{word}</div>
      </div>
      <div className="marquee-row marquee-row--reverse" aria-hidden="true">
        <div className="marquee-row__track">{word}{word}</div>
      </div>
    </section>
  );
}
