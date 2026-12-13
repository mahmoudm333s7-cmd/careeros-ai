"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, SHELL, direction, type Locale } from "@/lib/i18n";

/**
 * The user's choice, never ours: pressing this writes the cookie and the
 * preference, then refreshes the shell in the chosen direction. Nothing
 * switches by itself afterwards.
 */
export default function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next: Locale = locale === "ar" ? "en" : "ar";

  function choose() {
    const oneYear = 60 * 60 * 24 * 365;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${oneYear}; samesite=lax`;
    try {
      window.localStorage.setItem(LOCALE_COOKIE, next);
    } catch {
      /* private mode: the cookie still carries the choice */
    }
    document.documentElement.lang = next;
    document.documentElement.dir = direction(next);
    startTransition(() => router.refresh());
  }

  return (
    <button type="button" className="lang-toggle" onClick={choose} aria-label={SHELL[locale].langLabel} disabled={pending}>
      <span aria-hidden="true">{next === "ar" ? "عربي" : "EN"}</span>
      <span className="sr-only">{next === "ar" ? "التبديل إلى العربية" : "Switch to English"}</span>
    </button>
  );
}
