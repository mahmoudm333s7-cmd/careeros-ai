"use client";

import { useRef, useState } from "react";
import { WEIGHTS } from "@/lib/scoring";
import { PAGE } from "@/lib/i18n/page";
import type { Locale } from "@/lib/i18n";

function segmentsFor(locale: Locale) {
  const t = PAGE[locale];
  return [
    { key: "keywordMatch", label: t.segments.keywordMatch, note: t.segmentNotes.keywordMatch },
    { key: "sections", label: t.segments.sections, note: t.segmentNotes.sections },
    { key: "achievements", label: t.segments.achievements, note: t.segmentNotes.achievements },
    { key: "formatting", label: t.segments.formatting, note: t.segmentNotes.formatting },
    { key: "length", label: t.segments.length, note: t.segmentNotes.length },
  ] as const;
}

export default function ScoringBar({ locale }: { locale: Locale }) {
  const SEGMENTS = segmentsFor(locale);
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
