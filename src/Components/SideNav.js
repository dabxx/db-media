import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import styles from "../CSS-Files/Portfolio.module.css";

const RESUME_URL =
  "https://drive.google.com/file/d/1oHWf3zINWeTvdUkgGs9f9VXHNSoew0-F/view?usp=sharing";

const sections = [
  ["hero", "Home"],
  ["stack", "Stack"],
  ["experience", "Experience"],
  ["journey", "Chapters"],
  ["services", "Services"],
  ["contact", "Contact"],
];

const Nav = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("hero");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observedSections = sections
      .map(([id]) => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: "-30% 0px -55% 0px" },
    );

    observedSections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (sectionId) => {
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = reducedMotion
      ? "auto"
      : "smooth";
    document.getElementById(sectionId)?.scrollIntoView({ behavior });
    setIsMenuOpen(false);
  };

  return (
    <nav
      className={styles.nav}
      aria-label="Main navigation"
      onKeyDown={(event) => {
        if (event.key === "Escape") setIsMenuOpen(false);
      }}
    >
      <Link
        to="/"
        className={styles.brand}
        aria-label="Dany Binu home"
        onClick={(event) => {
          if (window.location.pathname !== "/") return;
          event.preventDefault();
          scrollToSection("hero");
        }}
      >
        <span className={styles.brandOrb} aria-hidden="true" data-anime-logo>
          db
        </span>
        <span className={styles.brandWord}>db<span>.</span></span>
      </Link>

      <div
        id="primary-navigation"
        className={`${styles.navLinks} ${isMenuOpen ? styles.navLinksOpen : ""}`}
      >
        {sections.map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-anime-hover
            onClick={() => scrollToSection(id)}
            className={`${styles.navLink} ${activeSection === id ? styles.active : ""}`}
            aria-current={activeSection === id ? "location" : undefined}
          >
            {label}
          </button>
        ))}
      </div>

      <a
        className={styles.navCta}
        data-anime-hover
        href={RESUME_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        View résumé <ArrowUpRight size={13} aria-hidden="true" data-anime-nudge />
      </a>

      <button
        type="button"
        className={styles.menuButton}
        data-anime-hover
        onClick={() => setIsMenuOpen((open) => !open)}
        aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
        aria-controls="primary-navigation"
        aria-expanded={isMenuOpen}
      >
        {isMenuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
      </button>
    </nav>
  );
};

export default Nav;
