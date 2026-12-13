import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";
import SampleReportTrigger from "@/components/SampleReportTrigger";
import SamplePaper from "@/components/SamplePaper";
import ScoringBar from "@/components/ScoringBar";
import Tool from "@/components/Tool";
import { BENCHMARK_REVIEWED, ROLES } from "@/lib/benchmark";
import { COURSES } from "@/lib/courses";
import { DAILY_LIMIT } from "@/lib/ratelimit";

const REPO = "https://github.com/mahmoudm333s7-cmd/careeros-ai";

export default function Home() {
  return (
    <>
      <Nav />

      <main id="top">
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <p className="hero-eyebrow">Free ATS-style CV check</p>
              <h1>Find out why your CV gets filtered before a person reads it.</h1>
              <p>
                Upload your CV and the job you want. CareerOS reads both, highlights the lines that lose interviews,
                and shows the skills the posting asks for that your CV never mentions.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#tool">Analyse my CV for free</a>
                <SampleReportTrigger />
              </div>
              <p className="hero-note">No account · Free to try · Your report stays in this browser tab</p>
            </div>
            <SamplePaper />
          </div>
        </section>

        <section className="wrap">
          <Tool />
        </section>

        <section className="section" id="how">
          <Reveal className="wrap">
            <h2>How it works</h2>
            <p className="lede">Three things happen, in this order. Two are measurements, one is judgement.</p>
            <div className="steps-row">
              <div className="step-card">
                <span className="n">1</span>
                <h3>Read</h3>
                <p>
                  PDF text is pulled out page by page, Word files through their own document format, TXT decoded as
                  text. A scanned PDF is refused with a message saying so instead of being analysed as noise.
                </p>
              </div>
              <div className="step-card">
                <span className="n">2</span>
                <h3>Count</h3>
                <p>
                  Sections, contact details, dates, bullets, how many carry a number, how many open with a real verb,
                  word count, density, and the skills this posting asks for. All in code, so the same CV always scores
                  the same.
                </p>
              </div>
              <div className="step-card">
                <span className="n">3</span>
                <h3>Judge</h3>
                <p>
                  Gemini reads the redacted text and writes the strengths, the gaps and the line rewrites, each with a
                  confidence. Every rewrite is checked against your real text and dropped if the line is not there.
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="section" id="scoring">
          <Reveal className="wrap">
            <h2>How the score is built</h2>
            <p className="lede">Five subscores, each weighted. Pick one to see what it measures.</p>
            <ScoringBar />
            <p className="small muted">
              {ROLES.length} role benchmarks, last reviewed {BENCHMARK_REVIEWED}. They list requirements that recur in
              public job postings; they never contain anyone&apos;s CV.
            </p>
          </Reveal>
        </section>

        <section className="section" id="limits">
          <Reveal className="wrap">
            <h2>Limits</h2>
            <p className="lede">Worth knowing before you trust a number on a screen.</p>
            <div className="two-col">
              <div>
                <h3>What we measure</h3>
                <ul>
                  <li>Which sections exist and can be found by a parser.</li>
                  <li>How many bullets carry a number, and how many open with a strong verb.</li>
                  <li>Contact details, date ranges, bullet length, first-person voice, shouted lines.</li>
                  <li>Which tracked skills from the posting and the role benchmark appear in your text.</li>
                  <li>Word count and density against the 1-2 page range recruiters read.</li>
                </ul>
              </div>
              <div>
                <h3>What we can&apos;t</h3>
                <ul>
                  <li>Tell you whether a human will like you. This measures what a parser and a fast reader see.</li>
                  <li>Know today&apos;s postings: the benchmark is curated, not a live crawl. A niche role falls back to
                    the closest one, and the report says so.</li>
                  <li>Read meaning in synonyms perfectly. &quot;Built pipelines in Airflow&quot; and a posting asking for
                    &quot;orchestration&quot; is a match a human sees faster than the keyword pass.</li>
                  <li>Predict a specific vendor&apos;s ATS. It scores the properties most parsers share.</li>
                  <li>Guarantee the AI review: it runs on a free tier and can be rate-limited by Google. Your score
                    never depends on it.</li>
                </ul>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="section" id="privacy">
          <Reveal className="wrap">
            <h2>Privacy</h2>
            <div className="flow" aria-label="What happens to your CV">
              <span className="flow-node">Your browser</span>
              <span className="flow-arrow" aria-hidden="true">→</span>
              <span className="flow-node">This server</span>
              <span className="flow-arrow" aria-hidden="true">→</span>
              <span className="flow-node">Google Gemini</span>
              <span className="flow-arrow" aria-hidden="true">→</span>
              <span className="flow-node">Report in your tab</span>
            </div>
            <div className="two-col">
              <div>
                <h3>What we do</h3>
                <ul>
                  <li>Your CV is read in memory for one request. It is not written to a database, a bucket or a log.</li>
                  <li>Before anything is sent to Google, code removes your name line, email, phone numbers, profile
                    links, street address and the contact line. The report tells you exactly what was removed.</li>
                  <li>The report lives in this browser tab. Close it and the report is gone.</li>
                  <li>No account, no email capture, no analytics, no tracking pixels.</li>
                  <li>{DAILY_LIMIT} analyses per visitor per day, counted by IP and by a cookie.</li>
                </ul>
              </div>
              <div>
                <h3>What that does not fix</h3>
                <ul>
                  <li>
                    The rest of your CV text is still sent to Google Gemini. On the free tier, Google&apos;s terms allow
                    submitted content to be used to improve its products, and human reviewers may read it. Those terms
                    also say not to submit personal data, and a CV is personal data.
                  </li>
                  <li>
                    Redaction lowers the risk; it does not remove it. A unique employer, university, project or
                    publication can still identify you.
                  </li>
                  <li>
                    Google requires the paid service for users in the EEA, the UK and Switzerland. This deployment runs
                    on the free tier, so treat it accordingly.
                  </li>
                  <li>Do not upload a CV you are not willing to send to a third-party model.</li>
                </ul>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 24 }}>
              {COURSES.length} courses in the recommendations, each with a real provider link, checked when the list was
              last reviewed.
            </p>
          </Reveal>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <span>Built by Mahmoud Khalaf-Allah</span>
          <a href={REPO} target="_blank" rel="noreferrer noopener">Source code</a>
        </div>
      </footer>
    </>
  );
}
