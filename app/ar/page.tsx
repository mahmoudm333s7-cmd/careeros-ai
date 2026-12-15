import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "CareerOS — تحليل السيرة الذاتية",
  description: "قارن سيرتك الذاتية بوصف الوظيفة، واكتشف الفجوات واحصل على اقتراحات عملية.",
  alternates: { canonical: `${SITE_URL}/ar`, languages: { en: SITE_URL, ar: `${SITE_URL}/ar`, "x-default": SITE_URL } },
  openGraph: { url: `${SITE_URL}/ar`, title: "CareerOS — تحليل السيرة الذاتية", description: "قارن سيرتك الذاتية بوصف الوظيفة، واكتشف الفجوات واحصل على اقتراحات عملية.", locale: "ar_EG" },
};

export default function ArabicPage() {
  return <HomePage locale="ar" />;
}
