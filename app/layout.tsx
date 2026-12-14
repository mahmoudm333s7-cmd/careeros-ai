import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { LOCALE_COOKIE, SHELL, direction, isLocale, type Locale } from "@/lib/i18n";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-display",
  display: "swap",
});

const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CareerOS - find out why your CV gets filtered",
  description:
    "Upload a CV and a job description. CareerOS gives it ATS-style scoring, highlights the lines that lose interviews, and shows the gaps that cost you the job.",
  applicationName: "CareerOS",
  authors: [{ name: "Mahmoud Khalaf-Allah" }],
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://careeros-ai-rho.vercel.app"),
  openGraph: {
    title: "CareerOS - find out why your CV gets filtered",
    description:
      "ATS-style scoring, line-level highlights, gap analysis and course recommendations. Free, no account needed.",
    type: "website",
    siteName: "CareerOS",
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
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(stored) ? stored : "en";
  return (
    <html lang={locale} dir={direction(locale)} className={`${display.variable} ${sans.variable} ${arabic.variable}`}>
      <body>
        <a className="skip-link" href="#tool">
          {SHELL[locale].skip}
        </a>
        {children}
      </body>
    </html>
  );
}
