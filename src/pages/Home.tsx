import type { ReactElement } from "react";
import { ProductStage } from "../components/shop/ProductStage";
import { Closing } from "../sections/Closing";
import { Collage } from "../sections/Collage";
import { Collection } from "../sections/Collection";
import { Hero } from "../sections/Hero";
import { Ingredients } from "../sections/Ingredients";
import { Marquee } from "../sections/Marquee";
import { Recommended } from "../sections/Recommended";
import { Ritual } from "../sections/Ritual";
import { Showcase } from "../sections/Showcase";
import { VideoBanner } from "../sections/VideoBanner";

export function Home(): ReactElement {
  return (
    <main className="home-page">
      <ProductStage />
      <Hero />
      <Ritual />
      <Collection />
      <Marquee />
      <Ingredients />
      <Showcase />
      <VideoBanner />
      <Collage />
      <Recommended />
      <Closing />
    </main>
  );
}
