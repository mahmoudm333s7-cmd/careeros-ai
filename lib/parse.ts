import { normaliseWhitespace } from "./text";

export type FileKind = "pdf" | "docx" | "txt";

export type ParseErrorCode = "unsupported" | "empty" | "corrupt" | "too_large";

export class ParseError extends Error {
  code: ParseErrorCode;
  constructor(code: ParseErrorCode, message: string) {
    super(message);
    this.name = "ParseError";
    this.code = code;
  }
}

export interface ParsedDocument {
  text: string;
  kind: FileKind;
  pages: number | null;
  warnings: string[];
}

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_CHARS = 200_000;
const MAX_DOCX_EXPANDED_BYTES = 25 * 1024 * 1024;
const MAX_DOCX_ENTRIES = 200;
/** Below this many non-space characters there is no CV to analyse. */
const MIN_USEFUL_CHARS = 140;

function validateDocxArchive(bytes: Uint8Array): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minimumEocd = Math.max(0, bytes.length - 65_557);
  let eocd = -1;
  for (let offset = bytes.length - 22; offset >= minimumEocd; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) { eocd = offset; break; }
  }
  if (eocd < 0) throw new ParseError("corrupt", "That DOCX archive is incomplete or damaged.");
  const entryCount = view.getUint16(eocd + 10, true);
  const directorySize = view.getUint32(eocd + 12, true);
  let cursor = view.getUint32(eocd + 16, true);
  const directoryEnd = cursor + directorySize;
  if (entryCount > MAX_DOCX_ENTRIES || directoryEnd > eocd || directoryEnd > bytes.length) {
    throw new ParseError("corrupt", "That DOCX archive has an invalid or unusually large directory.");
  }
  let expandedBytes = 0;
  let hasDocument = false;
  let hasContentTypes = false;
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > directoryEnd || view.getUint32(cursor, true) !== 0x02014b50) {
      throw new ParseError("corrupt", "That DOCX archive has an invalid directory entry.");
    }
    const compressedSize = view.getUint32(cursor + 20, true);
    const expandedSize = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const next = cursor + 46 + nameLength + extraLength + commentLength;
    if (next > directoryEnd || expandedSize === 0xffffffff || compressedSize === 0xffffffff) {
      throw new ParseError("corrupt", "That DOCX archive uses unsupported or invalid ZIP metadata.");
    }
    expandedBytes += expandedSize;
    if (expandedBytes > MAX_DOCX_EXPANDED_BYTES) {
      throw new ParseError("too_large", "The DOCX expands beyond the safe processing size. Re-save it with images removed or export a text PDF.");
    }
    const nameBytes = bytes.subarray(cursor + 46, cursor + 46 + nameLength);
    const name = new TextDecoder().decode(nameBytes);
    if (name === "word/document.xml") hasDocument = true;
    if (name === "[Content_Types].xml") hasContentTypes = true;
    cursor = next;
  }
  if (!hasDocument || !hasContentTypes) {
    throw new ParseError("corrupt", "This ZIP file is not a valid Word DOCX document.");
  }
}

const MIME_BY_KIND: Record<FileKind, string[]> = {
  pdf: ["application/pdf"],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/msword",
    "application/vnd.ms-word",
  ],
  txt: ["text/plain", "text/markdown", "application/octet-stream", ""],
};

