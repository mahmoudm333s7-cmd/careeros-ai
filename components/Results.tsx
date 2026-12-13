"use client";

import { useEffect, useRef, useState } from "react";
import { buildMarkdownReport } from "@/lib/report";
import type { AnalysisResult, SubScore } from "@/lib/types";

function tone(score: number): "good" | "warn" | "bad" {
  if (score >= 75) return "good";
  if (score >= 50) return "warn";
  return "bad";
}

function confTone(confidence: number): { cls: string; label: string } {
  if (confidence >= 0.75) return { cls: "conf-high", label: "high" };
  if (confidence >= 0.5) return { cls: "conf-mid", label: "medium" };
  return { cls: "conf-low", label: "low" };
}

function Gauge({ score }: { score: number }) {
  const radius = 82;
  const circumference = 2 * Math.PI * radius;
  const colour =
    score >= 85 ? "#0b7a4b" : score >= 70 ? "#2f5cf6" : score >= 50 ? "#c2740a" : "#ad1f1f";
  return (
    <div className="gauge">
      <svg width="190" height="190" viewBox="0 0 190 190" role="img" aria-label={`Overall score ${score} out of 100`}>
        <circle cx="95" cy="95" r={radius} fill="none" stroke="#e9edf5" strokeWidth="13" />
        <circle
          cx="95"
          cy="95"
          r={radius}
          fill="none"
          stroke={colour}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - Math.min(100, Math.max(0, score)) / 100)}
        />
      </svg>
      <div className="gauge-value">
        <span className="gauge-number" style={{ color: colour }}>
          {score}
        </span>
        <span className="gauge-of">out of 100</span>
      </div>
    </div>
  );
}

