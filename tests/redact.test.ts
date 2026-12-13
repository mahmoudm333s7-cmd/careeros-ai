import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { redactCV } from "../lib/redact";

const cv = readFileSync(join(process.cwd(), "tests", "fixtures", "cv.txt"), "utf8");

describe("redactCV", () => {
  const { text, report } = redactCV(cv);

  it("removes the name line", () => {
    expect(text).not.toContain("Mahmoud Khalaf-Allah");
    expect(text).toContain("[NAME]");
    expect(report.name).toBe(1);
  });

  it("removes email, phone and profile links", () => {
    expect(text).not.toContain("mahmoud.khalaf@example.com");
    expect(text).not.toMatch(/\+20\s?102/);
    expect(text).not.toContain("linkedin.com/in");
    expect(text).not.toContain("github.com/mahmoudm333s7-cmd");
    expect(report.email).toBe(1);
    expect(report.phone).toBe(1);
    expect(report.link).toBe(2);
  });

  it("keeps the content that makes the analysis possible", () => {
    expect(text).toContain("DESeq2");
    expect(text).toContain("Analysed 48 RNA-seq samples");
    expect(text).toContain("SKILLS");
    expect(text).toContain("BSc Biotechnology");
  });

  it("removes a street address", () => {
    const withAddress = "Jane Doe\n12 El Nasr Street, Qina, Egypt\njane@example.com\n";
    const result = redactCV(withAddress);
    expect(result.text).not.toContain("12 El Nasr Street");
    expect(result.text).toContain("[ADDRESS]");
  });

  it("counts everything it removed", () => {
    expect(report.total).toBeGreaterThanOrEqual(5);
  });

  it("leaves text with no personal details alone", () => {
    const plain = "SKILLS\nR, Python, SQL\nEXPERIENCE\n- Analysed 48 samples with DESeq2";
    const result = redactCV(plain);
    expect(result.text).toBe(plain);
    expect(result.report.total).toBe(0);
  });
});
