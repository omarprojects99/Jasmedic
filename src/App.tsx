import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { useSmoothScroll } from "./hooks/useSmoothScroll";
import { Home } from "./pages/Home";
import { Impressum } from "./pages/Impressum";
import { Privacy } from "./pages/Privacy";
import { Returns } from "./pages/Returns";
import { Shop } from "./pages/Shop";
import { Terms } from "./pages/Terms";

export function App() {
  useSmoothScroll();

  return (
    <BrowserRouter>
      <Header />
      <ScrollToHash />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/impressum" element={<Impressum />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/returns" element={<Returns />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}

function ScrollToHash() {
  const { hash, pathname } = useLocation();

  useEffect(() => {
    if (!hash) {
      return;
    }

    document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({
      behavior: "auto",
    });
  }, [hash, pathname]);

  return null;
}
