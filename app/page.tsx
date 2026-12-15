import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import HomePage from "@/components/HomePage";
import { LOCALE_COOKIE } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "CareerOS — ATS-style CV review",
  description: "Compare your CV with a job description, find gaps and get practical improvements.",
  alternates: { canonical: `${SITE_URL}/`, languages: { en: `${SITE_URL}/`, ar: `${SITE_URL}/ar`, "x-default": `${SITE_URL}/` } },
  openGraph: { url: `${SITE_URL}/`, title: "CareerOS — ATS-style CV review", description: "Compare your CV with a job description, find gaps and get practical improvements." },
};

export default async function Page() {
  const locale = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (locale === "ar") redirect("/ar");
  return <HomePage locale="en" />;
}
