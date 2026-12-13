"use client";

import { useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "#how", label: "How it works" },
  { href: "#scoring", label: "Scoring" },
  { href: "#limits", label: "Limits" },
  { href: "#privacy", label: "Privacy" },
  { href: "https://github.com/mahmoudm333s7-cmd/careeros-ai", label: "Source", external: true },
];

export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`nav${scrolled ? " scrolled" : ""}`}>
      <div className="wrap">
        <a className="logo" href="#top">
          <span className="logo-mark" aria-hidden="true">CO</span>
          CareerOS
        </a>
        <nav className="nav-links" aria-label="Sections">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} {...(link.external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
              {link.label}
            </a>
          ))}
          <a className="btn btn-primary btn-sm nav-cta" href="#tool">Analyse my CV</a>
        </nav>
        <button
          ref={buttonRef}
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span aria-hidden="true">{open ? "✕" : "☰"}</span>
        </button>
      </div>
      {open && (
        <div className="menu-panel" id="mobile-menu">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              {...(link.external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
            >
              {link.label}
            </a>
          ))}
          <a className="btn btn-primary" href="#tool" onClick={() => setOpen(false)}>
            Analyse my CV
          </a>
        </div>
      )}
    </header>
  );
}
