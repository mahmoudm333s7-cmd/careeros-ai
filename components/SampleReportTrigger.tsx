"use client";

export default function SampleReportTrigger() {
  return (
    <a
      className="btn-link"
      href="#tool"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("careeros:sample"));
      }}
    >
      See a sample report
    </a>
  );
}
