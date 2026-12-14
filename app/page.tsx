import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";
import SampleReportTrigger from "@/components/SampleReportTrigger";
import Story from "@/components/Story";
import SamplePaper from "@/components/SamplePaper";
import ScoringBar from "@/components/ScoringBar";
import Tool from "@/components/Tool";
import { BENCHMARK_REVIEWED, ROLES } from "@/lib/benchmark";
import { COURSES } from "@/lib/courses";
import { DAILY_LIMIT } from "@/lib/ratelimit";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, SHELL, isLocale, type Locale } from "@/lib/i18n";
import { PAGE } from "@/lib/i18n/page";

const REPO = "https://github.com/mahmoudm333s7-cmd/careeros-ai";

export default async function Home() {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(stored) ? stored : "en";
  const hero = SHELL[locale].hero;
  const t = PAGE[locale];
  return (
    <>
      <Nav locale={locale} />

      <main id="top">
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
                <ul>
                  {t.limits.measure.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{t.limits.cannotTitle}</h3>
                <ul>
                  {t.limits.cannot.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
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
                <ul>
                  {t.privacy.doPoints(DAILY_LIMIT).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{t.privacy.notFixTitle}</h3>
                <ul>
                  {t.privacy.notFix.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 24 }}>{t.privacy.closing(COURSES.length)}</p>
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <span>{t.footer.built}</span>
          <a href={REPO} target="_blank" rel="noreferrer noopener">{t.footer.source}</a>
        </div>
      </footer>
    </>
  );
}
