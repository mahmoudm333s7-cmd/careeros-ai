# CareerOS product roadmap

## Ready in this branch

- English and Arabic home pages, privacy pages, and six translated CV guides.
- Correct canonical host, `og:url`, generated `robots.txt` and `sitemap.xml`, and page-level `hreflang`.
- Explicit opt-in before sending CV text to the AI endpoint. Local scoring still runs when consent is declined or AI review is unavailable.
- No app-level daily or request-count cap, per the owner's instruction. The Gemini provider's own quota and billing rules still apply.
- Upload signature checks, a 4 MB input bound compatible with Vercel's default request-body limit, a 25 MB DOCX expansion bound, and no deliberate file/report persistence.
- SoftwareApplication, FAQPage, and Article structured data.
- Existing PDF and Markdown report export.

## Next after a real deployment

1. Confirm Gemini provider configuration and publish the privacy policy with the correct provider setup.
2. Connect Search Console and Bing Webmaster Tools, submit the sitemap, then review their crawl and indexing reports.
3. Run PageSpeed Insights for mobile and desktop and fix measured bottlenecks.
4. Collect feedback from real users. Publish before/after examples or success stories only with permission and without inventing outcomes.
5. Add the verified demo link to the owner's GitHub profile and publish the prepared launch post where the owner participates.

## Later product work

- Multiple job-description comparisons.
- Optional user-controlled saved reports and edit history, with explicit retention and deletion controls.
- AI-assisted rewrites with fact checks and user approval before applying changes.
- OCR for scanned PDFs, after choosing a provider and documenting its data handling.
- ATS-friendly templates and more languages.
- Public role benchmark pages, each with a review date and sources.
- A pricing page only if the product becomes paid.

## Decisions still required by the owner

- Google Search Console and Bing account verification, which requires access to the site owner’s search/DNS accounts.
- Whether to attach Cloud Billing and enable paid Gemini API requests. The current code blocks the unpaid Gemini route for CV review by default.
- Whether and where to publish the prepared launch post. No LinkedIn or community post is sent by this code change.
