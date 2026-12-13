# CareerOS

Upload a CV and a job description. CareerOS reads both, scores the CV the way an applicant
tracking system and a busy recruiter would, shows the gaps that cost interviews, rewrites weak
lines, and points at free and paid courses that close those gaps.

Free, no sign-up, nothing stored. Built with Next.js on Vercel, with Google Gemini on its free tier
doing the judgement calls.

![CareerOS results page](docs/screenshot-results.png)

## What it actually does

1. **Reads the CV properly.** PDF text is extracted page by page with `unpdf` (a serverless build of
   PDF.js), DOCX through `mammoth`, TXT decoded as UTF-8. There is no byte-to-string decoding of
   binary files anywhere. A scanned or image-only PDF is refused with a message that says so, rather
   than analysed as garbage.
2. **Measures the document.** Sections, contact details, date ranges, bullet count, how many bullets
   carry a number, how many open with a strong verb, word count, words per bullet, and which skills
   from the posting and the role benchmark appear in the text. All of that is counted in code, so the
   same CV always produces the same numbers.
3. **Asks the model for the parts that need judgement.** One Gemini call, with a JSON response schema,
   returns a two-sentence summary, strengths, gaps, and rewrites of specific lines. Every item carries
   a confidence and a one-line reason.
4. **Checks the model before showing it.** Each suggested rewrite must quote a line that really exists
   in the extracted CV text; if it does not, it is dropped and the report says how many were dropped.
   Each suggested keyword must really appear in the job description. Nothing the model makes up
   survives to the screen.
5. **Matches courses to the gaps**, not to the whole CV, and labels each one free or paid with its
   published price band.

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

## Rate limit, honestly

Three analyses per visitor per day, to stop one free API key being drained by one visitor. The
counter is kept in two places: a per-IP counter in server memory, and a signed-count cookie in the
browser. The stricter of the two wins.

The honest limitation: on Vercel, server memory resets when a new instance starts, so the per-IP half
is best-effort. The cookie half is enforced by the server on every request but a visitor who clears
cookies gets a fresh allowance. Durable per-IP limiting needs a KV store; that is a deliberate
non-goal here, not an oversight.

## Privacy

The CV is parsed in memory for one request. It is not written to a database, a bucket or a log, and
the report lives only in the browser tab until it is closed. The extracted text and the job
description are sent to Google's Gemini API under Google's terms; that is the only third party
involved. No accounts, no email, no analytics.

## Running it locally

```bash
npm install
cp .env.example .env.local     # then paste your key
npm run dev                    # http://localhost:3000
```

Environment:

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio key. Without it the app refuses to analyse and says so on screen. |
| `GEMINI_MODEL` | Optional. Defaults to `gemini-flash-lite-latest`, falling back to `gemini-3.1-flash-lite` then `gemini-flash-latest`. Measured 2026-12-13 on this exact prompt: lite answered in 2.5s, full flash in 82s, which exceeds the 60s serverless limit. Pinned names get retired: `gemini-2.5-flash` already returns 404 "no longer available to new users". |
| `GEMINI_MODE=stub` | Development only. Runs the pipeline with a locally generated, clearly badged STUB analysis so the UI can be built without a key. Never set this in production. |

### Why the stub exists

The interface has to be buildable and testable before an API key exists. In stub mode the response
carries `aiMode: "stub"`, the API never pretends otherwise, and the UI shows a red STUB banner over
the report and over the form. Scores and keyword analysis stay real; only the written review is
synthetic, and it says so.

## Tests

```bash
npm test          # 62 tests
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
- **Rate limiting** and **the Markdown export**.

## Deploying

The repo is set up for Vercel as a single project: the Next.js app and its API routes deploy together,
no separate server.

1. Vercel → **Add New… → Project → Import** `careeros-ai`.
2. Add the environment variable `GEMINI_API_KEY` (Production, Preview and Development).
3. Deploy. Every push to `main` redeploys from then on.

`/api/health` reports whether a key is configured, how many roles and courses are loaded, and when
they were reviewed, which is the quickest way to check a deployment.

## Limits worth repeating

- It cannot tell you whether a human will like you. It measures what a parser and a fast reader see.
- The benchmark is curated, not a live crawl of today's postings. A niche role falls back to the
  closest benchmark, and the report says so.
- Keyword matching is literal. "Built pipelines in Airflow" and a posting asking for "orchestration"
  is a match a human sees and a keyword pass may not.
- ATS behaviour differs by vendor. This scores properties most parsers share.
- The AI writes the qualitative review on a free tier, so it can be rate-limited by Google at busy
  times; the app surfaces that as a plain message rather than an empty report.

## Structure

```
app/
  page.tsx              landing page and static explanation
  api/analyze/route.ts  the whole pipeline, one POST
  api/health/route.ts   configuration and data freshness
components/
  Analyzer.tsx          upload, validation, progress, error handling
  Results.tsx           scores, gaps, rewrites, courses, exports
lib/
  parse.ts              PDF/DOCX/TXT extraction with real errors
  facts.ts              measurable properties of a CV
  keywords.ts           lexicon matching and weighted coverage
  benchmark.ts          role selection and benchmark comparison
  scoring.ts            the five subscores and the overall score
  gemini.ts             the model call, schema, validation, retries
  stub.ts               the clearly-badged local stand-in
  courses.ts            gap to course matching
  ratelimit.ts          per-IP and cookie counters
  report.ts             Markdown export
data/                   roles, skills lexicon, courses (all hand-curated)
tests/                  vitest suite and real fixture files
```

Built by [Mahmoud Khalaf-Allah](https://github.com/mahmoudm333s7-cmd).
