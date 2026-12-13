import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerOS - find out why your CV gets filtered",
  description:
    "Upload a CV and a job description. CareerOS scores it the way an applicant tracking system would, shows the gaps that cost you interviews, rewrites weak lines, and points you at courses that close them.",
  applicationName: "CareerOS",
  authors: [{ name: "Mahmoud Khalaf-Allah" }],
  keywords: ["ATS score", "CV review", "resume analysis", "job application", "CareerOS"],
  openGraph: {
    title: "CareerOS - find out why your CV gets filtered",
    description:
      "Real ATS scoring, gap analysis against a role benchmark, line-level rewrites and course recommendations. Free, no sign-up, nothing stored.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a1020",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
