import type { ReactElement } from "react";
import { products } from "../data/products";

export function Collage(): ReactElement | null {
  return (
    <section className="collage-section" id="collage" aria-labelledby="collage-title">
      <div className="collage-heading">
        <p className="section-eyebrow">Jasmedic</p>
        <h2 className="section-heading" id="collage-title">The complete ritual</h2>
      </div>
      <div className="ritual-collage">
        {products.map((product, index) => (
          <figure className={`ritual-collage__item ritual-collage__item--${index + 1}`} key={product.id}>
            <img src={product.image} alt="" loading="lazy" />
            <figcaption className="visually-hidden">{product.name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
