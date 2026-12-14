"use client";

import { useEffect, useMemo, useState } from "react";
import { SAMPLE, SAMPLE_CV, SAMPLE_JOB } from "@/lib/sample";
import { scoreLocally } from "@/lib/score";
import { suggestLine } from "@/lib/suggest";
import { PAGE } from "@/lib/i18n/page";
import type { Locale } from "@/lib/i18n";

function stepsFor(locale: Locale) {
  const t = PAGE[locale].story;
  return [
    { n: "1", title: t.read, body: t.readBody },
    { n: "2", title: t.count, body: t.countBody },
    { n: "3", title: t.judge, body: t.judgeBody },
  ];
}

function ReadVisual({ locale }: { locale: Locale }) {
  const v = PAGE[locale].storyVisual;
  const lines = SAMPLE_CV.split("\n").filter((line) => line.trim()).slice(0, 7);
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">{v.cards[0]}</p>
      {lines.map((line, index) => {
        const heading = /^[A-Z][A-Z\s]+$/.test(line.trim()) && line.trim().length < 24;
        return (
          <p key={index} className={`story-line${heading ? " is-heading" : ""}`} style={{ ["--i" as string]: index }}>
            {line.trim()}
            {heading ? <span className="story-tag">{v.sectionTag}</span> : null}
          </p>
        );
      })}
    </div>
  );
}

function CountVisual({ locale }: { locale: Locale }) {
  const v = PAGE[locale].storyVisual;
  const local = useMemo(
    () => scoreLocally({ cvText: SAMPLE_CV, jobTitle: SAMPLE.jobTitle, jobText: SAMPLE_JOB, roleId: null }),
    [],
  );
  const rows = [
    { label: v.countRows[0], value: local.facts.wordCount },
    { label: v.countRows[1], value: local.facts.bulletCount },
    { label: v.countRows[2], value: local.facts.quantifiedBullets },
    { label: v.countRows[3], value: local.keywords.missing.length },
  ];
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">{v.cards[1]}</p>
      {rows.map((row, index) => (
        <p key={row.label} className="story-metric" style={{ ["--i" as string]: index }}>
          <span>{row.label}</span>
          <strong className="num">{row.value}</strong>
        </p>
      ))}
      <p className="small muted">{v.countNote}</p>
    </div>
  );
}

function JudgeVisual({ locale }: { locale: Locale }) {
  const v = PAGE[locale].storyVisual;
  const weak = SAMPLE.weakLines[0];
  const suggestion = weak ? suggestLine(weak.text) : null;
  return (
    <div className="story-visual" dir="ltr">
      <p className="card-label">{v.cards[2]}</p>
      <p className="story-line is-weak">{weak?.text ?? "Responsible for data analysis tasks"}</p>
      <p className="small muted">{weak?.note ?? "Describes a duty, not a result"}</p>
      {suggestion ? (
        <>
          <p className="story-line is-rewrite">{suggestion.after}</p>
          <p className="small muted">{v.rewriteNote}</p>
        </>
      ) : null}
    </div>
  );
}

const VISUALS = [ReadVisual, CountVisual, JudgeVisual];

export default function Story({ locale }: { locale: Locale }) {
  const STEPS = stepsFor(locale);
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
              <Visual locale={locale} />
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
          <Active locale={locale} />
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
