import type { MetadataRoute } from "next";
import { GUIDE_SLUGS } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/ar`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/ar/privacy`, changeFrequency: "yearly", priority: 0.4 },
  ];

  for (const slug of GUIDE_SLUGS) {
    pages.push({ url: `${SITE_URL}/${slug}`, changeFrequency: "monthly", priority: 0.7 });
    pages.push({ url: `${SITE_URL}/ar/${slug}`, changeFrequency: "monthly", priority: 0.7 });
  }

  return pages;
}
