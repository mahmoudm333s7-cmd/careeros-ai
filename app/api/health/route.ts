import { NextResponse } from "next/server";
import { BENCHMARK_REVIEWED, ROLES } from "@/lib/benchmark";
import { COURSES, COURSES_REVIEWED } from "@/lib/courses";
import { DAILY_LIMIT } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const stub = process.env.GEMINI_MODE?.trim().toLowerCase() === "stub";
  return NextResponse.json(
    {
      ok: true,
      ai: {
        configured: Boolean(apiKey) || stub,
        mode: stub ? "stub" : apiKey ? "gemini" : "unconfigured",
        model: stub ? null : process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest",
      },
      data: {
        roles: ROLES.length,
        benchmarkReviewed: BENCHMARK_REVIEWED,
        courses: COURSES.length,
        coursesReviewed: COURSES_REVIEWED,
      },
      limits: { analysesPerDay: DAILY_LIMIT },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
