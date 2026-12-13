"use client";

import { useEffect, useState } from "react";

const LINES = [
  { text: "Responsible for data analysis tasks", tone: "bad", delay: "0.8s" },
  { text: "Worked with databases", tone: "warn", delay: "1.2s" },
  { text: "Cut report time by 40% with a Python script", tone: "good", delay: "1.6s" },
];

const NOTES = [
  { tone: "bad", text: "Responsible for data analysis tasks", note: "Weak opening, no result" },
  { tone: "warn", text: "Worked with databases", note: "Which one? How much data?" },
  { tone: "good", text: "Cut report time by 40% with a Python script", note: "Action and number" },
];

const MISSING = ["SQL", "Tableau", "A/B testing"];

export default function SamplePaper() {
  const [on, setOn] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setOn(true);
      setScore(62);
      return;
    }
    const marks = window.setTimeout(() => setOn(true), 60);
    const start = 2600;
    let frame = 0;
    const counter = window.setTimeout(() => {
      const t0 = performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - t0) / 900);
        setScore(Math.round(62 * progress));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }, start);
    return () => {
      window.clearTimeout(marks);
      window.clearTimeout(counter);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="hero-art" id="sample">
      <div className="paper">
        <div className="beam" aria-hidden="true" />
        <span className="paper-tag">Sample</span>
        <p className="paper-title">Alex Doe · Data Analyst</p>
        <p className="paper-line dim">SUMMARY</p>
        <p className="paper-line">Analyst with two years on reporting pipelines.</p>
        <p className="paper-line dim" style={{ marginTop: 12 }}>EXPERIENCE</p>
        {LINES.map((line) => (
          <p className="paper-line" key={line.text}>
            <span className={`mark ${line.tone}${on ? " on" : ""}`} style={{ ["--d" as string]: line.delay }}>
              {line.text}
            </span>
          </p>
        ))}
        <p className="paper-line dim" style={{ marginTop: 12 }}>SKILLS</p>
        <p className="paper-line">Python, pandas, PostgreSQL, Git</p>
        <p className="paper-line dim" style={{ marginTop: 12 }}>EDUCATION</p>
        <p className="paper-line">BSc Statistics, 2024</p>

        <div className="hero-chips chips" style={{ marginTop: 16 }}>
          {MISSING.map((term) => (
            <span className="chip chip-missing" key={term}>{term}</span>
          ))}
        </div>
      </div>

      <div className="hero-annot">
        {NOTES.map((item) => (
          <span className="annot" key={item.text}>
            <i className={item.tone} aria-hidden="true" />
            {item.note}
          </span>
        ))}
        <span className="annot">
          <i className="bad" aria-hidden="true" />
          Dashed keywords: asked for by the job, missing from the CV
        </span>
        <span className="annot num">Score for this sample: {score}/100</span>
      </div>
    </div>
  );
}
