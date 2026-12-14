"use client";

import { useMemo } from "react";
import Report from "./Report";
import { SAMPLE, SAMPLE_CV, SAMPLE_JOB } from "@/lib/sample";
import { scoreLocally } from "@/lib/score";
import type { Locale } from "@/lib/i18n";

/**
 * The same report components, fed with the fictional fixture. No request is
 * made, so no CV leaves the page and no Gemini quota is used.
 */
export default function SampleReport({ onClose, locale = "en" }: { onClose: () => void; locale?: Locale }) {
  const local = useMemo(
    () => scoreLocally({ cvText: SAMPLE_CV, jobTitle: SAMPLE.jobTitle, jobText: SAMPLE_JOB, roleId: null }),
    [],
  );

  return (
    <div className="sample-report">
      <Report
        cvText={SAMPLE_CV}
        onEdit={() => undefined}
        local={local}
        ai={null}
        aiError={null}
        aiPending={false}
        meta={{ fileName: "alex-doe-sample.pdf", kind: "pdf", pages: 1, warnings: [] }}
        jobTitle={SAMPLE.jobTitle}
        jobDescription={SAMPLE_JOB}
        roleId={null}
        onReset={onClose}
        initialReviewLanguage={locale}
        sample
      />
    </div>
  );
}
