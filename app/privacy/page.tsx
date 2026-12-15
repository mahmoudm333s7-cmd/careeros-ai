import type { Metadata } from "next";
import PrivacyPolicy from "@/components/PrivacyPolicy";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy | CareerOS",
  description: "How CareerOS processes CVs, job descriptions, AI reviews, and technical logs.",
  alternates: { canonical: `${SITE_URL}/privacy`, languages: { en: `${SITE_URL}/privacy`, ar: `${SITE_URL}/ar/privacy`, "x-default": `${SITE_URL}/privacy` } },
  openGraph: { url: `${SITE_URL}/privacy`, title: "Privacy policy | CareerOS", description: "How CareerOS processes CVs, job descriptions, AI reviews, and technical logs." },
};

export default function PrivacyPage() { return <PrivacyPolicy locale="en" />; }
