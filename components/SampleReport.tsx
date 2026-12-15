"use client";

import { useMemo } from "react";
import Report from "./Report";
import { SAMPLE, SAMPLE_AR, SAMPLE_CV, SAMPLE_CV_AR, SAMPLE_JOB, SAMPLE_JOB_AR } from "@/lib/sample";
import { scoreLocally } from "@/lib/score";
import type { Locale } from "@/lib/i18n";

/**
 * The same report components, fed with the fictional fixture. No request is
 * made, so no CV leaves the page and no Gemini quota is used.
 */
export default function SampleReport({ onClose, locale = "en" }: { onClose: () => void; locale?: Locale }) {
  const sample = locale === "ar" ? SAMPLE_AR : SAMPLE;
  const cvText = locale === "ar" ? SAMPLE_CV_AR : SAMPLE_CV;
  const jobText = locale === "ar" ? SAMPLE_JOB_AR : SAMPLE_JOB;
  const local = useMemo(
    () => scoreLocally({ cvText, jobTitle: sample.jobTitle, jobText, roleId: "data-analyst" }),
    [cvText, jobText, sample.jobTitle],
  );

  return (
    <div className="sample-report">
      <Report
        cvText={cvText}
        onEdit={() => undefined}
        local={local}
        ai={null}
        aiError={null}
        aiPending={false}
        meta={{ fileName: locale === "ar" ? "adam-adel-sample.pdf" : "alex-doe-sample.pdf", kind: "pdf", pages: 1, warnings: [] }}
        jobTitle={sample.jobTitle}
        jobDescription={jobText}
        roleId="data-analyst"
        onReset={onClose}
        initialReviewLanguage={locale}
        sample
      />
    </div>
  );
}
