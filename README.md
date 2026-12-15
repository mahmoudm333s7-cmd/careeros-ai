# CareerOS

Upload a CV and a job description. CareerOS reads both, scores the CV the way an applicant
tracking system and a busy recruiter would, shows the gaps that cost interviews, rewrites weak
lines, and points at free and paid courses that close those gaps.

**Live demo:** https://careeros-cv.vercel.app/
The deterministic score is free and needs no account. The optional Gemini review runs only when
the owner has confirmed a paid Gemini API project; the unpaid API route is disabled for CV data.

![CareerOS landing page](docs/screenshot-landing.png)

Design: a dark desk with the CV as the only lit thing in it, a teal beam passing over the paper, and
the lines that lose interviews highlighted. Teal is interactive, emerald is good, amber is middle,
coral is a problem, and every state also carries an icon so colour is never the only signal.

## What it actually does

0. **Gets consent before sending text to Google.** The written Gemini review is optional. After a
   separate opt-in, `lib/redact.ts` uses best-effort patterns for
   recognizable English and Arabic name lines and labels, email, phone numbers, profile links and
   common or labeled addresses. The report lists what matched. This is pattern matching, not
   anonymisation, and the Privacy section says so.
1. **Reads the CV properly.** PDF text is extracted page by page with `unpdf` (a serverless build of
   PDF.js), DOCX through `mammoth`, TXT decoded as UTF-8. There is no byte-to-string decoding of
   binary files anywhere. A scanned or image-only PDF is refused with a message that says so, rather
   than analysed as garbage.
2. **Measures the document.** Sections, contact details, date ranges, bullet count, how many bullets
   carry a number, how many open with a strong verb, word count, words per bullet, and which skills
   from the posting and the role benchmark appear in the text. All of that is counted in code, so the
   same CV always produces the same numbers.
3. **Asks the model for the parts that need judgement.** Only after explicit opt-in and only through
   an owner-confirmed paid API project, one Gemini call with a JSON response schema
   returns a two-sentence summary, strengths, gaps, and rewrites of specific lines. Every item carries
   a confidence and a one-line reason.
4. **Checks the model before showing it.** Each suggested rewrite must quote a line that really exists
   in the extracted CV text; if it does not, it is dropped and the report says how many were dropped.
   Each suggested keyword must really appear in the job description. Nothing the model makes up
   survives to the screen.
5. **Matches courses to the gaps**, not to the whole CV, and labels each one free or paid with its
   published price band.

## Two requests, on purpose

`POST /api/analyze` reads the file; there is no per-visitor daily analysis cap. No model is involved,
so it answers in about 300ms. The browser then scores the text itself with the same pure functions
(`lib/score.ts`), which is why the score appears almost immediately.

`POST /api/explain` does the model call afterwards, on the redacted text.

That split is not an optimisation. If Gemini is rate-limited, out of quota or down, the score,
keyword analysis, benchmark comparison, missing-skill list and courses are all still there, and the
report says why the written review is missing. It also lets a line be edited in the report and
re-scored in the browser with no network call at all.

## Every diagnosis comes with a fix

Nothing in the report is a bare diagnosis:

- A flagged CV line gets a rewrite. If Gemini rewrote it, that is shown as AI. If not, `lib/suggest.ts`
  produces a rule-based rewrite from the line's own words, labelled Counted, with an explicit `[N]`
  placeholder where a number is missing instead of an invented figure.
- Every subscore carries a "Do this" line built from its own deductions: which skills to add, which
  section is missing, how many bullets need a number, what to fix first.
- Every gap must include a fix ("what to add and where") in the Gemini response schema. A gap without
  one is dropped before it reaches the screen.
- Every missing skill says what the skill is in plain language, why this role wants it, and what to do
  about it. 102 of the 122 lexicon terms carry that explanation.

## The score, in plain language

The overall ATS score is a weighted average of five subscores. Every subscore is computed from
measurements, not from the model's opinion, and every subscore prints the numbers behind it.

