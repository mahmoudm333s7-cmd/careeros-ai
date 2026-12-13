"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Results from "./Results";
import { ROLES } from "@/lib/benchmark";
import type { AnalysisResult, ApiError } from "@/lib/types";

type Status = "idle" | "working" | "done" | "error";

const MIN_JOB_WORDS = 25;
const MAX_BYTES = 5 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Analyzer() {
  const [file, setFile] = useState<File | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [aiState, setAiState] = useState<"unknown" | "ready" | "stub" | "missing">("unknown");
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: { ai?: { configured?: boolean; mode?: string } }) => {
        if (cancelled) return;
        if (data.ai?.mode === "stub") setAiState("stub");
        else if (data.ai?.configured) setAiState("ready");
        else setAiState("missing");
      })
      .catch(() => {
        if (!cancelled) setAiState("unknown");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (status !== "working") return;
    setElapsed(0);
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [status]);

  const jobWords = jobDescription.trim().split(/\s+/).filter(Boolean).length;
  const canSubmit = Boolean(file) && jobWords >= MIN_JOB_WORDS && status !== "working";

  const acceptFile = useCallback((candidate: File | null | undefined) => {
    if (!candidate) return;
    const lower = candidate.name.toLowerCase();
    const ok = lower.endsWith(".pdf") || lower.endsWith(".docx") || lower.endsWith(".txt") || lower.endsWith(".md");
    if (!ok) {
      setError({
        message: "That file type is not supported.",
        hint: "Use a PDF, DOCX or TXT file. An old .doc has to be re-saved as .docx first.",
      });
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError({ message: "That file is larger than 5 MB.", hint: "Export a text-based PDF and try again." });
      return;
    }
    setError(null);
    setFile(candidate);
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!file || !canSubmit) return;

    setStatus("working");
    setError(null);
    setResult(null);

    const body = new FormData();
    body.append("cv", file);
    body.append("jobTitle", jobTitle.trim());
    body.append("jobDescription", jobDescription.trim());
    body.append("role", role);

    try {
      const response = await fetch("/api/analyze", { method: "POST", body });
      const payload = (await response.json()) as AnalysisResult | ApiError;
      if (!response.ok || payload.ok !== true) {
        const failed = payload as ApiError;
        setError({
          message: failed.error?.message ?? "The analysis failed.",
          hint: failed.error?.hint,
        });
        setStatus("error");
        return;
      }
      setResult(payload);
      setStatus("done");
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setError({ message: "We could not reach the server. Check your connection and try again." });
      setStatus("error");
    }
  }

  function reset() {
    setResult(null);
    setStatus("idle");
    setError(null);
    setFile(null);
    setJobTitle("");
    setJobDescription("");
    setRole("");
    if (inputRef.current) inputRef.current.value = "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div ref={resultsRef}>
      <form className="analyzer" onSubmit={submit}>
        <div className="analyzer-head">
          <h2>Analyse a CV</h2>
          <div className="badge-line">
            <span className="chip chip-neutral">3 per day</span>
            <span className="small">PDF · DOCX · TXT, up to 5 MB</span>
          </div>
        </div>

        {aiState === "missing" && (
          <div style={{ padding: "16px 24px 0" }}>
            <div className="alert alert-warn">
              <span aria-hidden="true">!</span>
              <span>
                <strong>No AI key on this deployment.</strong> The site can read and score a CV, but the written
                findings need a Gemini API key. Until the owner sets <code>GEMINI_API_KEY</code>, submitting will
                return a plain error rather than an invented analysis.
              </span>
            </div>
          </div>
        )}

        {aiState === "stub" && (
          <div style={{ padding: "16px 24px 0" }}>
            <div className="alert stub-banner">
              <span aria-hidden="true">STUB</span>
              <span>
                This deployment is running with the <strong>stub AI</strong>: the written findings are generated
                locally and are not a real model&apos;s judgement. Scores and keyword analysis are still real.
              </span>
            </div>
          </div>
        )}

        <div className="analyzer-body">
          <div className="field">
            <label htmlFor="cv-input">
              Your CV
              <span className="hint">{file ? formatBytes(file.size) : "PDF, DOCX or TXT"}</span>
            </label>
            <div
              className={`dropzone${dragging ? " is-drag" : ""}${file ? " has-file" : ""}`}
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
                <>
                  <span className="dz-icon" aria-hidden="true">✓</span>
                  <span className="file-chip">
                    <span>{file.name}</span>
                  </span>
                  <span className="dz-sub">Click to choose a different file</span>
                </>
              ) : (
                <>
                  <span className="dz-icon" aria-hidden="true">↑</span>
                  <span className="dz-title">Drop your CV here, or click to browse</span>
                  <span className="dz-sub">We read the text; we never store the file</span>
                </>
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
            {file && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ alignSelf: "flex-start" }}
                onClick={() => {
                  setFile(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                Remove file
              </button>
            )}
          </div>

          <div className="field">
            <label htmlFor="job-title">
              Job title
              <span className="hint">optional, improves the match</span>
            </label>
            <input
              id="job-title"
              type="text"
              placeholder="e.g. Bioinformatics Scientist"
              value={jobTitle}
              maxLength={120}
              onChange={(event) => setJobTitle(event.target.value)}
            />

            <label htmlFor="role">
              Compare against
              <span className="hint">role benchmark</span>
            </label>
            <select id="role" value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="">Detect from the job description</option>
              {ROLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>

            <label htmlFor="job-description">
              Job description
              <span className="hint">{jobWords} words</span>
            </label>
            <textarea
              id="job-description"
              placeholder="Paste the responsibilities and requirements from the posting."
              value={jobDescription}
              maxLength={12000}
              onChange={(event) => setJobDescription(event.target.value)}
            />
            {jobWords > 0 && jobWords < MIN_JOB_WORDS && (
              <span className="small muted">
                {MIN_JOB_WORDS - jobWords} more word{MIN_JOB_WORDS - jobWords === 1 ? "" : "s"} needed for a useful
                comparison.
              </span>
            )}
          </div>
        </div>

        {error && (
          <div style={{ padding: "0 24px 18px" }}>
            <div className="alert alert-error">
              <span aria-hidden="true">×</span>
              <span>
                <strong>{error.message}</strong>
                {error.hint ? <span style={{ display: "block", marginTop: 4 }}>{error.hint}</span> : null}
              </span>
            </div>
          </div>
        )}

        {status === "working" && (
          <div className="progress">
            <div className="bar indeterminate" role="progressbar" aria-label="Analysing">
              <i />
            </div>
            <div className="progress-steps">
              <span className="step active">Reading your CV</span>
              <span className="step">Scoring against the benchmark</span>
              <span className="step">Asking the model for the written review</span>
              <span className="step" style={{ marginLeft: "auto" }}>
                <span className="mono">{elapsed}s</span>
              </span>
            </div>
          </div>
        )}

        <div className="analyzer-foot">
          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {status === "working" ? "Analysing…" : "Analyse my CV"}
          </button>
          <span className="foot-note">
            Your CV is read in memory for this request only. Nothing is saved, and the report disappears when you
            close the tab.
          </span>
        </div>
      </form>

      {result && status === "done" && (
        <Results
          result={result}
          onReset={reset}
        />
      )}
    </div>
  );
}
