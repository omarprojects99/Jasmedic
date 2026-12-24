import type { ReactElement } from "react";
import { ProductCard } from "../components/shop/ProductCard";
import { products } from "../data/products";

export function Recommended(): ReactElement {
  return (
    <section className="recommended-section" aria-labelledby="recommended-title">
      <div className="content-width">
        <p className="section-eyebrow">Jasmedic</p>
        <h2 className="section-heading" id="recommended-title">Recommended for you</h2>
        <ul className="recommended-grid">
          {products.map((product) => (
            <li key={product.id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
