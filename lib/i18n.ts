/**
 * Two locales, one direction switch. Site language and report language are
 * independent states: this module only owns the site shell.
 */
export type Locale = "en" | "ar";

export const LOCALE_COOKIE = "careeros_lang";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "ar";
}

export function direction(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}

type Shell = {
  skip: string;
  nav: { how: string; scoring: string; limits: string; privacy: string; source: string; cta: string };
  langLabel: string;
  hero: { eyebrow: string; headline: string; lede: string; cta: string; sample: string; note: string };
};

export const SHELL: Record<Locale, Shell> = {
  en: {
    skip: "Skip to the analysis",
    nav: { how: "How it works", scoring: "Scoring", limits: "Limits", privacy: "Privacy", source: "Source", cta: "Analyse my CV" },
    langLabel: "Language",
    hero: {
      eyebrow: "Free ATS-style CV check",
      headline: "Find out why your CV gets filtered before a person reads it.",
      lede: "Upload your CV and the job you want. CareerOS reads both, highlights the lines that lose interviews, and shows the skills the posting asks for that your CV never mentions.",
      cta: "Analyse my CV for free",
      sample: "See a sample report",
      note: "No account · Free to try · Your report stays in this browser tab",
    },
  },
  ar: {
    skip: "تخطَّ إلى التحليل",
    nav: { how: "كيف يعمل", scoring: "طريقة الحساب", limits: "الحدود", privacy: "الخصوصية", source: "الكود المصدري", cta: "حلّل سيرتي" },
    langLabel: "اللغة",
    hero: {
      eyebrow: "فحص مجاني بأسلوب أنظمة التتبع",
      headline: "اعرف لماذا تُستبعد سيرتك الذاتية قبل أن يقرأها إنسان.",
      lede: "ارفع سيرتك الذاتية والوظيفة التي تريدها. يقرأ CareerOS الاثنين، ويُبرز الأسطر التي تُفقدك المقابلات، ويعرض المهارات التي يطلبها الإعلان ولا تذكرها سيرتك.",
      cta: "حلّل سيرتي مجانًا",
      sample: "شاهد تقريرًا تجريبيًا",
      note: "بلا حساب · مجاني للتجربة · يبقى تقريرك في هذا التبويب",
    },
  },
};
