"use client";

import { useEffect, useRef, useState } from "react";
import { SAMPLE } from "@/lib/sample";
import { isBulletLine, stripBulletMarker } from "@/lib/text";

/**
 * The hero sheet. Every number and every highlight on it comes from
 * lib/sample.ts, which runs the real scorer over a fictional CV and job posting.
 * The score is plain text in the server-rendered HTML: there is no count-up here
 * and nothing starts at zero.
 */
export default function SamplePaper() {
  const [revealed, setRevealed] = useState(false);
  const [found, setFound] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setRevealed(true);
      setFound(true);
      return;
    }
    const element = sheetRef.current;
    if (!element || !("IntersectionObserver" in window)) {
      setRevealed(true);
      setFound(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setRevealed(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!revealed) return;
    const timer = window.setTimeout(() => setFound(true), 1500);
    return () => window.clearTimeout(timer);
  }, [revealed]);

  const lines = SAMPLE.cvText.split("\n");
  const weak = new Map(SAMPLE.weakLines.map((line) => [line.text, line]));

  return (
    <div className="hero-art" id="sample" ref={sheetRef}>
      <figure className="sample-figure">
        <div className="paper sample-paper" dir="ltr">
          <div className="beam" aria-hidden="true" />
          <span className="paper-tag">Sample</span>
          <div className="sample-body">
            {lines.map((line, index) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={index} className="paper-line empty" />;

              if (isBulletLine(line)) {
                const body = stripBulletMarker(line);
                const marked = weak.get(body);
                const tone = marked ? marked.tone : "good";
                return (
                  <p className="paper-line" key={index}>
                    <span className={`mark ${tone}${revealed ? " on" : ""}`} style={{ ["--d" as string]: `${0.7 + index * 0.12}s` }}>
                      {body}
                    </span>
                    {marked ? <span className={`line-note note-${tone}`}>{marked.note}</span> : null}
                  </p>
                );
              }

              const isHeading = /^[A-Z][A-Z\s]+$/.test(trimmed) && trimmed.length < 24;
              const isTitle = index === 0;
              return (
                <p key={index} className={`paper-line${isHeading ? " paper-h" : ""}${isTitle ? " paper-title" : ""}${index === 1 ? " paper-sub" : ""}`}>
                  {trimmed}
                </p>
              );
            })}
          </div>

          <div className="chips hero-chips">
            {SAMPLE.missingKeywords.map((term) => (
              <span className="chip chip-missing" key={term}>
                {term}
              </span>
            ))}
          </div>
        </div>

        <figcaption className="sample-caption">
          <span className={`sample-score num${found ? " is-found" : ""}`}>
            {found ? `CareerOS found ${SAMPLE.opportunities} opportunities in this sample` : "Before CareerOS"}
          </span>
          <span className="sample-score-detail">
            Score {SAMPLE.score}/100 · {SAMPLE.missingKeywords.length} missing keywords ·{" "}
            {SAMPLE.weakLines.length} weak lines
          </span>
          <span className="small muted">See what the analysis catches before you upload your own CV.</span>
        </figcaption>
      </figure>

      <ul className="hero-annot">
        <li className="annot"><i className="bad" aria-hidden="true" />Weak line: no result, no number</li>
        <li className="annot"><i className="good" aria-hidden="true" />Measurable line: action and a number</li>
        <li className="annot"><i className="bad dashed" aria-hidden="true" />Dashed: asked for by the job, missing from the CV</li>
      </ul>
    </div>
  );
}
