"use client";

import { useEffect, useState } from "react";

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-lockup">
          <a className="brand" href="#" aria-label="Orbit home">
            <span className="brand-mini-mark" aria-hidden="true" />
            <span>orbit</span>
          </a>
          <span className="brand-slogan">Banking that keeps life moving.</span>
        </div>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setIsOpen((open) => !open)}
        >
          <span />
          <span />
        </button>

        <nav
          className={`primary-navigation${isOpen ? " is-open" : ""}`}
          id="primary-navigation"
          aria-label="Main navigation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeMenu();
          }}
        >
          <div className="navigation-panel">
            <a href="#everyday" onClick={closeMenu}>Personal banking</a>
            <a href="#save" onClick={closeMenu}>Savings</a>
            <a href="#borrow" onClick={closeMenu}>Financial planning</a>
            <a href="#about" onClick={closeMenu}>About Orbit</a>
            <div className="navigation-actions">
              <a className="navigation-signin" href="/login" onClick={closeMenu}>Sign in</a>
              <a className="navigation-account" href="/signup" onClick={closeMenu}>Open an account</a>
              <a className="navigation-enquiry" href="#faq" onClick={closeMenu}>Help &amp; enquiries</a>
            </div>
          </div>
        </nav>

        <div className="header-actions">
          <a className="login-link" href="/login">Sign in</a>
          <a className="header-account" href="/signup">Open an account</a>
        </div>
      </div>
    </header>
  );
}
