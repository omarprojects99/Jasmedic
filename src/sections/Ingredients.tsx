import type { ReactElement } from "react";

export function Ingredients(): ReactElement | null {
  const callouts = ["01", "02", "03", "04"];

  return (
    <section className="ingredients-section" id="science" aria-labelledby="ingredients-title">
      <div className="ingredients-heading">
        <p className="section-eyebrow">TODO: Add approved science eyebrow.</p>
        <h2 className="section-heading" id="ingredients-title">Ingredients</h2>
      </div>
      <div className="ingredients-callouts">
        {callouts.map((number) => (
          <article className={`ingredient-callout ingredient-callout--${number}`} key={number}>
            <span className="ingredient-callout__number">{number}</span>
            <div>
              <h3>TODO: Ingredient name</h3>
              <p>TODO: Add approved ingredient information.</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
