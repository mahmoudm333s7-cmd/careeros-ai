"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildReportMarkdown } from "@/lib/report";
import { COURSES, recommendCourses } from "@/lib/courses";
import type { LocalScore } from "@/lib/score";
import type { AIExplanation } from "@/lib/types";
import { isBulletLine, isQuantified, normaliseForMatch, startsWithActionVerb, stripBulletMarker } from "@/lib/text";
import { suggestLine } from "@/lib/suggest";
import { hasPlaceholder, splitPlaceholders } from "@/lib/placeholders";
import { categoriseLine, whyFor } from "@/lib/why";
import { WHY_AR } from "@/lib/i18n/why";
import { downloadReportPdf } from "@/lib/pdf";
import { REPORT_STRINGS } from "@/lib/i18n/report";
import { SKILL_WHAT_AR } from "@/lib/i18n/skills";
import Disclosure from "./Disclosure";

type Tab = "fixes" | "keywords" | "courses";

interface Props {
  cvText: string;
  onEdit: (next: string) => void;
  local: LocalScore;
  ai: AIExplanation | null;
  aiError: string | null;
  aiPending: boolean;
  meta: { fileName: string; kind: string; pages: number | null; warnings: string[] };
  jobTitle: string;
  jobDescription: string;
  roleId: string | null;
  onReset: () => void;
  sample?: boolean;
  initialReviewLanguage?: "en" | "ar";
}

/**
 * One line of interpretation, chosen in code from five bands. No model, no
 * invented certainty: each band says what the number does and does not mean.
 */
function bandIndex(score: number): 0 | 1 | 2 | 3 | 4 {
  if (score < 40) return 0;
  if (score < 60) return 1;
  if (score < 75) return 2;
  if (score < 90) return 3;
  return 4;
}

function toneFor(score: number): "good" | "warn" | "bad" {
  if (score >= 75) return "good";
  if (score >= 50) return "warn";
  return "bad";
}

const VERDICT = {
  good: { label: "Strong", icon: "✓" },
  warn: { label: "Needs work", icon: "!" },
  bad: { label: "At risk", icon: "×" },
} as const;

function classify(line: string): "good" | "warn" | "bad" | null {
  if (!isBulletLine(line)) return null;
  const body = stripBulletMarker(line);
  const hasNumber = isQuantified(body);
  const hasVerb = startsWithActionVerb(body);
  if (hasNumber && hasVerb) return "good";
  if (hasNumber || hasVerb) return "warn";
  return "bad";
}

