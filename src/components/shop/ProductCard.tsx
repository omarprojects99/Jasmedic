import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import type { Product } from "../../data/products";

interface ProductCardProps {
  product: Product;
  variant?: "carousel" | "recommended";
}

export function ProductCard({ product, variant = "recommended" }: ProductCardProps): ReactElement {
  return (
    <article className={`product-card product-card--${variant}`}>
      <Link className="product-card__link" to="/shop">
        <span className="product-card__image-wrap">
          <img src={product.image} alt="" loading="lazy" />
        </span>
        <span className="product-card__details">
          <span className="product-card__name">{product.name}</span>
          <span className="product-card__action">Discover</span>
        </span>
      </Link>
    </article>
  );
}