| Subscore | Weight | How it is computed |
| --- | --- | --- |
| Keyword match | 30% | Weighted coverage of the terms this job asks for. A core skill for the role counts 3, a secondary skill 2, a term that only appears in this posting 1. |
| Section completeness | 20% | Experience 35, education 20, skills 30, summary 15. A CV missing a section loses that section's weight. |
| Quantified achievements | 20% | 65% of the score is the share of bullets carrying a number (target 45%), 35% is the share opening with an action verb (target 60%). |
| Formatting and parseability | 15% | Starts at 100 and loses points for real problems: no email (-12), no phone (-8), no LinkedIn/GitHub/portfolio link (-6), fewer than 5 bullets (-8), bullets over 40 words (-4 to -10), bullets averaging over 30 words (-6), no date ranges (-6), first-person voice (-5), sentences in ALL CAPS (-3). Section headings in caps are not penalised. |
| Length and density | 15% | 350-800 words is the sweet spot. Shorter than 120 words scores 20; over 1,500 scores 55. Dense bullets (average over 34 words) cost 5 more. |

Bands: 85+ strong match, 70-84 promising, 55-69 borderline, 40-54 weak, below 40 off target.

## The role benchmark

`data/roles.json` holds 13 roles. Each lists the skills that recur in public job postings for that
title (core and secondary), plus the phrases those postings use. It is compiled by hand from publicly
posted job descriptions, reviewed on the date shown in the app, and it contains **no CVs, no scraped
profiles, and nothing about any person**.

The role is chosen in this order: the visitor's explicit selection, then the job title, then the body
of the posting, then the closest role by skill overlap. When it has to guess, the report says so.

## Courses

`data/courses.json` holds 65 real courses from 30-odd providers: freeCodeCamp, MDN, Kaggle, fast.ai,
Hugging Face, Bioconductor, Galaxy Training, Coursera, Udacity, Frontend Masters, TryHackMe,
PortSwigger, Microsoft Learn and others. 53 are free, 12 are paid with their price band shown. Every
URL was checked by HTTP request when the file was last reviewed; the app prints that review date.

## Gemini quota, honestly

CareerOS does not impose a per-visitor daily analysis limit or request-count cap. Google's own
project quota and billing controls still apply. The written review is disabled unless
`GEMINI_PAID_SERVICE_CONFIRMED=true` is set after verifying that the API key belongs to a project with
active billing. The deterministic score, keyword analysis and course recommendations remain
available without Gemini.

## Privacy

