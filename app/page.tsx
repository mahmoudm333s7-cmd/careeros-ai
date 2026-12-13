import Analyzer from "@/components/Analyzer";
import { BENCHMARK_REVIEWED, ROLES } from "@/lib/benchmark";
import { COURSES } from "@/lib/courses";
import { WEIGHTS, WEIGHT_EXPLANATIONS } from "@/lib/scoring";
import { DAILY_LIMIT } from "@/lib/ratelimit";

const SUBSCORE_ORDER = ["keywordMatch", "sections", "achievements", "formatting", "length"] as const;
const SUBSCORE_NAMES: Record<string, string> = {
  keywordMatch: "Keyword match",
  sections: "Section completeness",
  achievements: "Quantified achievements",
  formatting: "Formatting and parseability",
  length: "Length and density",
};

export default function Home() {
  const repo = "https://github.com/mahmoudm333s7-cmd/careeros-ai";

  return (
    <>
      <header className="site-header">
        <div className="wrap">
          <a className="brand" href="#top" aria-label="CareerOS home">
            <span className="brand-mark" aria-hidden="true">CO</span>
            <span>
              CareerOS
              <span className="brand-sub" style={{ display: "block" }}>CV intelligence</span>
            </span>
          </a>
          <nav className="nav" aria-label="Sections">
            <a href="#how">How it works</a>
            <a href="#scoring">Scoring</a>
            <a href="#limits">Limits</a>
            <a className="nav-cta" href={repo} target="_blank" rel="noreferrer noopener">Source</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="wrap">
            <span className="eyebrow">
              <span className="dot" aria-hidden="true" />
              Free · No sign-up · Nothing stored
            </span>
            <h1>
              Find out why your CV gets <em>filtered</em> before a person reads it.
            </h1>
            <p className="lede">
              Upload your CV and the job you want. CareerOS reads both, scores the CV the way an applicant
              tracking system and a busy recruiter would, and shows you the exact lines costing you interviews.
            </p>
            <div className="hero-facts">
              <span><span className="dot" aria-hidden="true" />Real text extraction from PDF, DOCX and TXT</span>
              <span><span className="dot" aria-hidden="true" />Compared against {ROLES.length} role benchmarks</span>
              <span><span className="dot" aria-hidden="true" />{COURSES.length} courses, free and paid</span>
            </div>
          </div>
        </section>

        <div className="wrap panel-stack">
          <Analyzer />
        </div>

        <section className="section" id="how">
          <div className="wrap">
            <div className="section-head">
              <h2>Three things happen, none of them hand-wavy</h2>
              <p>
                The numbers come from your document, not from a language model&apos;s impression of it. The model
                only writes the parts that need judgement.
              </p>
            </div>
            <div className="grid-3">
              <div className="card step-card">
                <span className="n">01</span>
                <h3>Your CV is read properly</h3>
                <p>
                  PDF text is pulled out page by page, Word files through their own document format, TXT decoded as
                  text. A scanned or image-only PDF is refused with a clear message instead of being analysed as
                  garbage.
                </p>
              </div>
              <div className="card step-card">
                <span className="n">02</span>
                <h3>It is measured</h3>
                <p>
                  Sections, contact details, dates, bullet count, how many bullets carry a number, how many open
                  with a real verb, word count and density, and which skills the posting asks for that your CV
                  never mentions. All counted in code, so the same CV always scores the same.
                </p>
              </div>
              <div className="card step-card">
                <span className="n">03</span>
                <h3>The AI does the judgement</h3>
                <p>
                  Gemini reads the CV and the posting and writes the strengths, the gaps, and rewrites of specific
                  lines, each with a confidence and a one-line reason. Every rewrite it suggests is checked against
                  your actual text, and dropped if the line is not really there.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="scoring">
          <div className="wrap">
            <div className="section-head">
              <h2>How the score is built</h2>
              <p>
                Five subscores, each weighted, each with a written reason you can argue with. The overall score is
                their weighted average, rounded.
              </p>
            </div>
            <div className="score-table">
              {SUBSCORE_ORDER.map((key) => (
                <div className="score-row" key={key}>
                  <span className="name">{SUBSCORE_NAMES[key]}</span>
                  <span className="wt">{WEIGHTS[key]}%</span>
                  <span className="desc">{WEIGHT_EXPLANATIONS[key]}</span>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 14 }}>
              Role benchmarks last reviewed {BENCHMARK_REVIEWED}. They list the requirements that recur in public job
              postings for each role, never anyone&apos;s CV.
            </p>
          </div>
        </section>

        <section className="section" id="limits">
          <div className="wrap">
            <div className="section-head">
              <h2>What this does not do</h2>
              <p>Worth knowing before you trust a number on a screen.</p>
            </div>
            <div className="limits">
              <div className="card card-pad">
                <h3>Honest limits</h3>
                <ul>
                  <li>
                    It cannot tell you if a human will like you. It measures what a parser and a fast reader can
                    see.
                  </li>
                  <li>
                    The benchmark is a curated set of requirements per role, not a live crawl of today&apos;s
                    postings. A niche role falls back to the closest benchmark, and the report says so.
                  </li>
                  <li>
                    Keyword matching is literal. If you wrote &quot;built pipelines in Airflow&quot; and the posting
                    says &quot;orchestration&quot;, a human sees the match and the keyword pass may not.
                  </li>
                  <li>
                    ATS behaviour differs by vendor. This scores the properties that most parsers share.
                  </li>
                </ul>
              </div>
              <div className="card card-pad">
                <h3>Privacy and cost</h3>
                <ul>
                  <li>
                    Your CV is parsed in memory for this one request. It is not written to a database, a bucket or a
                    log, and the report lives only in this browser tab until you close it.
                  </li>
                  <li>
                    The text is sent to Google&apos;s Gemini API for the qualitative part, under their terms, on the
                    free tier.
                  </li>
                  <li>{DAILY_LIMIT} analyses per visitor per day, so one free API key is not drained.</li>
                  <li>No account, no email, no tracking pixels.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <span>CareerOS · built by Mahmoud Khalaf-Allah</span>
          <span style={{ display: "flex", gap: 22 }}>
            <a href={repo} target="_blank" rel="noreferrer noopener">Source code</a>
            <a href="#top">Back to top</a>
          </span>
        </div>
      </footer>
    </>
  );
}
