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
    "Upload a CV and a job description. CareerOS scores it the way an applicant tracking system would, highlights the lines that lose interviews, and shows the gaps that cost you the job.",
  applicationName: "CareerOS",
  authors: [{ name: "Mahmoud Khalaf-Allah" }],
  openGraph: {
    title: "CareerOS - find out why your CV gets filtered",
    description:
      "Real ATS scoring, line-level highlights, gap analysis and course recommendations. Free, no account needed.",
    type: "website",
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
      <body>{children}</body>
    </html>
  );
}
