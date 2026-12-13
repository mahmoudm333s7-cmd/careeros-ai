"use client";

import { useRef, useState } from "react";
import { WEIGHTS } from "@/lib/scoring";

const SEGMENTS = [
  { key: "keywordMatch", label: "Keyword match", note: "How much of what the job asks for appears in your CV. A core skill counts 3, a secondary skill 2, a term that only appears in this posting 1." },
  { key: "sections", label: "Sections", note: "Experience 35, education 20, skills 30, summary 15. A missing section loses its weight." },
  { key: "achievements", label: "Achievements", note: "65% is the share of bullets carrying a number, 35% the share opening with a strong verb." },
  { key: "formatting", label: "Formatting", note: "Starts at 100 and loses points for real problems: no email, no phone, no link, too few bullets, bullets over 40 words, no dates, first-person voice, shouted lines." },
  { key: "length", label: "Length", note: "350-800 words is the sweet spot. Under 120 scores 20, over 1,500 scores 55, and dense bullets cost 5 more." },
] as const;

export default function ScoringBar() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = SEGMENTS[active];

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % SEGMENTS.length;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + SEGMENTS.length) % SEGMENTS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = SEGMENTS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <>
      <div className="score-bar" role="tablist" aria-label="How the score is weighted">
        {SEGMENTS.map((segment, index) => (
          <button
            key={segment.key}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`seg-tab-${segment.key}`}
            aria-selected={active === index}
            aria-controls="seg-panel"
            tabIndex={active === index ? 0 : -1}
            className={`score-seg seg-${index + 1}`}
            style={{ flex: WEIGHTS[segment.key] }}
            onClick={() => setActive(index)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {WEIGHTS[segment.key]}%
          </button>
        ))}
      </div>
      <div className="seg-meter" aria-hidden="true">
        <span style={{ width: `${WEIGHTS[current.key]}%` }} />
      </div>
      <div className="seg-note" id="seg-panel" role="tabpanel" aria-labelledby={`seg-tab-${current.key}`} tabIndex={0}>
        <strong style={{ color: "var(--text)" }}>{current.label} · {WEIGHTS[current.key]}%</strong>
        <br />
        {current.note}
      </div>
    </>
  );
}