CareerOS does not deliberately persist CV files or reports. The app does not log CV text; hosting
providers may process temporary request and security metadata. Text is sent to Google Gemini only
after opt-in and only when the paid review is enabled. Google's paid-service terms allow limited
prompt/response logs for safety and legal purposes, but not product improvement. See the site's
[Privacy Policy](https://careeros-cv.vercel.app/privacy) and Google's [Gemini API terms](https://ai.google.dev/gemini-api/terms).

## Running it locally

```bash
npm install
cp .env.example .env.local     # add a Gemini key only for a paid-billing project
npm run dev                    # http://localhost:3000
```

Environment:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio key for the selected project. |
| `GEMINI_PAID_SERVICE_CONFIRMED=true` | Required to enable AI CV review. Set only after confirming active Cloud Billing on the Gemini API project. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-flash-lite-latest`, falling back to `gemini-3.1-flash-lite` then `gemini-flash-latest`. Measured 2026-12-13 on this exact prompt: lite answered in 2.5s, full flash in 82s, which exceeds the 60s serverless limit. Pinned names get retired: `gemini-2.5-flash` already returns 404 "no longer available to new users". |
| `GEMINI_MODE=stub` | Development only. Runs the pipeline with a locally generated, clearly badged STUB analysis so the UI can be built without a key. Never set this in production. |

### Why the stub exists

The interface has to be buildable and testable before an API key exists. In stub mode the response
carries `aiMode: "stub"`, the API never pretends otherwise, and the UI shows a red STUB banner over
the report and over the form. Scores and keyword analysis stay real; only the written review is
synthetic, and it says so.

## Tests

```bash
npm test
npm run typecheck
npm run build
```

The suite covers the things that break silently:

- **Parsing** against real files in `tests/fixtures/` (a PDF and a DOCX generated from the same text
  by LibreOffice, plus a text PDF with no extractable text): PDF page extraction, DOCX extraction,
  TXT decoding, an empty file, a binary file named `.txt`, a corrupt PDF, and a legacy `.doc`.
- **Scoring**: weights sum to 100, the overall score equals the weighted average, a strong CV beats a
  weak one, a CV with no contact details scores lower on formatting, and the band thresholds.
- **Keywords**: `Next.js` matches, `R` matches only as a whole capitalised word, `go` does not match
  the verb, every "missing" term is genuinely absent and every "matched" term genuinely present.
- **The AI boundary**: a rewrite quoting a line that is not in the CV is dropped; a keyword that is
  not in the posting is dropped; confidence written as "high" is normalised; JSON wrapped in prose is
  recovered; an empty answer raises a readable error.
- **Redaction**: best-effort patterns remove recognizable names, emails, phone numbers, links and
  common or labeled addresses before the model call, and the content the analysis needs survives.
- **Rule-based suggestions** never invent a number, and never touch a line that already carries a
  number and a strong verb.
- **The Markdown export** and report generation.

## Deploying

The repo is set up for Vercel as a single project: the Next.js app and its API routes deploy together,
no separate server.

1. Vercel → **Add New… → Project → Import** `careeros-ai`.
2. Add `GEMINI_API_KEY` for the Gemini project. Set `GEMINI_PAID_SERVICE_CONFIRMED=true` only if its billing status is actually active; otherwise leave AI review paused.
3. Deploy. Every push to `main` redeploys from then on.

`/api/health` reports whether a key is configured, how many roles and courses are loaded, and when
they were reviewed, which is the quickest way to check a deployment.

## Not built yet

An Academic CV mode, multi-role comparison, report history, automatic CV rewrite, OCR, ATS templates,
and public role benchmark pages are not built yet. The sample CV is fictional and is translated for
Arabic. Reports can be downloaded as PDF or Markdown, and the written review can be requested in
Arabic. The report also shows the CV's physical lines, so a sentence that the PDF wrapped across two
lines appears on two lines.

## Limits worth repeating

- It cannot tell you whether a human will like you. It measures what a parser and a fast reader see.
- The benchmark is curated, not a live crawl of today's postings. A niche role falls back to the
  closest benchmark, and the report says so.
- Keyword matching is literal. "Built pipelines in Airflow" and a posting asking for "orchestration"
  is a match a human sees and a keyword pass may not.
- ATS behaviour differs by vendor. This scores properties most parsers share.
- The AI review requires an owner-confirmed paid Gemini project and can still be unavailable if
  Google rejects a request or the configured project has no usable quota. The local score remains.

## Structure

```
app/
  page.tsx              English landing page and tool
  ar/                   Arabic landing page, policy, and translated guides
  [slug]/page.tsx       English guide articles
  api/analyze/route.ts  validate and parse the file (no model)
  api/explain/route.ts  require opt-in, redact, then ask Gemini for the review
  api/health/route.ts   configuration and data freshness
components/
  Tool.tsx              upload, validation, the three loading steps, orchestration
  Report.tsx            score circle, bars, Fixes / Keywords / Courses tabs
  SamplePaper.tsx       the hero sheet with the beam and the one big animation
  ScoringBar.tsx        the 30/20/20/15/15 bar with per-segment explanation
lib/
  redact.ts             removes identifying details before the model call
  score.ts              the pure scoring pipeline the browser runs
  suggest.ts            rule-based line rewrites for flagged lines
  parse.ts              PDF/DOCX/TXT extraction with real errors
  facts.ts              measurable properties of a CV
  keywords.ts           lexicon matching and weighted coverage
  benchmark.ts          role selection and benchmark comparison
  scoring.ts            the five subscores and the overall score
  gemini.ts             the model call, schema, validation, retries
  stub.ts               the clearly-badged local stand-in
  courses.ts            gap to course matching
  report.ts             Markdown export
data/                   roles, skills lexicon, courses (all hand-curated)
tests/                  vitest suite and real fixture files
```

Built by [Mahmoud Khalaf-Allah](https://github.com/mahmoudm333s7-cmd).
