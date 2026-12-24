import type { ReactElement } from "react";
import { Link } from "react-router-dom";

export function Footer(): ReactElement {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <Link className="site-footer__brand" to="/#home" aria-label="Jasmedic home">
          <img src="/images/Logo.jpeg" alt="" />
        </Link>
        <nav className="site-footer__links" aria-label="Legal">
          <Link to="/impressum">Impressum</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/returns">Returns</Link>
        </nav>
        <p className="site-footer__contact">TODO: Add contact details.</p>
        <small>© {new Date().getFullYear()} Jasmedic</small>
      </div>
    </footer>
  );
}