function WithPlaceholders({ text }: { text: string }) {
  return (
    <>
      {splitPlaceholders(text).map((segment, index) =>
        segment.placeholder ? (
          <mark className="ph" key={index}>
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

function ScoreCircle({ score, animate = true, outOf, ariaLabel, verdicts }: { score: number; animate?: boolean; outOf: string; ariaLabel: string; verdicts: { good: string; warn: string; bad: string } }) {
  const [display, setDisplay] = useState(animate ? 0 : score);

  useEffect(() => {
    if (!animate) {
      setDisplay(score);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(score);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(score * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score, animate]);

  const tone = toneFor(score);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const stroke = tone === "good" ? "var(--good)" : tone === "warn" ? "var(--warn)" : "var(--bad)";
  return (
    <div>
      <div className="score-circle">
        <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label={ariaLabel}>
          <circle cx="80" cy="80" r={radius} fill="none" stroke="var(--line)" strokeWidth="10" />
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke={stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.max(0, Math.min(100, display)) / 100)}
            style={{ transition: "stroke-dashoffset 240ms var(--ease), stroke 240ms var(--ease)" }}
          />
        </svg>
        <div className="score-inner" aria-hidden="true">
          <span className="score-value">{display}</span>
          <span className="score-of">{outOf}</span>
        </div>
      </div>
      <div className={`verdict tone-${tone}`}>
        <span className={`icon icon-${tone}`} aria-hidden="true">{VERDICT[tone].icon}</span>
        {verdicts[tone]}
      </div>
    </div>
  );
}

export default function Report({
  cvText,
  onEdit,
  local,
  ai,
  aiError,
  aiPending,
  meta,
  jobTitle,
  jobDescription,
  roleId,
  onReset,
  sample = false,
  initialReviewLanguage = "en",
}: Props) {
  const [tab, setTab] = useState<Tab>("fixes");
  const [openBar, setOpenBar] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [pdfState, setPdfState] = useState<"idle" | "building" | "failed">("idle");
  const reportRootRef = useRef<HTMLElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [sourceReviewLanguage] = useState<"en" | "ar">(initialReviewLanguage);
  const [reviewLang, setReviewLang] = useState<"en" | "ar">(initialReviewLanguage);
  const [arabicReview, setArabicReview] = useState<AIExplanation | null>(null);
  const [englishReview, setEnglishReview] = useState<AIExplanation | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const review = reviewLang === sourceReviewLanguage
    ? ai
    : reviewLang === "ar"
      ? arabicReview
      : englishReview;
  const t = REPORT_STRINGS[reviewLang];
  const sheetRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const openLine = useCallback((index: number, opener: HTMLElement) => {
    openerRef.current = opener;
    setSelected(index);
  }, []);

  const closeSheet = useCallback(() => {
    setSelected(null);
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener) requestAnimationFrame(() => opener.focus());
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Focus trap for the mobile bottom sheet: focus moves in, Tab cycles inside,
  // Escape closes, and focus returns to the line that opened it.
  useEffect(() => {
    if (!isMobile || selected === null) return;
    const sheet = sheetRef.current;
    if (!sheet) return;

    const focusables = () =>
      Array.from(
        sheet.querySelectorAll<HTMLElement>('button, [href], textarea, input, select, [tabindex]:not([tabindex="-1"])'),
      ).filter((element) => !element.hasAttribute("disabled") && element.offsetParent !== null);

    focusables()[0]?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeSheet();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobile, selected, closeSheet]);

  const lines = useMemo(() => cvText.split("\n"), [cvText]);
  const rewritesByLine = useMemo(() => {
    const map = new Map<number, { after: string; why: string; confidence: number }>();
    if (!review) return map;
    for (const rewrite of review.rewrites) {
      const probe = normaliseForMatch(rewrite.before);
      const index = lines.findIndex((line) => {
        const normalised = normaliseForMatch(line);
        return probe.length > 12 && normalised.includes(probe);
      });
      if (index >= 0) map.set(index, { after: rewrite.after, why: rewrite.why, confidence: rewrite.confidence });
    }
    return map;
  }, [review, lines]);

  const courses = useMemo(() => {
    const gapText = review ? [...review.gaps.map((gap) => `${gap.title} ${gap.detail}`), ...review.keywordSuggestions].join(" ") : "";
    return recommendCourses(local.keywords, gapText, 8);
  }, [review, local.keywords]);

  const allHits = [...local.keywords.matched, ...local.keywords.missing];
  const groups = [
    { label: "Core", weight: 3, note: t.skillsBlock.counts[0] },
    { label: "Secondary", weight: 2, note: t.skillsBlock.counts[1] },
    { label: "Posting", weight: 1, note: t.skillsBlock.counts[2] },
  ];

  function download() {
    setPdfState("building");
    void downloadReportPdf(reportRootRef.current ?? document.body, `CareerOS-report-${Date.now()}.pdf`)
      .then(() => setPdfState("idle"))
      .catch(() => setPdfState("failed"));
  }

  function downloadMarkdown() {
    const markdown = buildReportMarkdown({
      jobTitle: jobTitle || t.untitledRole,
      fileName: meta.fileName,
      kind: meta.kind,
      pages: meta.pages,
      local,
      ai: review,
      aiError,
      generatedAt: new Date().toISOString(),
    });
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `careeros-${(jobTitle || "report").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.md`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /**
   * Print only what the browser is already showing: nothing is uploaded and
   * nothing is stored. The tabs switch to "all sections" first so the printed
   * report does not silently lose the keywords or the courses.
   */
  async function requestReview(language: "en" | "ar") {
    if (sample) return;
    const cached = language === sourceReviewLanguage
      ? ai
      : language === "ar"
        ? arabicReview
        : englishReview;
    if (cached) {
      setReviewLang(language);
      setTranslateError(null);
      return;
    }
    setTranslating(true);
    setTranslateError(null);
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cvText, jobTitle, jobDescription, roleId, outputLanguage: language }),
      });
      if (!response.ok || !response.body) {
        setTranslateError(t.translateFailed);
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;
      let receivedReview = false;
      let receivedFailure = false;
      while (!done) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: { type?: string; payload?: AIExplanation; message?: string };
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          if (event.type === "ai" && event.payload) {
            receivedReview = true;
            if (language === "ar") setArabicReview(event.payload);
            else setEnglishReview(event.payload);
            setReviewLang(language);
          } else if (event.type === "ai_unavailable") {
            receivedFailure = true;
            setTranslateError(t.translateFailed);
          } else if (event.type === "done") {
            done = true;
          }
        }
      }
      if (!receivedReview && !receivedFailure) setTranslateError(t.translateFailed);
    } catch {
      setTranslateError(t.translateFailed);
    } finally {
      setTranslating(false);
    }
  }

  function requestArabicReview() {
    return requestReview("ar");
  }

  function requestEnglishReview() {
    return requestReview("en");
  }

  function savePdf() {
    window.print();
  }

  async function copyRewrite(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const selectedRewrite = selected !== null ? rewritesByLine.get(selected) : undefined;
  const selectedText = selected !== null ? lines[selected] : "";
  const selectedSuggestion =
    selected !== null && !selectedRewrite ? suggestLine(selectedText) : null;

  const editor = selected !== null && (
    <div className="line-editor">
      <div className="sheet-head">
        <span className="label label-counted">{t.yourLineEditable}</span>
        {isMobile && (
          <button type="button" className="btn-link" onClick={closeSheet}>{t.closeSheet}</button>
        )}
      </div>
      <textarea
        value={selectedText}
        aria-label={t.editLineLabel}
        onChange={(event) => {
          const next = [...lines];
          next[selected] = event.target.value;
          onEdit(next.join("\n"));
        }}
      />
      <p className="small muted">{t.scoreUpdates}</p>
      <p className="small why-note">
        <strong>{t.whyMatters}</strong> {reviewLang === "ar" ? WHY_AR[categoriseLine(selectedText)] : whyFor(categoriseLine(selectedText))}
      </p>
      {selectedRewrite ? (
        <>
          <div className="beforeafter">
            <div className="ba ba-after">
              <span className="ba-tag">{t.aiSuggestion}</span>
              <WithPlaceholders text={selectedRewrite.after} />
            </div>
          </div>
          {hasPlaceholder(selectedRewrite.after) ? (
            <p className="small ph-note">{t.placeholderNote}</p>
          ) : null}
          <div className="meta-row">
            <span>{selectedRewrite.why}</span>
            <span className="conf">{t.confidence} {selectedRewrite.confidence.toFixed(2)}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyRewrite(selectedRewrite.after)}>
              {copied ? t.copied : t.copy}
            </button>
          </div>
        </>
      ) : selectedSuggestion ? (
        <>
          <div className="beforeafter">
            <div className="ba ba-after">
              <span className="ba-tag">{t.ruleSuggestion}</span>
              <WithPlaceholders text={selectedSuggestion.after} />
            </div>
          </div>
          {hasPlaceholder(selectedSuggestion.after) ? (
            <p className="small ph-note">{t.placeholderNote}</p>
          ) : null}
          <div className="meta-row">
            <span className="label label-counted">{t.counted}</span>
            <span>{selectedSuggestion.why}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => copyRewrite(selectedSuggestion.after)}>
              {copied ? t.copied : t.copy}
            </button>
          </div>
        </>
      ) : (
        <p className="small muted">
          {aiPending ? `${t.aiPending} ${t.lineAlreadyGood}` : `${t.lineAlreadyGood} ${t.nothingToChange}`}
        </p>
      )}
    </div>
  );

  return (
    <section
      ref={reportRootRef}
      className="report"
      dir={reviewLang === "ar" ? "rtl" : "ltr"}
      aria-labelledby={sample ? "sample-report-title" : "report-title"}
    >
      {sample ? (
        <p className="report-banner">{t.sampleBanner}</p>
      ) : null}
      <p className="print-only print-head">{t.printHead(jobTitle || t.untitledRole)}</p>
      <p className="print-only print-sub">{t.printNote}</p>
      <div className="report-head">
        <h2 id={sample ? "sample-report-title" : "report-title"} className="report-title" tabIndex={-1}>
          {sample ? t.sampleTitle : t.title}
        </h2>
        {!sample && ai ? (
          <div className="report-lang" role="group" aria-label={t.langGroupLabel}>
            <button
              type="button"
              className={`btn-link${reviewLang === "en" ? " is-active" : ""}`}
              aria-pressed={reviewLang === "en"}
              onClick={requestEnglishReview}
              disabled={translating}
            >
              {translating && reviewLang !== "en" ? t.translating : t.englishReview}
            </button>
            <button
              type="button"
              className={`btn-link${reviewLang === "ar" ? " is-active" : ""}`}
              aria-pressed={reviewLang === "ar"}
              onClick={requestArabicReview}
              disabled={translating}
              lang="ar"
            >
              {translating && reviewLang !== "ar" ? t.translating : t.arabicReview}
            </button>
          </div>
        ) : null}
      </div>
      {translateError ? (
        <p className="note" role="status">{translateError}</p>
      ) : null}
      <div className="report-top report-card" style={{ ["--i" as string]: 0 }}>
        <span className="card-label">{t.cards.a}</span>
        <div>
          <ScoreCircle
            score={local.scores.overall}
            outOf={t.outOf}
            ariaLabel={t.scoreAriaLabel(local.scores.overall)}
            verdicts={{ good: t.strong, warn: t.needsWork, bad: t.atRisk }}
          />
          <p className="small muted" style={{ marginTop: 12, maxWidth: 200 }}>
            {t.facts(local.facts.wordCount, local.facts.bulletCount, local.facts.quantifiedBullets)}
          </p>
        </div>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <h2 style={{ fontSize: 26 }}>{t.whereScore}</h2>
            <span className="label label-counted">{t.counted}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {jobTitle || t.untitledRole} · {meta.fileName} ({meta.kind.toUpperCase()}
            {meta.pages ? `, ${meta.pages} page${meta.pages === 1 ? "" : "s"}` : ""})
          </p>
          <p className="report-read">{t.bands[bandIndex(local.scores.overall)]}</p>
          <p className="small muted num report-counts">
            {t.counts(local.facts.quantifiedBullets, local.keywords.missing.length, review ? review.rewrites.length : 0)}
          </p>
          <p className="small muted">
            {t.measuredNote} <a href="#limits">{t.whatThatMeans}</a>
          </p>
          <div className="bars" style={{ marginTop: 16 }}>
            {local.scores.subscores.map((sub) => {
              const tone = toneFor(sub.score);
              const open = openBar === sub.key;
              return (
                <div className="bar-row" key={sub.key}>
                  <button
                    type="button"
                    className="bar-head"
                    aria-expanded={open}
                    onClick={() => setOpenBar(open ? null : sub.key)}
                  >
                    <span className="bar-name">{t.subscores[sub.key] ?? sub.label}</span>
                    <span className="bar-weight">{t.weight(sub.weight)}</span>
                    <span className={`bar-score tone-${tone}`}>{sub.score}</span>
                  </button>
                  <div className="bar-track">
                    <div className={`bar-fill fill-${tone}`} style={{ width: `${sub.score}%` }} />
                  </div>
                  {open && (
                    <>
                      <p className="bar-reason">{sub.reason}</p>
                      <ul className="bar-details">
                        {sub.details.map((detail, index) => (
                          <li key={index}>{detail}</li>
                        ))}
                      </ul>
                      <p className="bar-reason">
                        <span className="label label-counted">{t.doThis}</span>{" "}
                        <span style={{ color: "var(--text)" }}>{sub.fix}</span>
                      </p>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label={t.tabsLabel}>
        {(["fixes", "keywords", "courses"] as Tab[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`panel-${key}`}
            tabIndex={tab === key ? 0 : -1}
            className={`tab${tab === key ? " active" : ""}`}
            onClick={() => setTab(key)}
          >
            {t.tabs[key]}
          </button>
        ))}
      </div>

      <div className="tab-body">
        <div className="tab-panel" role="tabpanel" id="panel-fixes" aria-labelledby="tab-fixes" hidden={tab !== "fixes"}>
            <div>
              <span className="card-label">{t.cards.d}</span>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
                <h3>{t.cvLineByLine}</h3>
                <span className="label label-counted">{t.counted}</span>
              </div>
              <div className="paper cv-paper" dir="ltr">
                {lines.map((line, index) => {
                  const tone = rewritesByLine.has(index) ? "bad" : classify(line);
                  const trimmed = line.trim();
                  if (!trimmed) return <div className="cv-line empty" key={index} />;
                  return (
                    <button
                      type="button"
                      key={index}
                      className={`cv-line${selected === index ? " selected" : ""}`}
                      onClick={(event) => {
                        if (selected === index) {
                          setSelected(null);
                        } else {
                          openLine(index, event.currentTarget);
                        }
                      }}
                    >
                      <span className={`mark on${tone ? ` ${tone}` : ""}`}>{line}</span>
                    </button>
                  );
                })}
              </div>
              <div className="hero-annot" style={{ marginTop: 16 }}>
                <span className="annot"><i className="good" aria-hidden="true" />{t.legendGood}</span>
                <span className="annot"><i className="warn" aria-hidden="true" />{t.legendWarn}</span>
                <span className="annot"><i className="bad" aria-hidden="true" />{t.legendBad}</span>
              </div>
              {!isMobile && editor}
            </div>

            <div>
              <span className="card-label">{t.cards.e}</span>
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
                <h3>{t.writtenReview}</h3>
                <span className="label label-ai">AI</span>
              </div>
              {aiPending && <p className="small muted">{t.aiPending}</p>}
              {aiError && (
                <div className="alert alert-warn" role="status">
                  <span className="icon" aria-hidden="true">!</span>
                  <span>
                    <strong>{t.aiUnavailableTitle}</strong>
                    <span className="small">
                      {t.aiUnavailableBody(aiError)}
                    </span>
                  </span>
                </div>
              )}
              {review && (
                <>
                  {review.stub && (
                    <div className="alert alert-warn" role="status">
                      <span className="icon" aria-hidden="true">!</span>
                      <span>
                        <strong>{t.stubTitle}</strong>
                        <span className="small">{t.stubBody}</span>
                      </span>
                    </div>
                  )}
                  <p style={{ marginTop: 8 }}>{review.summary}</p>
                  <p className="small muted" style={{ marginTop: 8 }}>{review.redactionNote}</p>
                  {review.gaps.length > 0 && (
                    <>
                      <h4 style={{ marginTop: 20, fontFamily: "inherit", fontSize: 15, fontWeight: 600 }}>{t.gaps}</h4>
                      <div style={{ marginTop: 8 }}>
                        {review.gaps.map((gap, index) => (
                          <div className="finding" key={index}>
                            <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                              <h4>{gap.title}</h4>
                              <span className="conf" style={{ marginLeft: "auto" }}>{gap.confidence.toFixed(2)}</span>
                            </div>
                            <Disclosure label={t.readExplanation} hideLabel={t.hideDetail}>{gap.detail}</Disclosure>
                            <p className="small" style={{ marginTop: 4 }}>{t.whyLabel} {gap.reason}</p>
                            {gap.fix ? (
                              <p className="small" style={{ marginTop: 8, color: "var(--text)" }}>
                                <span className="label label-ai">{t.add}</span> {gap.fix.replace(/^(?:add|أضف|أضيف)\s+/i, "")}
                              </p>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                  {review.strengths.length > 0 && (
                    <>
                      <span className="card-label">{t.cards.b}</span>
                      <h4 style={{ marginTop: 20, fontFamily: "inherit", fontSize: 15, fontWeight: 600 }}>{t.alreadyStrong}</h4>
                      <div style={{ marginTop: 8 }}>
                        {review.strengths.map((strength, index) => (
                          <div className="finding" key={index}>
                            <div style={{ display: "flex", gap: 12, alignItems: "baseline" }}>
                              <h4>{strength.title}</h4>
                              <span className="conf" style={{ marginLeft: "auto" }}>{strength.confidence.toFixed(2)}</span>
                            </div>
                            <Disclosure label={t.readExplanation} hideLabel={t.hideDetail}>{strength.detail}</Disclosure>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

        <div className="tab-panel" role="tabpanel" id="panel-keywords" aria-labelledby="tab-keywords" hidden={tab !== "keywords"}>
            <span className="card-label">{t.cards.c}</span>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
              <h3>{t.missingSkillsTitle}</h3>
              <span className="label label-counted">{t.counted}</span>
            </div>
            <p className="small muted" style={{ marginBottom: 16 }}>
              {t.missingSkillsLede(local.keywords.missing.length, allHits.length, local.benchmark.roleTitle)}
            </p>
            <p className="small why-note" style={{ marginBottom: 16 }}>
              <strong>{t.whyMatters}</strong> {reviewLang === "ar" ? WHY_AR.missingKeyword : whyFor("missingKeyword")}
            </p>
            {groups.map((group) => {
              const missing = allHits.filter((hit) => hit.weight === group.weight && !hit.inCV);
              if (!missing.length) return null;
              return (
                <div className="kw-group" key={`missing-${group.label}`}>
                  <div className="kw-head">
                    <h3>{t.groups[group.weight === 3 ? "core" : group.weight === 2 ? "secondary" : "posting"] ?? group.label}</h3>
                    <span>{group.note} · {t.skillsBlock.missing(missing.length)}</span>
                  </div>
                  {missing.map((hit) => {
                    const course = COURSES.find((item) => item.skills.includes(hit.id));
                    const evidence = hit.required
                      ? t.skillsBlock.evidenceCore(local.benchmark.roleTitle)
                      : hit.source === "job"
                        ? t.skillsBlock.evidenceJob
                        : t.skillsBlock.evidenceSecondary(local.benchmark.roleTitle);
                    const what = reviewLang === "ar" ? SKILL_WHAT_AR[hit.id] ?? hit.what : hit.what;
                    return (
                      <div className="finding" key={hit.id} style={{ marginTop: 8 }}>
                        <div style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                          <h4>{hit.label}</h4>
                          <span className="conf" style={{ marginLeft: "auto" }}>{group.note}</span>
                        </div>
                        {what ? <p>{what}</p> : null}
                        <p className="small" style={{ marginTop: 4 }}>{evidence} {t.skillsBlock.notFound}</p>
                        <p className="small" style={{ marginTop: 6, color: "var(--text)" }}>
                          <span className="label label-counted">{t.doThis}</span> {t.skillsBlock.add(hit.label)}
                          {course ? (
                            <>
                              {" "}
                              <a href={course.url} target="_blank" rel="noreferrer noopener">
                                {t.skillsBlock.course(course.title)}
                              </a>{" "}
                              ({course.free ? t.free : course.price ?? t.paid})
                            </>
                          ) : null}
                        </p>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 32, marginBottom: 16 }}>
              <h3>{t.coverageTitle(local.keywords.coverage)}</h3>
              <span className="label label-counted">{t.counted}</span>
            </div>
            {groups.map((group) => {
              const hits = allHits.filter((hit) => hit.weight === group.weight);
              if (!hits.length) return null;
              const present = hits.filter((hit) => hit.inCV);
              const missing = hits.filter((hit) => !hit.inCV);
              return (
                <div className="kw-group" key={group.label}>
                  <div className="kw-head">
                    <h3>{t.groups[group.weight === 3 ? "core" : group.weight === 2 ? "secondary" : "posting"] ?? group.label}</h3>
                    <span>{group.note} · {t.skillsBlock.presentMissing(present.length, missing.length)}</span>
                  </div>
                  <div className="chips">
                    {present.map((hit) => (
                      <span className="chip chip-present" key={hit.id} dir="ltr">✓ {hit.label}</span>
                    ))}
                    {missing.map((hit) => (
                      <span className="chip chip-missing" key={hit.id} dir="ltr">× {hit.label}</span>
                    ))}
                  </div>
                </div>
              );
            })}
            {review && review.keywordSuggestions.length > 0 && (
              <div className="kw-group">
                <div className="kw-head">
                  <h3>{t.postingWords}</h3>
                  <span>{t.checkedAgainstJob}</span>
                </div>
                <div className="chips">
                  {review.keywordSuggestions.map((term) => (
                    <span className="chip chip-missing" key={term}>× {term}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

        <div className="tab-panel" role="tabpanel" id="panel-courses" aria-labelledby="tab-courses" hidden={tab !== "courses"}>
            <span className="card-label">{t.cards.f}</span>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
              <h3>{t.coursesTitle}</h3>
              <span className="label label-counted">{t.counted}</span>
            </div>
            <p className="small muted">{t.coursesLede}</p>
            <div style={{ marginTop: 16 }}>
              {courses.length === 0 && <p className="small muted">{t.noCourses}</p>}
              {courses.map((course) => (
                <div className="course-row" key={course.id}>
                  <div>
                    <div className="course-name" dir="ltr">{course.title}</div>
                    <div className="course-provider" dir="ltr">{course.provider}</div>
                  </div>
                  <div className="course-side">
                    <span className="course-gap">{course.matchedSkills.join(", ")}</span>
                    <span className={`pill ${course.free ? "pill-free" : "pill-paid"}`}>
                      {course.free ? t.free : course.price ?? t.paid}
                    </span>
                    <a href={course.url} target="_blank" rel="noreferrer noopener">{t.open}</a>
                  </div>
                </div>
              ))}
            </div>
          </div>
      </div>

      <div className="report-foot">
        <button type="button" className="btn btn-primary btn-sm" onClick={download} disabled={pdfState === "building"}>
          {pdfState === "building" ? t.buildingPdf : t.downloadReport}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={downloadMarkdown}>
          {t.downloadMarkdown}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={savePdf}>{t.printPdf}</button>
        {pdfState === "failed" ? (
          <span className="small" role="status">{t.pdfFailed}</span>
        ) : null}
        <span className="small muted">{t.reportDisappears}</span>
        <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: "auto" }} onClick={onReset}>
          {t.startAnother}
        </button>
      </div>

      {isMobile && selected !== null && (
        <>
          <div className="sheet-backdrop" onClick={closeSheet} aria-hidden="true" />
          <div
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Line detail"
            ref={sheetRef}
            tabIndex={-1}
          >
            {editor}
          </div>
        </>
      )}
    </section>
  );
}
