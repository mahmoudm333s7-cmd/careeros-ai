import { NextResponse, type NextRequest } from "next/server";
import { analyseWithGemini, AIError, type OutputLanguage } from "@/lib/gemini";
import { scoreLocally } from "@/lib/score";
import { redactCV, describeRedaction } from "@/lib/redact";
import { roleById } from "@/lib/benchmark";
import type { ApiError } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MAX_CV_CHARS = 200_000;
const MAX_JOB_CHARS = 12_000;

function isSameOrigin(request: NextRequest): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try { return new URL(origin).origin === request.nextUrl.origin; }
  catch { return false; }
}

function fail(code: string, message: string, status: number, hint?: string) {
  const body: ApiError = { ok: false, error: { code, message, ...(hint ? { hint } : {}) } };
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

/**
 * Step two: the part that needs a model. The CV is redacted here, on the server,
 * so identifying details never leave our infrastructure no matter what the
 * browser sends. Nothing is stored. If the model fails, the deterministic score
 * the browser already computed is untouched and this stream says so.
 *
 * Every check that can refuse the request happens before the stream opens, so a
 * client still gets a normal HTTP status and a JSON body for those. Once the
 * stream is open it carries stage events and exactly one terminal event, and
 * never any CV text.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return fail("cross_origin", "Cross-origin AI requests are not accepted.", 403);
  let body: {
    cvText?: unknown;
    jobTitle?: unknown;
    jobDescription?: unknown;
    roleId?: unknown;
    outputLanguage?: unknown;
    consentToGemini?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return fail("bad_request", "Send JSON with cvText, jobTitle and jobDescription.", 400);
  }

  const cvText = typeof body.cvText === "string" ? body.cvText : "";
  const jobText = typeof body.jobDescription === "string" ? body.jobDescription : "";
  const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim().slice(0, 120) : "Untitled role";
  const roleId = typeof body.roleId === "string" && body.roleId.trim() ? body.roleId.trim() : null;

  if (cvText.length < 80) return fail("no_cv", "There is no CV text to explain.", 400);
  if (cvText.length > MAX_CV_CHARS) return fail("cv_too_long", "That CV is too long to explain.", 400);
  if (jobText.length < 80) return fail("no_job", "There is no job description to compare against.", 400);
  if (jobText.length > MAX_JOB_CHARS) return fail("job_too_long", "That job description is too long.", 400);
  if (roleId && !roleById(roleId)) return fail("bad_role", "Unknown role benchmark.", 400);

  // The written review can be returned in Arabic without changing the
  // deterministic score or the CV's source language.
  const outputLanguage: OutputLanguage = body.outputLanguage === "ar" ? "ar" : "en";
  if (body.consentToGemini !== true) {
    return fail("consent_required", "Explicit consent is required before sending CV text to the AI provider.", 400);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const stubMode = process.env.GEMINI_MODE?.trim().toLowerCase() === "stub";

  if (!stubMode && process.env.GEMINI_PAID_SERVICE_CONFIRMED !== "true") {
    return fail(
      "ai_provider_not_ready",
      outputLanguage === "ar"
        ? "مراجعة الذكاء الاصطناعي متوقفة حتى يضبط مالك الموقع مشروع Gemini API مدفوعًا. تظل الدرجة المحلية متاحة."
        : "The AI review is paused until the site owner confirms an eligible paid Gemini API project. Your local score remains available.",
      503,
    );
  }

  if (!apiKey) {
    return fail(
      "ai_not_configured",
      "This deployment has no Gemini API key, so the written review is unavailable.",
      503,
      "Your score and keyword analysis do not depend on it.",
    );
  }

  const { text: redacted, report } = redactCV(cvText);
  const local = scoreLocally({ cvText, jobTitle, jobText, roleId });
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: unknown) => {
        if (closed) return;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      send({ type: "stage", id: "review", label: "Reviewing with AI" });

      try {
        if (stubMode) {
          send({
            type: "ai",
            payload: {
              ok: true,
              summary: "STUB REVIEW. No model was called: this deployment is running with GEMINI_MODE=stub.",
              strengths: [],
              gaps: [],
              rewrites: [],
              keywordSuggestions: [],
              droppedForHallucination: 0,
              model: null,
              stub: true,
              redaction: report,
              redactionNote: describeRedaction(report, outputLanguage),
            },
          });
        } else {
          const ai = await analyseWithGemini({
            apiKey,
            outputLanguage,
            model: process.env.GEMINI_MODEL,
            jobTitle,
            jobText,
            cvText: redacted,
            facts: local.facts,
            benchmark: local.benchmark,
            keywords: local.keywords,
          });
          send({
            type: "ai",
            payload: {
              ok: true,
              summary: ai.summary,
              strengths: ai.strengths,
              gaps: ai.gaps,
              rewrites: ai.rewrites,
              keywordSuggestions: ai.keywordSuggestions,
              droppedForHallucination: ai.droppedRewrites,
              model: ai.model,
              stub: false,
              redaction: report,
              redactionNote: describeRedaction(report, outputLanguage),
            },
          });
        }
      } catch (error) {
        const message =
          error instanceof AIError
            ? error.message
            : "The written review failed. Your score is unaffected.";
        if (!(error instanceof AIError)) console.error("explain failed", error instanceof Error ? error.name : "Unknown error");
        send({ type: "ai_unavailable", message });
      } finally {
        send({ type: "done" });
        closed = true;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store, no-transform",
      "x-accel-buffering": "no",
    },
  });
}

export async function GET() {
  return fail("method_not_allowed", "POST JSON to this endpoint.", 405);
}
