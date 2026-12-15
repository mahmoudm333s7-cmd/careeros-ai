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
  const article = GUIDES[slug as (typeof GUIDE_SLUGS)[number]].en;
  const url = siteUrl(`/${slug}`);
  return {
    title: `${article.title} | CareerOS`, description: article.description,
    alternates: { canonical: url, languages: { en: url, ar: siteUrl(`/ar/${slug}`), "x-default": url } },
    openGraph: { url, title: `${article.title} | CareerOS`, description: article.description, type: "article", images: [siteUrl("/opengraph-image")] },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(GUIDE_SLUGS as readonly string[]).includes(slug)) notFound();
  return <GuideArticle slug={slug} locale="en" />;
}
