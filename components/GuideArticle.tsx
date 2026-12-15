import type { Locale } from "@/lib/i18n";
import { GUIDES, GUIDE_SLUGS } from "@/lib/guides";
import { siteUrl } from "@/lib/site";
import LanguageToggle from "@/components/LanguageToggle";

export default function GuideArticle({ slug, locale }: { slug: string; locale: Locale }) {
  if (!(GUIDE_SLUGS as readonly string[]).includes(slug)) return null;
  const article = GUIDES[slug as (typeof GUIDE_SLUGS)[number]][locale];
  const canonical = siteUrl(`${locale === "ar" ? "/ar" : ""}/${slug}`);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.description,
    mainEntityOfPage: canonical,
    author: { "@type": "Person", name: "Mahmoud Khalaf-Allah" },
    publisher: { "@type": "Organization", name: "CareerOS", url: siteUrl() },
    dateModified: "2026-12-15",
    inLanguage: locale,
  };
  return <>
    <main className="wrap article-page" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="policy-nav"><a href={locale === "ar" ? "/ar" : "/"}>{locale === "ar" ? "العودة إلى CareerOS" : "Back to CareerOS"}</a><LanguageToggle locale={locale} /></div>
      <article>
        <header>
          <p className="eyebrow">{locale === "ar" ? "دليل CareerOS" : "CareerOS guide"}</p>
          <h1>{article.title}</h1>
          <p className="lede">{article.description}</p>
        </header>
        {article.sections.map((section) => <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.bullets ? <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul> : null}
        </section>)}
      </article>
      <aside className="article-cta">
        <h2>{locale === "ar" ? "راجع سيرتك مع CareerOS" : "Review your CV with CareerOS"}</h2>
        <p>{locale === "ar" ? "قارن سيرتك بوصف الوظيفة واكتشف فرص التحسين." : "Compare your CV with a job description and find practical improvements."}</p>
        <a className="btn btn-primary" href={locale === "ar" ? "/ar#tool" : "/#tool"}>{locale === "ar" ? "ابدأ التحليل" : "Start an analysis"}</a>
      </aside>
    </main>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </>;
}
