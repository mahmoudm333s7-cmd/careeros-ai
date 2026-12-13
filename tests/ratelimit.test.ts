import { describe, expect, it } from "vitest";
import { DAILY_LIMIT, evaluate, readCookie, serialiseCookie } from "../lib/ratelimit";

describe("evaluate", () => {
  it("allows the first uses and blocks the next", () => {
    expect(evaluate(0, 0, 0).allowed).toBe(true);
    expect(evaluate(DAILY_LIMIT - 1, 0, 0).allowed).toBe(true);
    expect(evaluate(DAILY_LIMIT, 0, 0).allowed).toBe(false);
  });

  it("uses the stricter of the two counters", () => {
    expect(evaluate(0, DAILY_LIMIT, 0).allowed).toBe(false);
    expect(evaluate(1, 2, 0).used).toBe(2);
    expect(evaluate(2, 1, 0).remaining).toBe(DAILY_LIMIT - 2);
  });
});

describe("cookie state", () => {
  it("round-trips", () => {
    const now = Date.now();
    const raw = serialiseCookie({ count: 2, resetAt: now + 1000 });
    const parsed = readCookie(raw, now);
    expect(parsed.count).toBe(2);
    expect(parsed.resetAt).toBe(now + 1000);
  });

  it("resets an expired window", () => {
    const now = Date.now();
    const raw = serialiseCookie({ count: 3, resetAt: now - 1 });
    expect(readCookie(raw, now).count).toBe(0);
  });

  it("survives junk without throwing", () => {
    expect(readCookie("not-json").count).toBe(0);
    expect(readCookie(undefined).count).toBe(0);
    expect(readCookie(encodeURIComponent(JSON.stringify({ c: "x" }))).count).toBe(0);
  });
});
