"use client";

import { useCallback, useRef, useState } from "react";
import Report from "./Report";
import { scoreLocally, type LocalScore } from "@/lib/score";
import { ROLES } from "@/lib/benchmark";
import type { AIExplanation, ApiError } from "@/lib/types";
import { DAILY_LIMIT } from "@/lib/ratelimit";

type Phase = "idle" | "reading" | "counting" | "explaining" | "done";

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

const MIN_JOB_WORDS = 25;
const MAX_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Tool() {
  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [role, setRole] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [cvText, setCvText] = useState<string>("");
  const [meta, setMeta] = useState<ParsedMeta | null>(null);
  const [local, setLocal] = useState<LocalScore | null>(null);
  const [ai, setAi] = useState<AIExplanation | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [rateLimit, setRateLimit] = useState<RateLimit | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const jobWords = jobDescription.trim().split(/\s+/).filter(Boolean).length;
  const busy = phase === "reading" || phase === "counting" || phase === "explaining";
  const canSubmit = Boolean(file) && jobWords >= MIN_JOB_WORDS && !busy;

  const acceptFile = useCallback((candidate: File | null | undefined) => {
    if (!candidate) return;
    const name = candidate.name.toLowerCase();
    const ok = name.endsWith(".pdf") || name.endsWith(".docx") || name.endsWith(".txt") || name.endsWith(".md");
    if (!ok) {
      setError({ message: "That file type is not supported.", hint: "Upload a PDF, DOCX or TXT file." });
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError({ message: "File is over 5 MB.", hint: "Export a smaller PDF and try again." });
      return;
    }
    setError(null);
    setFile(candidate);
  }, []);

  async function run(event: React.FormEvent) {
    event.preventDefault();
    if (!file || !canSubmit) return;

    setError(null);
    setAi(null);
    setAiError(null);
    setLocal(null);
    setPhase("reading");

    const body = new FormData();
    body.append("cv", file);
    body.append("jobTitle", jobTitle.trim());
    body.append("jobDescription", jobDescription.trim());
    body.append("role", role);

    let parsed: (ParsedMeta & { text: string; rateLimit: RateLimit }) | null = null;
    try {
      const response = await fetch("/api/analyze", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok || payload.ok !== true) {
        const failed = payload as ApiError;
        setError({ message: failed.error?.message ?? "That did not work.", hint: failed.error?.hint });
        setPhase("idle");
        return;
      }
      parsed = payload as ParsedMeta & { text: string; rateLimit: RateLimit };
    } catch {
      setError({ message: "We could not reach the server.", hint: "Check your connection and try again." });
      setPhase("idle");
      return;
    }

    setPhase("counting");
    setMeta({ fileName: parsed.fileName, kind: parsed.kind, pages: parsed.pages, warnings: parsed.warnings });
    setRateLimit(parsed.rateLimit);
    setCvText(parsed.text);
    const scored = scoreLocally({ cvText: parsed.text, jobTitle: jobTitle.trim(), jobText: jobDescription.trim(), roleId: role || null });
    setLocal(scored);
    setPhase("explaining");
    requestAnimationFrame(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          cvText: parsed.text,
          jobTitle: jobTitle.trim(),
          jobDescription: jobDescription.trim(),
          roleId: role || null,
        }),
      });
      const payload = await response.json();
      if (!response.ok || payload.ok !== true) {
        const failed = payload as ApiError;
        setAiError(failed.error?.message ?? "The written review is unavailable.");
        return;
      }
      setAi(payload as AIExplanation);
    } catch {
      setAiError("The written review could not be reached. Your score and keywords are complete.");
    } finally {
      setPhase("done");
    }
  }

  function editCvText(next: string) {
    setCvText(next);
    if (!local) return;
    setLocal(scoreLocally({ cvText: next, jobTitle: jobTitle.trim(), jobText: jobDescription.trim(), roleId: role || null }));
  }

  function reset() {
    setFile(null);
    setCvText("");
    setLocal(null);
    setAi(null);
    setAiError(null);
    setMeta(null);
    setError(null);
    setPhase("idle");
    setJobTitle("");
    setJobDescription("");
    setRole("");
    if (inputRef.current) inputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const showingReport = local && meta && (phase === "explaining" || phase === "done");

  return (
    <div id="tool" ref={reportRef}>
      <form className="panel" onSubmit={run}>
        <div className="tool-grid">
          <div className="field">
            <label htmlFor="cv-input">
              Your CV
              <span>{file ? formatBytes(file.size) : "PDF, DOCX or TXT"}</span>
            </label>
            <div
              className={`drop${dragging ? " drag" : ""}${file ? " filled" : ""}`}
              role="button"
              tabIndex={0}
              aria-label="Choose your CV file"
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                acceptFile(event.dataTransfer.files?.[0]);
              }}
            >
              {file ? (
                <div>
                  <div className="file-row">
                    <span className="chip chip-present" aria-hidden="true">✓</span>
                    <span style={{ fontWeight: 600 }}>{file.name}</span>
                    <span className="muted small">{formatBytes(file.size)}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 12 }}
                    onClick={(event) => {
                      event.stopPropagation();
                      setFile(null);
                      if (inputRef.current) inputRef.current.value = "";
                    }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <div className="drop-icon" aria-hidden="true">↑</div>
                  <div className="drop-title">Drop your CV here, or choose a file</div>
                  <div className="drop-sub">PDF, DOCX or TXT, up to 5 MB</div>
                </div>
              )}
            </div>
            <input
              ref={inputRef}
              id="cv-input"
              type="file"
              accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              className="sr-only"
              onChange={(event) => acceptFile(event.target.files?.[0])}
            />
          </div>

          <div className="stack-3">
            <div className="field">
              <label htmlFor="job-title">Job title <span>optional</span></label>
              <input
                id="job-title"
                type="text"
                placeholder="Bioinformatics Scientist"
                value={jobTitle}
                maxLength={120}
                onChange={(event) => setJobTitle(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="role">Role benchmark <span>auto if left blank</span></label>
              <select id="role" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="">Detect from the job description</option>
                {ROLES.map((item) => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="job-description">Job description <span className="num">{jobWords} words</span></label>
              <textarea
                id="job-description"
                placeholder="Paste the responsibilities and requirements from the posting."
                value={jobDescription}
                maxLength={12000}
                onChange={(event) => setJobDescription(event.target.value)}
              />
              {jobWords > 0 && jobWords < MIN_JOB_WORDS ? (
                <span className="small muted">{MIN_JOB_WORDS - jobWords} more words needed for a useful comparison.</span>
              ) : null}
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-bad" role="alert">
            <span className="icon" aria-hidden="true">×</span>
            <span>
              <strong>{error.message}</strong>
              {error.hint ? <span className="small">{error.hint}</span> : null}
            </span>
          </div>
        )}

        <div className="tool-foot">
          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {busy ? "Analysing…" : "Analyse my CV"}
          </button>
          {rateLimit ? (
            <span className="small muted num">{rateLimit.remaining} of {rateLimit.limit} left today</span>
          ) : (
            <span className="small muted num">{DAILY_LIMIT} analyses a day</span>
          )}
          <p className="privacy small">We don&apos;t store your CV. Analysis runs on Google Gemini.</p>
        </div>
      </form>

      {phase === "reading" && <LoadingState file={file} step={0} />}
      {phase === "counting" && <LoadingState file={file} step={1} />}
      {phase === "explaining" && !local && <LoadingState file={file} step={2} />}

      {showingReport && (
        <Report
          cvText={cvText}
          onEdit={editCvText}
          local={local}
          ai={ai}
          aiError={aiError}
          aiPending={phase === "explaining"}
          meta={meta}
          rateLimit={rateLimit}
          jobTitle={jobTitle}
          onReset={reset}
        />
      )}
    </div>
  );
}

function LoadingState({ file, step }: { file: File | null; step: number }) {
  const steps = ["Reading your CV", "Counting what it can measure", "AI review"];
  return (
    <div className="loading" aria-live="polite">
      <div className="paper">
        <div className="beam" aria-hidden="true" />
        <span className="paper-tag">Scanning</span>
        <p className="paper-title">{file?.name ?? "your-cv.pdf"}</p>
        {[92, 68, 84, 55, 76, 90, 62, 71, 48].map((width, index) => (
          <div
            key={index}
            style={{
              height: 10,
              borderRadius: 2,
              background: "rgb(27 42 49 / .12)",
              width: `${width}%`,
              marginBottom: 8,
            }}
          />
        ))}
      </div>
      <div className="steps">
        {steps.map((label, index) => (
          <div
            key={label}
            className={`step${index < step ? " done" : index === step ? " active" : ""}`}
          >
            <span className="dot" aria-hidden="true" />
            {label}
          </div>
        ))}
        <p className="small muted">No invented progress: these three steps are the three things actually happening.</p>
      </div>
    </div>
  );
}
