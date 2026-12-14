/**
 * Best-effort removal of identifying details from CV text before any of it is
 * sent to a third-party model.
 *
 * This is best-effort pattern matching, not anonymisation. It recognises common
 * English and Arabic name/address labels, standalone name lines near the top,
 * emails, links and phone numbers written with common numeral systems. It cannot
 * remove a uniquely identifying employer, university, project or publication.
 * The UI says plainly that the remaining text still goes to Google.
 */

export interface RedactionReport {
  name: number;
  email: number;
  phone: number;
  link: number;
  address: number;
  contactBlock: number;
  total: number;
}

export interface RedactionResult {
  text: string;
  report: RedactionReport;
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const LINK_RE =
  /\b(?:https?:\/\/|www\.)[^\s,;)]+|\b(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|orcid\.org)\/[^\s,;)]*/gi;
const PHONE_RE = /(?:\+\p{Nd}[\p{Nd}\s().-]{7,}\p{Nd})|(?:[0٠۰]\p{Nd}[\p{Nd}\s().-]{6,}\p{Nd})/gu;
const STREET_RE =
  /\b\d{1,5}\s+[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){0,3}\s+(?:street|st\.?|road|rd\.?|avenue|ave\.?|lane|ln\.?|drive|dr\.?|boulevard|blvd\.?|court|ct\.?|way|place|pl\.?)\b/gi;
const NAME_LINE_RE = /^[A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+){1,3}$/;
const ARABIC_NAME_LINE_RE = /^[\p{Script=Arabic}][\p{Script=Arabic}\p{M}'’.-]+(?:\s+[\p{Script=Arabic}][\p{Script=Arabic}\p{M}'’.-]+){1,3}$/u;
const LABELLED_NAME_RE = /^\s*(?:name|full name|الاسم(?:\s+الكامل)?|اسمي)\s*[:：\-–—]\s*.+$/iu;
const LABELLED_ADDRESS_RE = /^\s*(?:home\s+address|address|location|العنوان|عنوان(?:\s+السكن|\s+الإقامة)?|الموقع)\s*[:：\-–—]\s*.+$/iu;

function countMatches(text: string, re: RegExp): number {
  const matches = text.match(re);
  return matches ? matches.length : 0;
}

export function redactCV(input: string): RedactionResult {
  const report: RedactionReport = {
    name: 0,
    email: 0,
    phone: 0,
    link: 0,
    address: 0,
    contactBlock: 0,
    total: 0,
  };

  let text = input;

  report.email = countMatches(text, EMAIL_RE);
  text = text.replace(EMAIL_RE, "[EMAIL]");

  report.link = countMatches(text, LINK_RE);
  text = text.replace(LINK_RE, "[LINK]");

  report.phone = countMatches(text, PHONE_RE);
  text = text.replace(PHONE_RE, "[PHONE]");

  report.address = countMatches(text, STREET_RE);
  text = text.replace(STREET_RE, "[ADDRESS]");

  const lines = text.split("\n");
  let nameDone = false;
  let headerLines = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;

    if (LABELLED_ADDRESS_RE.test(line) && !/\[ADDRESS\]/.test(line)) {
      lines[i] = raw.replace(/([:：\-–—]).*$/, "$1 [ADDRESS]");
      report.address += 1;
      continue;
    }

    if (!nameDone) {
      if (LABELLED_NAME_RE.test(line)) {
        lines[i] = raw.replace(/([:：\-–—]).*$/, "$1 [NAME]");
        report.name += 1;
        nameDone = true;
        continue;
      }
      const contactOnly = /\[(?:EMAIL|PHONE|LINK|ADDRESS)\]/.test(line) &&
        line.replace(/\[(?:EMAIL|PHONE|LINK|ADDRESS)\]/g, "").replace(/[|·•,;:\-\s]/g, "").length === 0;
      if (
        headerLines < 2 &&
        (NAME_LINE_RE.test(line) || ARABIC_NAME_LINE_RE.test(line)) &&
        !/\p{N}/u.test(line)
      ) {
        lines[i] = "[NAME]";
        report.name += 1;
        nameDone = true;
        continue;
      }
      if (!contactOnly) headerLines += 1;
    }

    // A line that was nothing but contact details now holds only placeholders.
    const stripped = line.replace(/\[(EMAIL|PHONE|LINK|ADDRESS)\]/g, "").replace(/[|·•,;:\-\s]/g, "");
    const hadPlaceholder = /\[(EMAIL|PHONE|LINK|ADDRESS)\]/.test(line);
    if (hadPlaceholder && stripped.length === 0) {
      lines[i] = "[CONTACT]";
      report.contactBlock += 1;
    }
  }

  text = lines.join("\n");
  report.total =
    report.name + report.email + report.phone + report.link + report.address + report.contactBlock;

  return { text, report };
}

export function describeRedaction(report: RedactionReport, lang: "en" | "ar" = "en"): string {
  if (lang === "ar") {
    if (report.total === 0) return "لم توجد بيانات تعريفية تُحذف.";
    const arabic: string[] = [];
    if (report.name) arabic.push("اسمك");
    if (report.email) arabic.push("البريد الإلكتروني");
    if (report.phone) arabic.push("رقم الهاتف");
    if (report.link) arabic.push("روابط الملف الشخصي");
    if (report.address) arabic.push("عنوان الشارع");
    if (report.contactBlock) arabic.push("سطر التواصل");
    return `حُذف قبل الإرسال: ${arabic.join("، و")}.`;
  }
  if (report.total === 0) return "No identifying details were found to remove.";
  const parts: string[] = [];
  if (report.name) parts.push("your name");
  if (report.email) parts.push("email");
  if (report.phone) parts.push("phone number");
  if (report.link) parts.push("profile links");
  if (report.address) parts.push("street address");
  if (report.contactBlock) parts.push("the contact line");
  return `Removed before sending: ${parts.join(", ")}.`;
}
