import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";
import SampleReportTrigger from "@/components/SampleReportTrigger";
import Story from "@/components/Story";
import SamplePaper from "@/components/SamplePaper";
import ScoringBar from "@/components/ScoringBar";
import Tool from "@/components/Tool";
import { BENCHMARK_REVIEWED, ROLES } from "@/lib/benchmark";
import { COURSES } from "@/lib/courses";
import { SHELL, type Locale } from "@/lib/i18n";
import { PAGE } from "@/lib/i18n/page";
import { siteUrl } from "@/lib/site";
import { GUIDES, GUIDE_SLUGS } from "@/lib/guides";

const REPO = "https://github.com/mahmoudm333s7-cmd/careeros-ai";

export default function HomePage({ locale }: { locale: Locale }) {
  const hero = SHELL[locale].hero;
  const t = PAGE[locale];
  return (
    <>
      <Nav locale={locale} />

      <main id="top">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": ["SoftwareApplication", "WebApplication"],
          name: "CareerOS",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: siteUrl(locale === "ar" ? "/ar" : "/"),
          description: hero.lede,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          inLanguage: locale,
        }).replace(/</g, "\\u003c") }} />
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow">{hero.eyebrow}</p>
              <h1>{hero.headline}</h1>
              <p>{hero.lede}</p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#tool">{hero.cta}</a>
                <SampleReportTrigger label={hero.sample} />
              </div>
              <p className="hero-note">{hero.note}</p>
            </div>
            <SamplePaper locale={locale} />
          </div>
        </section>

        <section className="wrap">
          <Tool locale={locale} />
        </section>

        <section className="section" id="how">
          <Reveal className="wrap">
            <h2>{t.how.title}</h2>
            <p className="lede">{t.how.lede}</p>
            <Story locale={locale} />
          </Reveal>
        </section>

        <section className="section" id="scoring">
          <Reveal className="wrap">
            <h2>{t.scoring.title}</h2>
            <p className="lede">{t.scoring.lede}</p>
            <ScoringBar locale={locale} />
            <p className="small muted">{t.scoring.note(ROLES.length, BENCHMARK_REVIEWED)}</p>
          </Reveal>
        </section>

        <section className="section" id="limits">
          <Reveal className="wrap">
            <h2>{t.limits.title}</h2>
            <p className="lede">{t.limits.lede}</p>
            <div className="two-col">
              <div>
                <h3>{t.limits.measureTitle}</h3>
                <ul>{t.limits.measure.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
              <div>
                <h3>{t.limits.cannotTitle}</h3>
                <ul>{t.limits.cannot.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="section" id="privacy">
          <Reveal className="wrap">
            <h2>{t.privacy.title}</h2>
            <div className="flow" aria-label={t.privacy.title}>
              <span className="flow-node">{t.privacy.flow[0]}</span>
              <span className="flow-arrow" aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
              <span className="flow-node">{t.privacy.flow[1]}</span>
              <span className="flow-arrow" aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
              <span className="flow-node" dir="ltr">{t.privacy.flow[2]}</span>
              <span className="flow-arrow" aria-hidden="true">{locale === "ar" ? "←" : "→"}</span>
              <span className="flow-node">{t.privacy.flow[3]}</span>
            </div>
            <div className="two-col">
              <div>
                <h3>{t.privacy.doTitle}</h3>
                <ul>{t.privacy.doPoints().map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
              <div>
                <h3>{t.privacy.notFixTitle}</h3>
                <ul>{t.privacy.notFix.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 24 }}>{t.privacy.closing(COURSES.length)}</p>
            <p className="small" style={{ marginTop: 12 }}>
              <a href={locale === "ar" ? "/ar/privacy" : "/privacy"}>{t.privacy.policyLink}</a>
            </p>
          </Reveal>
        </section>

        <section className="section" id="faq">
          <Reveal className="wrap">
            <h2>{locale === "ar" ? "أسئلة شائعة" : "Frequently asked questions"}</h2>
            <div className="faq-list">
              {PAGE[locale].faq.map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
              "@context": "https://schema.org", "@type": "FAQPage",
              mainEntity: PAGE[locale].faq.map((item) => ({
                "@type": "Question", name: item.question,
                acceptedAnswer: { "@type": "Answer", text: item.answer },
              })),
            }).replace(/</g, "\\u003c") }} />
          </Reveal>
        </section>

        <section className="section" id="guides">
          <Reveal className="wrap">
            <h2>{locale === "ar" ? "أدلة عملية لكتابة السيرة" : "Practical CV guides"}</h2>
            <p className="lede">{locale === "ar" ? "نصائح قابلة للتطبيق لتحسين الوضوح والملاءمة دون وعود توظيف زائفة." : "Actionable advice for clearer, more relevant CVs without false hiring promises."}</p>
            <ul className="guide-list">
              {GUIDE_SLUGS.map((slug) => <li key={slug}>
                <a href={`${locale === "ar" ? "/ar" : ""}/${slug}`}>{GUIDES[slug][locale].title}</a>
                <span className="small muted">{GUIDES[slug][locale].description}</span>
              </li>)}
            </ul>
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <span>{t.footer.built}</span>
          <a href={REPO} target="_blank" rel="noreferrer noopener">{t.footer.source}</a>
          <a href={locale === "ar" ? "/ar/privacy" : "/privacy"}>{t.privacy.policyLink}</a>
          <a href={locale === "ar" ? "/ar" : "/"} lang="en">English</a>
          <a href="/ar" lang="ar">العربية</a>
        </div>
      </footer>
    </>
  );
}
