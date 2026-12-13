import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ParseError, detectKind, parseCV } from "../lib/parse";

const fixtures = join(process.cwd(), "tests", "fixtures");

function buffer(name: string): ArrayBuffer {
  const data = readFileSync(join(fixtures, name));
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
}

describe("detectKind", () => {
  it("recognises the three supported formats", () => {
    expect(detectKind("cv.pdf", "")).toBe("pdf");
    expect(detectKind("cv.docx", "")).toBe("docx");
    expect(detectKind("cv.txt", "")).toBe("txt");
  });

  it("falls back to the mime type when the name has no extension", () => {
    expect(detectKind("upload", "application/pdf")).toBe("pdf");
  });

  it("refuses a legacy .doc with a message the user can act on", () => {
    expect(() => detectKind("cv.doc", "application/msword")).toThrow(ParseError);
    try {
      detectKind("cv.doc", "application/msword");
    } catch (error) {
      expect((error as ParseError).code).toBe("unsupported");
      expect((error as ParseError).message).toMatch(/docx/i);
    }
  });

  it("returns null for something it cannot read", () => {
    expect(detectKind("cv.pages", "application/x-iwork-pages-sffpages")).toBeNull();
  });
});

describe("parseCV", () => {
  it("extracts real text from a PDF, page count included", async () => {
    const result = await parseCV({ fileName: "cv.pdf", mimeType: "application/pdf", buffer: buffer("cv.pdf") });
    expect(result.kind).toBe("pdf");
    expect(result.pages).toBeGreaterThan(0);
    expect(result.text).toContain("Mahmoud Khalaf-Allah");
    expect(result.text).toContain("DESeq2");
    expect(result.text).toContain("mahmoud.khalaf@example.com");
  });

  it("extracts text from a DOCX through its document format", async () => {
    const result = await parseCV({
      fileName: "cv.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      buffer: buffer("cv.docx"),
    });
    expect(result.kind).toBe("docx");
    expect(result.text).toContain("Mahmoud Khalaf-Allah");
    expect(result.text).toContain("Nextflow");
  });

  it("reads plain text", async () => {
    const result = await parseCV({ fileName: "cv.txt", mimeType: "text/plain", buffer: buffer("cv.txt") });
    expect(result.kind).toBe("txt");
    expect(result.text).toContain("SKILLS");
  });

  it("refuses a PDF with no extractable text instead of returning garbage", async () => {
    await expect(
      parseCV({ fileName: "blank.pdf", mimeType: "application/pdf", buffer: buffer("blank.pdf") }),
    ).rejects.toMatchObject({ code: "empty" });
  });

  it("refuses an empty file", async () => {
    await expect(
      parseCV({ fileName: "cv.txt", mimeType: "text/plain", buffer: new ArrayBuffer(0) }),
    ).rejects.toMatchObject({ code: "empty" });
  });

  it("refuses a binary file dressed up as text", async () => {
    const junk = new Uint8Array(400).fill(0xc3);
    await expect(
      parseCV({ fileName: "cv.txt", mimeType: "text/plain", buffer: junk.buffer as ArrayBuffer }),
    ).rejects.toMatchObject({ code: "corrupt" });
  });

  it("refuses a corrupt PDF with a readable message", async () => {
    const broken = new TextEncoder().encode("%PDF-1.4 this is not really a pdf").buffer as ArrayBuffer;
    await expect(
      parseCV({ fileName: "broken.pdf", mimeType: "application/pdf", buffer: broken }),
    ).rejects.toMatchObject({ code: "corrupt" });
  });
});
