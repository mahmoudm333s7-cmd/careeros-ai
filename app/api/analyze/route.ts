import { NextResponse, type NextRequest } from "next/server";
import { MAX_FILE_BYTES, parseCV, ParseError } from "@/lib/parse";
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
export const maxDuration = 30;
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

/**
 * Step one of an analysis: read the file, check the job description, spend one
 * of the day's analyses. No model is involved, so this returns in well under a
 * second and the browser can score the text itself straight away.
 */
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
    return fail("file_too_large", "File is over 5 MB.", 400, "Export a smaller PDF and try again.");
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
  if (jobText.split(/\s+/).filter(Boolean).length < MIN_JOB_WORDS) {
    return fail(
      "job_too_short",
      "The job description is too short to compare against.",
      400,
      `Paste the responsibilities and requirements, at least ${MIN_JOB_WORDS} words.`,
    );
  }

  const ipState = ipCheck(ip, now);
  const verdict = evaluate(ipState.count, cookieState.count, ipState.resetAt);
  if (!verdict.allowed) {
    return fail(
      "rate_limited",
      `You've used today's ${DAILY_LIMIT} analyses. Try again tomorrow.`,
      429,
      "The limit exists so one free AI key is not drained by a single visitor.",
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
      const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
      if (error.code === "empty" && isPdf) {
        return fail(
          "parse_scanned",
          "This PDF is a scanned image, so there is no text to read.",
          400,
          "Export it as a text PDF from Word or Google Docs, or upload the DOCX.",
        );
      }
      return fail(`parse_${error.code}`, error.message, error.code === "too_large" ? 413 : 400);
    }
    return fail("parse_failed", "We could not read that file.", 400);
  }

  const ipAfter = ipIncrement(ip, now);
  void ipAfter;
  const cookieAfter = { count: cookieState.count + 1, resetAt: cookieState.resetAt };

  const response = NextResponse.json(
    {
      ok: true as const,
      text: parsed.text,
      fileName: file.name,
      kind: parsed.kind,
      pages: parsed.pages,
      warnings: parsed.warnings,
      rateLimit: {
        limit: DAILY_LIMIT,
        remaining: Math.max(0, verdict.remaining - 1),
        resetAt: new Date(verdict.resetAt).toISOString(),
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
  response.cookies.set({
    name: COOKIE_NAME,
    value: serialiseCookie(cookieAfter),
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(WINDOW_MS / 1000),
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export async function GET() {
  return fail("method_not_allowed", "POST a CV and a job description to this endpoint.", 405);
}
