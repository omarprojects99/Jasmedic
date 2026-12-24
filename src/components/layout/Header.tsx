import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router-dom";

const navigation = [
  { label: "Home", hash: "home" },
  { label: "About", hash: "about" },
  { label: "Science", hash: "science" },
  { label: "Shop", hash: "shop" },
  { label: "Journal", hash: "journal" },
  { label: "Contact", hash: "contact" },
];

export function Header(): ReactElement | null {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="site-brand" to="/#home" onClick={closeMenu} aria-label="Jasmedic home">
          <img src="/images/Logo.jpeg" alt="Jasmedic" />
        </Link>

        <nav
          className={`site-nav${menuOpen ? " is-open" : ""}`}
          id="primary-navigation"
          aria-label="Primary navigation"
        >
          {navigation.map(({ label, hash }) => (
            <Link key={hash} to={`/#${hash}`} onClick={closeMenu}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="site-actions" aria-label="Shop actions">
          <button className="icon-button" type="button" aria-label="Search">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </button>
          <button className="icon-button" type="button" aria-label="Wishlist">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M20.2 8.8c0 4.2-8.2 10-8.2 10s-8.2-5.8-8.2-10A4.3 4.3 0 0 1 12 6.4a4.3 4.3 0 0 1 8.2 2.4Z" />
            </svg>
          </button>
          <Link className="shop-now" to="/#shop" onClick={closeMenu}>
            Shop Now
          </Link>
          <button
            ref={menuButtonRef}
            className="menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  );
}
