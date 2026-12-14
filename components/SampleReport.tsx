"use client";

import { useMemo } from "react";
import Report from "./Report";
import { SAMPLE, SAMPLE_CV, SAMPLE_JOB } from "@/lib/sample";
import { scoreLocally } from "@/lib/score";

/**
 * The same report components, fed with the fictional fixture. No request is
 * made, so this never counts toward the daily limit and no CV leaves the page.
 */
export default function SampleReport({ onClose }: { onClose: () => void }) {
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
        rateLimit={null}
        jobTitle={SAMPLE.jobTitle}
        jobDescription={SAMPLE_JOB}
        roleId={null}
        onReset={onClose}
        sample
      />
    </div>
  );
}