export function detectKind(fileName: string, mimeType: string): FileKind | null {
  const name = (fileName || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase().split(";")[0].trim();
  if (name.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (name.endsWith(".docx") || mime === MIME_BY_KIND.docx[0]) return "docx";
  if (name.endsWith(".doc")) {
    // Legacy binary .doc is not a zip; mammoth cannot read it.
    throw new ParseError(
      "unsupported",
      "That is an old .doc file. Open it in Word and save it as .docx (or PDF), then upload again.",
    );
  }
  if (name.endsWith(".txt") || name.endsWith(".md") || mime === "text/plain" || mime === "text/markdown") {
    return "txt";
  }
  if (MIME_BY_KIND.txt.includes(mime) && !name.includes(".")) return "txt";
  return null;
}

function countUsefulChars(text: string): number {
  return text.replace(/\s/g, "").length;
}

export interface ParseInput {
  fileName: string;
  mimeType: string;
  buffer: ArrayBuffer;
}

/**
 * Turn an uploaded file into plain text. Real extraction for every supported
 * format: no byte-to-string decoding of binary files, and a clear error when the
 * file cannot be read.
 */
export async function parseCV(input: ParseInput): Promise<ParsedDocument> {
  const kind = detectKind(input.fileName, input.mimeType);
  if (!kind) {
    throw new ParseError(
      "unsupported",
      "Only PDF, DOCX and TXT files are supported. Export your CV as PDF or DOCX and try again.",
    );
  }
  if (input.buffer.byteLength === 0) {
    throw new ParseError("empty", "That file is empty (0 bytes).");
  }
  if (input.buffer.byteLength > MAX_FILE_BYTES) {
    throw new ParseError("too_large", "That file is larger than 4 MB. Export a smaller text-based PDF and try again.");
  }

  const bytes = new Uint8Array(input.buffer);
  const startsWith = (...signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  const hasPdfHeader = bytes.subarray(0, Math.min(bytes.length, 1024)).some((_, index, prefix) =>
    index + 5 <= prefix.length && prefix[index] === 0x25 && prefix[index + 1] === 0x50 &&
    prefix[index + 2] === 0x44 && prefix[index + 3] === 0x46 && prefix[index + 4] === 0x2d,
  );
  if (kind === "pdf" && !hasPdfHeader) {
    throw new ParseError("corrupt", "The file does not contain a valid PDF header. Re-export it as PDF and try again.");
  }
  if (kind === "docx" && !(startsWith(0x50, 0x4b, 0x03, 0x04) || startsWith(0x50, 0x4b, 0x05, 0x06) || startsWith(0x50, 0x4b, 0x07, 0x08))) {
    throw new ParseError("corrupt", "The file does not look like a DOCX archive. Re-save it as DOCX and try again.");
  }
  if (kind === "docx") validateDocxArchive(bytes);
  if (kind === "txt") {
    const controlBytes = bytes.filter((byte) => (byte < 0x20 && ![0x09, 0x0a, 0x0c, 0x0d].includes(byte)) || byte === 0x7f).length;
    if (controlBytes / Math.max(bytes.length, 1) > 0.01 || bytes.includes(0)) {
      throw new ParseError("corrupt", "That file contains binary data, not plain text. Upload the original PDF or DOCX instead.");
    }
  }

  const warnings: string[] = [];
  let raw = "";
  let pages: number | null = null;

  if (kind === "pdf") {
    try {
      const { extractText } = await import("unpdf");
      const result = await extractText(new Uint8Array(input.buffer), { mergePages: true });
      raw = result.text;
      pages = result.totalPages;
    } catch (error) {
      throw new ParseError(
        "corrupt",
        `We could not read that PDF (${error instanceof Error ? error.message : "unknown error"}). It may be encrypted or damaged.`,
      );
    }
  } else if (kind === "docx") {
    try {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer: Buffer.from(input.buffer) });
      raw = result.value;
      if (result.messages.length > 0) {
        warnings.push(
          `Word reported ${result.messages.length} formatting note${result.messages.length === 1 ? "" : "s"} while reading the file; the text itself came through.`,
        );
      }
    } catch (error) {
      throw new ParseError(
        "corrupt",
        `We could not read that Word file (${error instanceof Error ? error.message : "unknown error"}). Re-save it as .docx and try again.`,
      );
    }
  } else {
    const decoder = new TextDecoder("utf-8", { fatal: false });
    raw = decoder.decode(input.buffer);
    const replacementCount = (raw.match(/\uFFFD/g) ?? []).length;
    if (replacementCount > 0 && replacementCount / Math.max(raw.length, 1) > 0.01) {
      throw new ParseError(
        "corrupt",
        "That file is not plain UTF-8 text. If it is a Word or PDF file, upload it with its real extension.",
      );
    }
  }

  const text = normaliseWhitespace(raw).slice(0, MAX_CHARS);
  if (countUsefulChars(text) < MIN_USEFUL_CHARS) {
    const scanned = kind === "pdf";
    throw new ParseError(
      "empty",
      scanned
        ? "That PDF has almost no selectable text, which usually means it is a scan or an image export. Re-export it from Word or Google Docs as a text PDF, or upload the DOCX."
        : "We could not find any readable text in that file.",
    );
  }
  if (raw.length > MAX_CHARS) {
    warnings.push("The file was long, so we analysed the first 200,000 characters.");
  }

  return { text, kind, pages, warnings };
}
