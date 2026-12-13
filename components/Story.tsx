"use client";

import { useEffect, useMemo, useState } from "react";
import { SAMPLE, SAMPLE_CV, SAMPLE_JOB } from "@/lib/sample";
import { scoreLocally } from "@/lib/score";
import { suggestLine } from "@/lib/suggest";

const STEPS = [
  {
    n: "1",
    title: "Read",
    body: "PDF text is pulled out page by page, Word files through their own document format, TXT decoded as text. A scanned PDF is refused with a message saying so instead of being analysed as noise.",
  },
  {
    n: "2",
    title: "Count",
    body: "Sections, contact details, dates, bullets, how many carry a number, how many open with a real verb, word count, density, and the skills this posting asks for. All in code, so the same CV always scores the same.",
  },
  {
    n: "3",
    title: "Judge",
    body: "Gemini reads the redacted text and writes the strengths, the gaps and the line rewrites, each with a confidence. Every rewrite is checked against your real text and dropped if the line is not there.",
  },
];

function ReadVisual() {
  const lines = SAMPLE_CV.split("\n").filter((line) => line.trim()).slice(0, 7);
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">Read · sample CV</p>
      {lines.map((line, index) => {
        const heading = /^[A-Z][A-Z\s]+$/.test(line.trim()) && line.trim().length < 24;
        return (
          <p key={index} className={`story-line${heading ? " is-heading" : ""}`} style={{ ["--i" as string]: index }}>
            {line.trim()}
            {heading ? <span className="story-tag">section detected</span> : null}
          </p>
        );
      })}
    </div>
  );
}

function CountVisual() {
  const local = useMemo(
    () => scoreLocally({ cvText: SAMPLE_CV, jobTitle: SAMPLE.jobTitle, jobText: SAMPLE_JOB, roleId: null }),
    [],
  );
  const rows = [
    { label: "Words", value: local.facts.wordCount },
    { label: "Bullets", value: local.facts.bulletCount },
    { label: "With a number", value: local.facts.quantifiedBullets },
    { label: "Missing keywords", value: local.keywords.missing.length },
  ];
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">Count · same sample CV</p>
      {rows.map((row, index) => (
        <p key={row.label} className="story-metric" style={{ ["--i" as string]: index }}>
          <span>{row.label}</span>
          <strong className="num">{row.value}</strong>
        </p>
      ))}
      <p className="small muted">All counted in code. The same CV always produces the same numbers.</p>
    </div>
  );
}

function JudgeVisual() {
  const weak = SAMPLE.weakLines[0];
  const suggestion = weak ? suggestLine(weak.text) : null;
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">Judge · one weak line</p>
      <p className="story-line is-weak">{weak?.text ?? "Responsible for data analysis tasks"}</p>
      <p className="small muted">{weak?.note ?? "Describes a duty, not a result"}</p>
      {suggestion ? (
        <>
          <p className="story-line is-rewrite">{suggestion.after}</p>
          <p className="small muted">Rule-based rewrite, checked against your own text.</p>
        </>
      ) : null}
    </div>
  );
}

const VISUALS = [ReadVisual, CountVisual, JudgeVisual];

export default function Story() {
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    const update = () => setPinned(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const blocks = Array.from(document.querySelectorAll<HTMLElement>("[data-story-step]"));
    if (!blocks.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset.storyStep);
          if (!Number.isNaN(index)) setActive(index);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [pinned]);

  if (!pinned) {
    return (
      <div className="steps-row">
        {STEPS.map((step, index) => {
          const Visual = VISUALS[index];
          return (
            <div className="step-card" key={step.n}>
              <span className="n">{step.n}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              <Visual />
            </div>
          );
        })}
      </div>
    );
  }

  const Active = VISUALS[active];

  return (
    <div className="story">
      <div className="story-stage">
        <div className="story-stage-inner">
          <p className="story-progress" aria-hidden="true">
            {STEPS.map((step, index) => (
              <span key={step.n} className={index === active ? "is-active" : ""} />
            ))}
          </p>
          <Active />
        </div>
      </div>
      <div className="story-copy">
        {STEPS.map((step, index) => (
          <div className="story-step" data-story-step={index} key={step.n}>
            <span className="n">{step.n}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
