"use client";

export default function SampleReportTrigger({ label = "See a sample report" }: { label?: string }) {
  return (
    <a
      className="btn-link"
      href="#tool"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("careeros:sample"));
      }}
    >
      {label}
    </a>
  );
}
