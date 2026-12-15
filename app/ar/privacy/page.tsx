import type { Metadata } from "next";
import PrivacyPolicy from "@/components/PrivacyPolicy";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "سياسة الخصوصية | CareerOS",
  description: "كيف يعالج CareerOS السير الذاتية وأوصاف الوظائف ومراجعات الذكاء الاصطناعي والسجلات التقنية.",
  alternates: { canonical: `${SITE_URL}/ar/privacy`, languages: { en: `${SITE_URL}/privacy`, ar: `${SITE_URL}/ar/privacy`, "x-default": `${SITE_URL}/privacy` } },
  openGraph: { url: `${SITE_URL}/ar/privacy`, title: "سياسة الخصوصية | CareerOS", description: "كيف يعالج CareerOS السير الذاتية وأوصاف الوظائف ومراجعات الذكاء الاصطناعي والسجلات التقنية.", locale: "ar_EG" },
};

export default function ArabicPrivacyPage() { return <PrivacyPolicy locale="ar" />; }
