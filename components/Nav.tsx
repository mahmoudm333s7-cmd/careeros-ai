"use client";

import { useEffect, useRef, useState } from "react";
import LanguageToggle from "./LanguageToggle";
import BrandMark from "./BrandMark";
import { SHELL, type Locale } from "@/lib/i18n";

export default function Nav({ locale = "en" }: { locale?: Locale }) {
  const t = SHELL[locale];
  const LINKS = [
    { href: "#how", label: t.nav.how },
    { href: "#scoring", label: t.nav.scoring },
    { href: "#limits", label: t.nav.limits },
    { href: "#privacy", label: t.nav.privacy },
    { href: "https://github.com/mahmoudm333s7-cmd/careeros-ai", label: t.nav.source, external: true },
  ];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuLabel = locale === "ar"
    ? (open ? "إغلاق القائمة" : "فتح القائمة")
    : (open ? "Close menu" : "Open menu");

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
          <BrandMark size={32} />
          CareerOS
        </a>
        <nav className="nav-links" aria-label={locale === "ar" ? "أقسام الصفحة" : "Sections"}>
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} {...(link.external ? { target: "_blank", rel: "noreferrer noopener" } : {})}>
              {link.label}
            </a>
          ))}
          <LanguageToggle locale={locale} />
          <a className="btn btn-primary btn-sm nav-cta" href="#tool">{t.nav.cta}</a>
        </nav>
        <button
          ref={buttonRef}
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={menuLabel}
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
          <LanguageToggle locale={locale} />
          <a className="btn btn-primary" href="#tool" onClick={() => setOpen(false)}>
            {t.nav.cta}
          </a>
        </div>
      )}
    </header>
  );
}
