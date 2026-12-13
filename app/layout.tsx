import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-display",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <a className="skip-link" href="#tool">
          Skip to the analysis
        </a>
        {children}
      </body>
    </html>
  );
}