function SubScoreRow({ sub }: { sub: SubScore }) {
  const t = tone(sub.score);
  return (
    <div className="subscore">
      <div className="subscore-head">
        <span className="label">{sub.label}</span>
        <span className="weight">weight {sub.weight}%</span>
        <span className={`score tone-${t}`}>{sub.score}</span>
      </div>
      <div className="meter">
        <i className={`fill-${t}`} style={{ width: `${sub.score}%` }} />
      </div>
      <p className="reason">{sub.reason}</p>
      <details>
        <summary>What we measured</summary>
        <ul>
          {sub.details.map((detail, index) => (
            <li key={index}>{detail}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default function Results({ result, onReset }: { result: AnalysisResult; onReset: () => void }) {
  const [copied, setCopied] = useState(false);
  const topRef = useRef<HTMLElement>(null);
  const { scores, cv, job, keywords, benchmark, ai, courses, meta } = result;

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const slug = job.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "report";

  function download(content: string, mime: string, extension: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `careeros-${slug}.${extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function copySummary() {
    const text = `CareerOS - ${job.title}\nOverall ATS score: ${scores.overall}/100 (${scores.band})\n${scores.subscores
      .map((s) => `${s.label}: ${s.score}/100`)
      .join("\n")}\nMissing keywords: ${keywords.missing.slice(0, 8).map((k) => k.label).join(", ") || "none"}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  const matched = keywords.matched.filter((k) => k.weight >= 2).slice(0, 18);
  const missing = keywords.missing.filter((k) => k.weight >= 2).slice(0, 18);
  const missingOther = keywords.missing.filter((k) => k.weight < 2).slice(0, 10);

  return (
    <section className="results" aria-live="polite" ref={topRef}>
      {meta.aiMode === "stub" && (
        <div className="alert stub-banner" style={{ marginBottom: 18 }}>
          <span aria-hidden="true">STUB</span>
          <span>
            <strong>This report was produced with the stub AI.</strong> The scores and keyword analysis are real
            measurements of your CV. The strengths, gaps and rewrites below are placeholders, not a model&apos;s
            judgement.
          </span>
        </div>
      )}

      <div className="results-top">
        <div className="card score-card">
          <span className="band">{scores.band}</span>
          <Gauge score={scores.overall} />
          <p className="headline">{scores.headline}</p>
          <div className="score-meta">
            <span>{cv.words} words</span>
            <span>{cv.bullets} bullets</span>
            <span>{cv.quantifiedBullets} quantified</span>
          </div>
        </div>

        <div className="card">
          <div className="card-pad" style={{ paddingBottom: 4 }}>
            <h3>Where the score comes from</h3>
            <p className="small muted" style={{ marginTop: 6 }}>
              {job.title} · {cv.fileName} ({cv.fileKind.toUpperCase()}
              {cv.pages ? `, ${cv.pages} page${cv.pages === 1 ? "" : "s"}` : ""})
            </p>
          </div>
          <div className="subscores">
            {scores.subscores.map((sub) => (
              <SubScoreRow key={sub.key} sub={sub} />
            ))}
          </div>
        </div>
      </div>

      <div className="card card-pad section-gap">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <h3>Keyword coverage: {keywords.coverage}%</h3>
          <span className="small muted">
            {keywords.matched.length} present · {keywords.missing.length} missing · weighted by importance
          </span>
        </div>
        {missing.length > 0 && (
          <>
            <h4 style={{ marginTop: 18, color: "var(--bad)" }}>Asked for, missing from your CV</h4>
            <div className="chips">
              {missing.map((item) => (
                <span key={item.id} className="chip chip-miss" title={item.required ? "Core skill for this role" : "Secondary skill"}>
                  {item.label}
                </span>
              ))}
              {missingOther.map((item) => (
                <span key={item.id} className="chip chip-miss" style={{ opacity: 0.75 }}>
                  {item.label}
                </span>
              ))}
            </div>
          </>
        )}
        {matched.length > 0 && (
          <>
            <h4 style={{ marginTop: 18, color: "var(--good)" }}>Present and counted</h4>
            <div className="chips">
              {matched.map((item) => (
                <span key={item.id} className="chip chip-have">
                  {item.label}
                </span>
              ))}
            </div>
          </>
        )}
        {keywords.missing.length === 0 && (
          <p className="small muted" style={{ marginTop: 12 }}>
            Nothing tracked in this posting or the role benchmark is missing from your CV.
          </p>
        )}
        {ai.keywordSuggestions.length > 0 && (
          <>
            <h4 style={{ marginTop: 18 }}>Also worth adding, in the posting&apos;s own words</h4>
            <div className="chips">
              {ai.keywordSuggestions.map((term) => (
                <span key={term} className="chip chip-neutral">
                  {term}
                </span>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="card card-pad section-gap">
        <h3>
          Fit against the {benchmark.roleTitle} benchmark: {benchmark.coverage}%
        </h3>
        <p className="small muted" style={{ marginTop: 6 }}>
          {benchmark.matchedFrom === "selection"
            ? "You chose this role."
            : benchmark.matchedFrom === "job-title"
              ? "Chosen automatically from the job title."
              : benchmark.matchedFrom === "job-text"
                ? "Chosen automatically from the body of the posting."
                : "No confident match, so this is the closest benchmark. Pick the role yourself for a sharper read."}
        </p>
        <div className="chips">
          {benchmark.skills.map((skill) => (
            <span key={skill.id} className={`chip ${skill.present ? "chip-have" : "chip-miss"}`}>
              {skill.label}
              {skill.required ? "" : " ·"}
            </span>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          A dot marks a secondary skill. Benchmarks list requirements that recur in public postings for the role;
          they never contain anyone&apos;s CV.
        </p>
      </div>

      <div className="card card-pad section-gap">
        <h3>The written review</h3>
        <p style={{ marginTop: 8, fontSize: "0.92rem", color: "var(--ink-2)" }}>{ai.summary}</p>

        {ai.strengths.length > 0 && (
          <>
            <h4 style={{ marginTop: 22 }}>Strengths</h4>
            <div className="findings" style={{ marginTop: 10 }}>
              {ai.strengths.map((item, index) => {
                const conf = confTone(item.confidence);
                return (
                  <div className="finding" key={index}>
                    <div className="finding-head">
                      <span className="t">{item.title}</span>
                      <span className={`conf ${conf.cls}`}>{conf.label}</span>
                    </div>
                    <p className="d">{item.detail}</p>
                    <p className="r">Why: {item.reason}</p>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {ai.gaps.length > 0 && (
          <>
            <h4 style={{ marginTop: 22 }}>Gaps costing you interviews</h4>
            <div className="findings" style={{ marginTop: 10 }}>
              {ai.gaps.map((item, index) => {
                const conf = confTone(item.confidence);
                return (
                  <div className="finding" key={index}>
                    <div className="finding-head">
                      <span className="t">{item.title}</span>
                      <span className={`conf ${conf.cls}`}>{conf.label}</span>
                    </div>
                    <p className="d">{item.detail}</p>
                    <p className="r">Why: {item.reason}</p>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {ai.rewrites.length > 0 && (
          <>
            <h4 style={{ marginTop: 22 }}>Rewrites for specific lines</h4>
            <div style={{ marginTop: 10 }}>
              {ai.rewrites.map((item, index) => {
                const conf = confTone(item.confidence);
                return (
                  <div className="rewrite" key={index}>
                    <div className="rewrite-row before">
                      <span className="tag">In your CV</span>
                      {item.before}
                    </div>
                    <div className="rewrite-row after">
                      <span className="tag">Rewritten</span>
                      {item.after}
                    </div>
                    <div className="rewrite-why">
                      <span>{item.why}</span>
                      <span className={`conf ${conf.cls}`} style={{ marginLeft: "auto" }}>
                        {conf.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {courses.length > 0 && (
        <div className="card card-pad section-gap">
          <h3>Courses that close these gaps</h3>
          <p className="small muted" style={{ marginTop: 6 }}>
            Picked from {courses.filter((c) => c.free).length} free and {courses.filter((c) => !c.free).length} paid
            options, matched to the skills this posting wants and your CV does not show.
          </p>
          <div className="courses" style={{ marginTop: 14 }}>
            {courses.map((course) => (
              <div className="course" key={course.id}>
                <span className="provider">{course.provider}</span>
                <span className="title">{course.title}</span>
                <span className="why">{course.why}</span>
                <div className="row">
                  <span className={`chip ${course.free ? "chip-free" : "chip-paid"}`}>
                    {course.free ? "Free" : course.price ?? "Paid"}
                  </span>
                  {course.hours ? <span className="small muted">{course.hours}h</span> : null}
                  <a href={course.url} target="_blank" rel="noreferrer noopener" style={{ marginLeft: "auto" }}>
                    Open
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card card-pad section-gap">
        <h3>Notes and limits of this report</h3>
        <ul className="notes" style={{ marginTop: 12 }}>
          {result.notes.map((note, index) => (
            <li key={index}>{note}</li>
          ))}
        </ul>
        <div className="export-row" style={{ marginTop: 20 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => download(buildMarkdownReport(result), "text/markdown", "md")}>
            Download report (.md)
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => download(JSON.stringify(result, null, 2), "application/json", "json")}
          >
            Download data (.json)
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={copySummary}>
            {copied ? "Copied" : "Copy score summary"}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()}>
            Print / save as PDF
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onReset} style={{ marginLeft: "auto" }}>
            Analyse another CV
          </button>
        </div>
        <p className="small muted" style={{ marginTop: 14 }}>
          Generated {new Date(meta.generatedAt).toLocaleString()} in {Math.round(meta.durationMs / 100) / 10}s
          {meta.aiMode === "stub" ? " · stub AI" : meta.model ? ` · ${meta.model}` : ""} · {meta.rateLimit.remaining}{" "}
          of {meta.rateLimit.limit} analyses left today.
        </p>
      </div>
    </section>
  );
}
