"use client";

import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, direction, type Locale } from "@/lib/i18n";

/**
 * The user's choice, never ours: pressing this writes the cookie and the
 * preference, then refreshes the shell in the chosen direction. Nothing
 * switches by itself afterwards.
 */
export default function LanguageToggle({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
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
    const path = pathname === "/privacy" || pathname === "/ar/privacy"
      ? (next === "ar" ? "/ar/privacy" : "/privacy")
      : next === "ar" ? "/ar" : "/";
    startTransition(() => router.push(path));
  }

  const visible = next === "ar" ? "عربي" : "EN";
  const action = next === "ar" ? "التبديل إلى العربية" : "Switch to English";

  // The accessible name starts with the visible text: WCAG 2.5.3 wants the name
  // of a control to contain the words printed on it.
  return (
    <button type="button" className="lang-toggle" onClick={choose} aria-label={`${visible} - ${action}`} disabled={pending}>
      <span aria-hidden="true">{visible}</span>
    </button>
  );
}
