import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GuideArticle from "@/components/GuideArticle";
import { GUIDES, GUIDE_SLUGS } from "@/lib/guides";
import { siteUrl } from "@/lib/site";

export const dynamicParams = false;
export function generateStaticParams() { return GUIDE_SLUGS.map((slug) => ({ slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!(GUIDE_SLUGS as readonly string[]).includes(slug)) return {};
  const article = GUIDES[slug as (typeof GUIDE_SLUGS)[number]].ar;
  const url = siteUrl(`/ar/${slug}`);
  return {
    title: `${article.title} | CareerOS`, description: article.description,
    alternates: { canonical: url, languages: { en: siteUrl(`/${slug}`), ar: url, "x-default": siteUrl(`/${slug}`) } },
    openGraph: { url, title: `${article.title} | CareerOS`, description: article.description, type: "article", locale: "ar_EG", images: [siteUrl("/opengraph-image")] },
  };
}

export default async function ArabicGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(GUIDE_SLUGS as readonly string[]).includes(slug)) notFound();
  return <GuideArticle slug={slug} locale="ar" />;
}
