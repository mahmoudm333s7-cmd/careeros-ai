import { NextResponse, type NextRequest } from "next/server";
import { analyse } from "@/lib/analyse";
import { MAX_FILE_BYTES, parseCV, ParseError } from "@/lib/parse";
import { AIError } from "@/lib/gemini";
import { roleById } from "@/lib/benchmark";
import {
  COOKIE_NAME,
  DAILY_LIMIT,
  WINDOW_MS,
  evaluate,
  ipCheck,
  ipIncrement,
  readCookie,
  serialiseCookie,
} from "@/lib/ratelimit";
import type { ApiError } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const MIN_JOB_WORDS = 25;
const MAX_JOB_CHARS = 12_000;

function fail(code: string, message: string, status: number, hint?: string) {
  const body: ApiError = { ok: false, error: { code, message, ...(hint ? { hint } : {}) } };
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

function clientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  const now = Date.now();
  const ip = clientIp(request);
  const cookieState = readCookie(request.cookies.get(COOKIE_NAME)?.value, now);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail("bad_request", "Send the CV and the job description as a multipart form.", 400);
  }

  const file = form.get("cv");
  const jobTitleRaw = form.get("jobTitle");
  const jobTextRaw = form.get("jobDescription");
  const roleRaw = form.get("role");

  if (!(file instanceof File)) {
    return fail("no_file", "No CV file was attached.", 400, "Attach a PDF, DOCX or TXT file.");
  }
  if (file.size > MAX_FILE_BYTES) {
    return fail("file_too_large", "That file is larger than 5 MB.", 400, "Export a text-based PDF or the DOCX and try again.");
  }

  const jobTitle = typeof jobTitleRaw === "string" ? jobTitleRaw.trim().slice(0, 120) : "";
  const jobText = typeof jobTextRaw === "string" ? jobTextRaw.trim() : "";
  const requestedRole = typeof roleRaw === "string" && roleRaw.trim() ? roleRaw.trim() : null;

  if (requestedRole && !roleById(requestedRole)) {
    return fail("bad_role", "That role is not one of the benchmarks we compare against.", 400);
  }
  if (jobText.length > MAX_JOB_CHARS) {
    return fail("job_too_long", `Keep the job description under ${MAX_JOB_CHARS.toLocaleString("en-US")} characters.`, 400);
  }
  const jobWords = jobText.split(/\s+/).filter(Boolean).length;
  if (jobWords < MIN_JOB_WORDS) {
    return fail(
      "job_too_short",
      "The job description is too short to compare against.",
      400,
      `Paste the responsibilities and requirements, at least ${MIN_JOB_WORDS} words.`,
    );
  }

  // Rate limit is checked before any expensive work happens.
  const ipState = ipCheck(ip, now);
  const verdict = evaluate(ipState.count, cookieState.count, ipState.resetAt);
  if (!verdict.allowed) {
    const minutes = Math.max(1, Math.ceil((verdict.resetAt - now) / 60000));
    return fail(
      "rate_limited",
      `You have used all ${DAILY_LIMIT} analyses for today. The counter resets in about ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      429,
      "The limit exists so one free AI key is not drained by a single visitor.",
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const stubRequested = process.env.GEMINI_MODE?.trim().toLowerCase() === "stub";
  if (!apiKey && !stubRequested) {
    return fail(
      "ai_not_configured",
      "This deployment has no Gemini API key, so it cannot analyse anything yet.",
      503,
      "The owner needs to set GEMINI_API_KEY in the environment. Nothing is invented in the meantime.",
    );
  }

  let parsed;
  try {
    parsed = await parseCV({
      fileName: file.name,
      mimeType: file.type,
      buffer: await file.arrayBuffer(),
    });
  } catch (error) {
    if (error instanceof ParseError) {
      const status = error.code === "too_large" ? 413 : 400;
      return fail(`parse_${error.code}`, error.message, status);
    }
    return fail("parse_failed", "We could not read that file.", 400);
  }

  try {
    const result = await analyse({
      cvText: parsed.text,
      fileName: file.name,
      fileKind: parsed.kind,
      pages: parsed.pages,
      jobTitle: jobTitle || "Untitled role",
      jobText,
      roleId: requestedRole,
      apiKey,
      model: process.env.GEMINI_MODEL,
      mode: stubRequested ? "stub" : "gemini",
      warnings: parsed.warnings,
      rateLimit: {
        limit: DAILY_LIMIT,
        remaining: Math.max(0, verdict.remaining - 1),
        resetAt: new Date(verdict.resetAt).toISOString(),
      },
    });

    const ipAfter = ipIncrement(ip, now);
    const cookieAfter = { count: cookieState.count + 1, resetAt: cookieState.resetAt };
    const response = NextResponse.json(result, { headers: { "cache-control": "no-store" } });
    response.cookies.set({
      name: COOKIE_NAME,
      value: serialiseCookie(cookieAfter),
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(WINDOW_MS / 1000),
      secure: process.env.NODE_ENV === "production",
    });
    void ipAfter;
    return response;
  } catch (error) {
    if (error instanceof AIError) {
      const status = error.code === "auth" || error.code === "not_configured" ? 503 : 502;
      return fail(`ai_${error.code}`, error.message, status);
    }
    console.error("analyse failed", error instanceof Error ? error.message : error);
    return fail("internal", "Something went wrong while analysing. Try again.", 500);
  }
}

export async function GET() {
  return fail("method_not_allowed", "POST a CV and a job description to this endpoint.", 405);
}
