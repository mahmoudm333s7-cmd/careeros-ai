"use client";

import { useState } from "react";
import { WEIGHTS } from "@/lib/scoring";

const SEGMENTS = [
  { key: "keywordMatch", label: "Keyword match", note: "How much of what the job asks for appears in your CV. A core skill counts 3, a secondary skill 2, a term that only appears in this posting 1." },
  { key: "sections", label: "Sections", note: "Experience 35, education 20, skills 30, summary 15. A missing section loses its weight." },
  { key: "achievements", label: "Achievements", note: "65% is the share of bullets carrying a number, 35% the share opening with a strong verb." },
  { key: "formatting", label: "Formatting", note: "Starts at 100 and loses points for real problems: no email, no phone, no link, too few bullets, bullets over 40 words, no dates, first-person voice, shouted lines." },
  { key: "length", label: "Length", note: "350-800 words is the sweet spot. Under 120 scores 20, over 1,500 scores 55, and dense bullets cost 5 more." },
] as const;

export default function ScoringBar() {
  const [active, setActive] = useState<string>("keywordMatch");
  const current = SEGMENTS.find((segment) => segment.key === active) ?? SEGMENTS[0];

  return (
    <>
      <div className="score-bar" role="group" aria-label="How the score is weighted">
        {SEGMENTS.map((segment, index) => (
          <button
            key={segment.key}
            type="button"
            className={`score-seg seg-${index + 1}`}
            style={{ flex: WEIGHTS[segment.key] }}
            aria-pressed={active === segment.key}
            onClick={() => setActive(segment.key)}
          >
            {WEIGHTS[segment.key]}%
          </button>
        ))}
      </div>
      <p className="seg-note">
        <strong style={{ color: "var(--text)" }}>{current.label} · {WEIGHTS[current.key]}%</strong>
        <br />
        {current.note}
      </p>
    </>
  );
}
