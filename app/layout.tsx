import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { LOCALE_COOKIE, SHELL, direction, isLocale, type Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "CareerOS - find out why your CV gets filtered",
  description:
    "Upload a CV and a job description. CareerOS gives it ATS-style scoring, highlights the lines that lose interviews, and shows the gaps that cost you the job.",
  applicationName: "CareerOS",
  authors: [{ name: "Mahmoud Khalaf-Allah" }],
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  metadataBase: new URL(SITE_URL),
  openGraph: {
    title: "CareerOS - find out why your CV gets filtered",
    description:
      "ATS-style scoring, line-level highlights, gap analysis and course recommendations. Free, no account needed.",
    type: "website",
    siteName: "CareerOS",
    url: `${SITE_URL}/`,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "CareerOS, a CV under the scanner" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerOS - find out why your CV gets filtered",
    description:
      "ATS-style scoring, line-level highlights, gap analysis and course recommendations. Free, no account needed.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0C171D",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const routeLocale = (await headers()).get("x-careeros-route-locale");
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(routeLocale) ? routeLocale : isLocale(stored) ? stored : "en";
  return (
    <html lang={locale} dir={direction(locale)}>
      <body>
        <a className="skip-link" href="#tool">
          {SHELL[locale].skip}
        </a>
        {children}
      </body>
    </html>
  );
}
