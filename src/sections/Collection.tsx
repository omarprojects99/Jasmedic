import type { ReactElement } from "react";
import { useRef } from "react";
import { ProductCard } from "../components/shop/ProductCard";
import { products } from "../data/products";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export function Collection(): ReactElement {
  const trackRef = useRef<HTMLOListElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const moveCarousel = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) {
      return;
    }

    track.scrollBy({
      left: direction * track.clientWidth * 0.75,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <section className="collection-section" id="shop" aria-labelledby="collection-title">
      <div className="collection-inner">
        <div className="collection-heading">
          <div>
            <p className="section-eyebrow">Jasmedic</p>
            <h2 className="section-heading" id="collection-title">The collection</h2>
          </div>
          <div className="carousel-controls" aria-label="Collection carousel controls">
            <button type="button" aria-label="Previous products" onClick={() => moveCarousel(-1)}>←</button>
            <button type="button" aria-label="Next products" onClick={() => moveCarousel(1)}>→</button>
          </div>
        </div>
        <ol className="collection-track" id="collection-products" ref={trackRef} aria-label="Products">
          {products.map((product, index) => (
            <li className={`collection-track__item collection-track__item--${index + 1}`} key={product.id}>
              <ProductCard product={product} variant="carousel" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
