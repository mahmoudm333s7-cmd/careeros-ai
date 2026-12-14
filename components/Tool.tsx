"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Report from "./Report";
import ReportBoundary from "./ReportBoundary";
import { scoreLocally, type LocalScore } from "@/lib/score";
import { ROLES } from "@/lib/benchmark";
import { COURSES } from "@/lib/courses";
import type { AIExplanation, ApiError } from "@/lib/types";
import { DAILY_LIMIT } from "@/lib/ratelimit";
import { SHELL, type Locale } from "@/lib/i18n";

const SampleReport = dynamic(() => import("./SampleReport"), { ssr: false });

const MIN_JOB_WORDS = 25;
const MAX_BYTES = 5 * 1024 * 1024;

type StageId = "read" | "count" | "review" | "prepare";
type StageState = "pending" | "active" | "done";

const STAGE_LABELS: { id: StageId; label: string }[] = [
  { id: "read", label: "Reading your CV" },
  { id: "count", label: "Counting what a parser sees" },
  { id: "review", label: "Reviewing with AI" },
  { id: "prepare", label: "Preparing your report" },
];

interface ParsedMeta {
  fileName: string;
  kind: "pdf" | "docx" | "txt";
  pages: number | null;
  warnings: string[];
}

interface RateLimit {
  limit: number;
  remaining: number;
  resetAt: string;
}

type ErrorKind = "file" | "form" | "network" | "server" | "limit";

interface FormError {
  kind: ErrorKind;
  message: string;
  hint?: string;
  field?: "cv" | "job";
}

interface State {
  file: File | null;
  jobTitle: string;
  jobDescription: string;
  role: string;
  status: "idle" | "analysing" | "success";
  stages: Record<StageId, StageState>;
  error: FormError | null;
  note: string | null;
  meta: ParsedMeta | null;
  cvText: string;
  local: LocalScore | null;
  ai: AIExplanation | null;
  aiError: string | null;
  rateLimit: RateLimit | null;
}

const emptyStages: Record<StageId, StageState> = {
  read: "pending",
  count: "pending",
  review: "pending",
  prepare: "pending",
};

const initial: State = {
  file: null,
  jobTitle: "",
  jobDescription: "",
  role: "",
  status: "idle",
  stages: emptyStages,
  error: null,
  note: null,
  meta: null,
  cvText: "",
  local: null,
  ai: null,
  aiError: null,
  rateLimit: null,
};

type Action =
  | { type: "file"; file: File }
  | { type: "clear-file" }
  | { type: "field"; field: "jobTitle" | "jobDescription" | "role"; value: string }
  | { type: "error"; error: FormError }
  | { type: "clear-error" }
  | { type: "submit" }
  | { type: "stage"; id: StageId; state: StageState }
  | { type: "analyzed"; meta: ParsedMeta; cvText: string; local: LocalScore; rateLimit: RateLimit }
  | { type: "ai"; ai: AIExplanation }
  | { type: "ai-unavailable"; message: string }
  | { type: "success" }
  | { type: "stopped" }
  | { type: "edit"; cvText: string; local: LocalScore }
  | { type: "reset" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "file":
      return { ...state, file: action.file, error: null, note: null };
    case "clear-file":
      return { ...state, file: null };
    case "field":
      return { ...state, [action.field]: action.value } as State;
    case "error":
      return { ...state, error: action.error, status: "idle", stages: emptyStages };
    case "clear-error":
      return { ...state, error: null };
    case "submit":
      return {
        ...state,
        status: "analysing",
        error: null,
        note: null,
        ai: null,
        aiError: null,
        local: null,
        cvText: "",
        stages: { read: "active", count: "pending", review: "pending", prepare: "pending" },
      };
    case "stage":
      return { ...state, stages: { ...state.stages, [action.id]: action.state } };
    case "analyzed":
      return {
        ...state,
        meta: action.meta,
        cvText: action.cvText,
        local: action.local,
        rateLimit: action.rateLimit,
        stages: { ...state.stages, read: "done", count: "done" },
      };
    case "ai":
      return { ...state, ai: action.ai, aiError: null, stages: { ...state.stages, review: "done" } };
    case "ai-unavailable":
      return { ...state, ai: null, aiError: action.message, stages: { ...state.stages, review: "done" } };
    case "success":
      return { ...state, status: "success", stages: { ...state.stages, prepare: "done" } };
    case "stopped":
      return {
        ...state,
        status: "idle",
        stages: emptyStages,
        note: "Stopped waiting. If the analysis had already started, it still counts toward today's limit.",
      };
    case "edit":
      return { ...state, cvText: action.cvText, local: action.local };
    case "reset":
      return { ...initial, rateLimit: state.rateLimit };
    default:
      return state;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Tool({ locale = "en" }: { locale?: Locale }) {
  const t = SHELL[locale].tool;
  const [state, dispatch] = useReducer(reducer, initial);
  const [reserve, setReserve] = useState<number | null>(null);
  const [showSample, setShowSample] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const jobRef = useRef<HTMLTextAreaElement>(null);
  const statusRef = useRef<HTMLHeadingElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestRef = useRef(0);

  const jobWords = state.jobDescription.trim().split(/\s+/).filter(Boolean).length;
  const busy = state.status === "analysing";
  const showingReport = Boolean(state.local && state.meta);

  useEffect(() => {
    if (!state.error?.field) return;
    if (state.error.field === "cv") inputRef.current?.focus();
    if (state.error.field === "job") jobRef.current?.focus();
  }, [state.error]);

  useEffect(() => {
    if (busy) statusRef.current?.focus();
  }, [busy]);

  useEffect(() => {
    const open = () => {
      setShowSample(true);
      requestAnimationFrame(() => {
        document.getElementById("sample-report")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    };
    window.addEventListener("careeros:sample", open);
    return () => window.removeEventListener("careeros:sample", open);
  }, []);

  const acceptFile = useCallback((candidate: File | null | undefined) => {
    if (!candidate) return;
    const name = candidate.name.toLowerCase();
    const ok = name.endsWith(".pdf") || name.endsWith(".docx") || name.endsWith(".txt") || name.endsWith(".md");
    if (!ok) {
      dispatch({
        type: "error",
        error: { kind: "file", message: t.errors.fileType, hint: t.errors.fileTypeHint, field: "cv" },
      });
      return;
    }
    if (candidate.size > MAX_BYTES) {
      dispatch({
        type: "error",
        error: { kind: "file", message: t.errors.fileBig, hint: t.errors.fileBigHint, field: "cv" },
      });
      return;
    }
    dispatch({ type: "file", file: candidate });
  }, []);

  async function run(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!state.file) {
      dispatch({ type: "error", error: { kind: "form", message: t.errors.noFile, hint: t.errors.noFileHint, field: "cv" } });
      return;
    }
    if (jobWords < MIN_JOB_WORDS) {
      dispatch({
        type: "error",
        error: { kind: "form", message: t.errors.jobShort, hint: t.errors.jobShortHint(MIN_JOB_WORDS), field: "job" },
      });
      return;
    }

    setShowSample(false);
    setReserve(formRef.current?.offsetHeight ?? null);
    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    const controller = new AbortController();
    abortRef.current = controller;
    dispatch({ type: "submit" });

    const body = new FormData();
    body.append("cv", state.file);
    body.append("jobTitle", state.jobTitle.trim());
    body.append("jobDescription", state.jobDescription.trim());
    body.append("role", state.role);

    let parsed: (ParsedMeta & { text: string; rateLimit: RateLimit }) | null = null;
    try {
      const response = await fetch("/api/analyze", { method: "POST", body, signal: controller.signal });
      const payload = await response.json();
      if (requestRef.current !== requestId) return;
      if (!response.ok || payload.ok !== true) {
        const failed = payload as ApiError;
        dispatch({
          type: "error",
          error: {
            kind: response.status === 429 ? "limit" : "server",
            message: failed.error?.message ?? t.errors.generic,
            hint: failed.error?.hint,
          },
        });
        return;
      }
      parsed = payload as ParsedMeta & { text: string; rateLimit: RateLimit };
    } catch (error) {
      if (requestRef.current !== requestId) return;
      if ((error as Error)?.name === "AbortError") {
        dispatch({ type: "stopped" });
        return;
      }
      dispatch({
        type: "error",
        error: { kind: "network", message: t.errors.unreachable, hint: t.errors.unreachableHint },
      });
      return;
    }

    const scored = scoreLocally({
      cvText: parsed.text,
      jobTitle: state.jobTitle.trim(),
      jobText: state.jobDescription.trim(),
      roleId: state.role || null,
    });
    dispatch({
      type: "analyzed",
      meta: { fileName: parsed.fileName, kind: parsed.kind, pages: parsed.pages, warnings: parsed.warnings },
      cvText: parsed.text,
      local: scored,
      rateLimit: parsed.rateLimit,
    });
    requestAnimationFrame(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          cvText: parsed.text,
          jobTitle: state.jobTitle.trim(),
          jobDescription: state.jobDescription.trim(),
          roleId: state.role || null,
        }),
      });

      if (!response.ok || !response.body) {
        const payload = await response.json().catch(() => null);
        if (requestRef.current !== requestId) return;
        dispatch({
          type: "ai-unavailable",
          message: (payload as ApiError | null)?.error?.message ?? "The written review is unavailable right now.",
        });
        dispatch({ type: "success" });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let finished = false;

      while (!finished) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          let event: { type?: string; id?: StageId; payload?: AIExplanation; message?: string };
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }
          if (requestRef.current !== requestId) return;
          if (event.type === "stage" && event.id) {
            dispatch({ type: "stage", id: event.id, state: "active" });
          } else if (event.type === "ai" && event.payload) {
            dispatch({ type: "ai", ai: event.payload });
          } else if (event.type === "ai_unavailable") {
            dispatch({ type: "ai-unavailable", message: event.message ?? "The written review is unavailable right now." });
          } else if (event.type === "done") {
            dispatch({ type: "stage", id: "prepare", state: "done" });
            dispatch({ type: "success" });
            finished = true;
          }
        }
      }
      if (!finished && requestRef.current === requestId) dispatch({ type: "success" });
    } catch (error) {
      if (requestRef.current !== requestId) return;
      if ((error as Error)?.name === "AbortError") {
        dispatch({ type: "stopped" });
        return;
      }
      dispatch({
        type: "ai-unavailable",
        message: "The written review could not be reached. Your score and keywords are complete.",
      });
      dispatch({ type: "success" });
    }
  }

  function editCvText(next: string) {
    if (!state.local) return;
    dispatch({
      type: "edit",
      cvText: next,
      local: scoreLocally({
        cvText: next,
        jobTitle: state.jobTitle.trim(),
        jobText: state.jobDescription.trim(),
        roleId: state.role || null,
      }),
    });
  }

  function stopWaiting() {
    requestRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: "stopped" });
  }

  function reset() {
    requestRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: "reset" });
    if (inputRef.current) inputRef.current.value = "";
    requestAnimationFrame(() => {
      document.getElementById("tool")?.scrollIntoView({ behavior: "smooth", block: "start" });
      inputRef.current?.focus();
    });
  }

  const step1: "done" | "active" | "todo" = state.file ? "done" : busy ? "done" : "active";
  const step2: "done" | "active" | "todo" = showingReport ? "done" : busy ? "active" : "todo";
  const step3: "done" | "active" | "todo" = showingReport ? "done" : state.local ? "active" : "todo";

  return (
    <div id="tool" ref={reportRef}>
      <h2 className="sr-only">{t.sectionTitle}</h2>
      <ol className="steps-inline" aria-label={t.stepsLabel}>
        {[
          { n: "01", label: t.steps.upload, state: step1 },
          { n: "02", label: t.steps.compare, state: step2 },
          { n: "03", label: t.steps.improve, state: step3 },
        ].map((step) => (
          <li key={step.n} className={`steps-inline-item is-${step.state}`}>
            <span className="num" aria-hidden="true">{step.n}</span>
            <span>{step.label}</span>
            {step.state === "done" ? <span aria-hidden="true">✓</span> : null}
            <span className="sr-only">{t.stepStates[step.state]}</span>
          </li>
        ))}
      </ol>

      <p className="facts-row">
        <span className="num">{t.facts(DAILY_LIMIT, ROLES.length, COURSES.length)}</span>
        <span className="facts-note">{t.factsNote}</span>
      </p>

      {!showingReport && !busy && (
        <form className="panel tool-panel" onSubmit={run} noValidate ref={formRef}>
          <div className="tool-grid">
            <div className="field">
              <label htmlFor="cv-input">
                {t.cvLabel}
                <span>{state.file ? formatBytes(state.file.size) : t.cvHint}</span>
              </label>
              <div
                className={`drop${state.file ? " filled" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.currentTarget.classList.add("drag");
                }}
                onDragLeave={(event) => event.currentTarget.classList.remove("drag")}
                onDrop={(event) => {
                  event.preventDefault();
                  event.currentTarget.classList.remove("drag");
                  acceptFile(event.dataTransfer.files?.[0]);
                }}
              >
                {state.file ? (
                  <div>
                    <div className="file-row">
                      <span className="chip chip-present" aria-hidden="true">✓</span>
                      <span style={{ fontWeight: 600 }} dir="ltr">{state.file.name}</span>
                      <span className="muted small">{formatBytes(state.file.size)}</span>
                    </div>
                    <div className="file-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => inputRef.current?.click()}>
                        {t.replace}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          dispatch({ type: "clear-file" });
                          if (inputRef.current) inputRef.current.value = "";
                        }}
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="drop-choose" onClick={() => inputRef.current?.click()}>
                    <span className="drop-icon" aria-hidden="true">↑</span>
                    <span className="drop-title">{t.chooseFile}</span>
                    <span className="drop-sub">{t.fileHint}</span>
                  </button>
                )}
              </div>
              <input
                ref={inputRef}
                id="cv-input"
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                className="sr-only"
                aria-describedby={state.error?.field === "cv" ? "cv-error" : undefined}
                onChange={(event) => acceptFile(event.target.files?.[0])}
              />
              {state.error?.field === "cv" ? (
                <p className="field-error" id="cv-error" role="alert">
                  {state.error.message} {state.error.hint}
                </p>
              ) : null}
            </div>

            <div className="stack-3">
              <div className="field">
                <label htmlFor="job-title">{t.jobTitle} <span>{t.optional}</span></label>
                <input
                  id="job-title"
                  type="text"
                  placeholder={t.jobTitlePlaceholder}
                  value={state.jobTitle}
                  maxLength={120}
                  onChange={(event) => dispatch({ type: "field", field: "jobTitle", value: event.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="role">{t.roleBenchmark} <span>{t.autoIfBlank}</span></label>
                <select
                  id="role"
                  value={state.role}
                  onChange={(event) => dispatch({ type: "field", field: "role", value: event.target.value })}
                >
                  <option value="">{t.detectRole}</option>
                  {ROLES.map((item) => (
                    <option key={item.id} value={item.id}>{item.title}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="job-description">
                  {t.jobDescription}
                  <span className="num">{t.words(jobWords)}</span>
                </label>
                <textarea
                  id="job-description"
                  ref={jobRef}
                  rows={7}
                  value={state.jobDescription}
                  placeholder={t.jobPlaceholder}
                  aria-describedby={state.error?.field === "job" ? "job-error" : undefined}
                  onChange={(event) => dispatch({ type: "field", field: "jobDescription", value: event.target.value })}
                />
                {state.error?.field === "job" ? (
                  <p className="field-error" id="job-error" role="alert">
                    {state.error.message} {state.error.hint}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="tool-card submit-card">
            <h3>{t.submitCardTitle}</h3>
            <p className="small muted">{t.submitCardBody}</p>
            <div className="tool-foot">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t.analysing : t.analyse}
            </button>
            <p className="privacy small">{t.privacyLine}</p>
            </div>
          </div>

          {state.error && !state.error.field ? (
            <div className="alert alert-bad" role="alert">
              <span className="icon" aria-hidden="true">×</span>
              <span>
                <strong>{state.error.message}</strong>
                {state.error.hint ? <span className="small">{state.error.hint}</span> : null}
              </span>
            </div>
          ) : null}
        </form>
      )}

      <aside className="privacy-panel" aria-labelledby="privacy-panel-title">
        <h2 id="privacy-panel-title">{t.beforeUpload}</h2>
        <ul>
          {t.privacyPoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
        <a className="btn-link" href="#privacy">{t.readPrivacy}</a>
      </aside>

      {busy && (
        <div className="stage-panel" aria-labelledby="stage-title" style={reserve ? { minHeight: reserve } : undefined}>
          <h2 id="stage-title" ref={statusRef} tabIndex={-1}>
            {t.stageTitle}
          </h2>
          <ol className="stage-list">
            {STAGE_LABELS.map((stage) => (
              <li key={stage.id} className={`stage is-${state.stages[stage.id]}`}>
                <span className="stage-dot" aria-hidden="true" />
                <span>{t.stages[stage.id]}</span>
                <span className="sr-only">
                  {t.stageStates[state.stages[stage.id]]}
                </span>
              </li>
            ))}
          </ol>
          <p className="small muted" aria-live="polite">
            {t.reassure}
          </p>
          <button type="button" className="btn-link" onClick={stopWaiting}>
            {t.stopWaiting}
          </button>
        </div>
      )}

      {state.note ? (
        <p className="note" aria-live="polite">{state.note}</p>
      ) : null}

      {showSample && (
        <div id="sample-report" className="sample-report-wrap">
          <ReportBoundary>
            <SampleReport onClose={() => setShowSample(false)} />
          </ReportBoundary>
        </div>
      )}

      {showingReport && state.local && state.meta && (
        <ReportBoundary>
        <Report
          cvText={state.cvText}
          onEdit={editCvText}
          local={state.local}
          ai={state.ai}
          aiError={state.aiError}
          aiPending={busy}
          meta={state.meta}
          rateLimit={state.rateLimit}
          jobTitle={state.jobTitle}
          jobDescription={state.jobDescription}
          roleId={state.role || null}
          onReset={reset}
        />
        </ReportBoundary>
      )}
    </div>
  );
}
