import { ImageResponse } from "next/og";
import { SAMPLE } from "@/lib/sample";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "CareerOS: a CV under the scanner, with the weak lines highlighted";

/** Built from the same sample data and colours as the page. No external assets. */
export default function OpengraphImage() {
  const lines: { text: string; tone: string }[] = [
    { text: "Responsible for data analysis tasks", tone: "#FB7185" },
    { text: "Worked with databases", tone: "#F5B942" },
    { text: "Cut report time by 40% with a Python script", tone: "#10B981" },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0C171D",
          padding: 64,
          gap: 56,
          alignItems: "center",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: "#14B8A6",
                color: "#04201D",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 20,
                fontWeight: 700,
              }}
            >
              CO
            </div>
            <div style={{ color: "#E7EFEE", fontSize: 26, fontWeight: 600 }}>CareerOS</div>
          </div>
          <div style={{ color: "#E7EFEE", fontSize: 56, lineHeight: 1.08, fontWeight: 700 }}>
            Find out why your CV gets filtered before a person reads it.
          </div>
          <div style={{ color: "#93A8AD", fontSize: 26, lineHeight: 1.4 }}>
            ATS-style scoring, the exact lines that lose interviews, and the gaps to close.
          </div>
          <div style={{ color: "#2DD4BF", fontSize: 22 }}>Free, no account needed.</div>
        </div>

        <div
          style={{
            width: 420,
            display: "flex",
            flexDirection: "column",
            background: "#F4F7F6",
            borderRadius: 6,
            padding: 28,
            gap: 14,
            boxShadow: "0 30px 80px rgba(0,0,0,.45)",
          }}
        >
          <div style={{ color: "#55656B", fontSize: 16, letterSpacing: 1 }}>SAMPLE</div>
          <div style={{ color: "#1B2A31", fontSize: 22, fontWeight: 700 }}>Alex Doe · Data Analyst</div>
          {lines.map((line) => (
            <div
              key={line.text}
              style={{
                display: "flex",
                color: "#1B2A31",
                fontSize: 17,
                lineHeight: 1.35,
                background: `${line.tone}55`,
                borderRadius: 3,
                padding: "2px 4px",
              }}
            >
              {line.text}
            </div>
          ))}
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            {SAMPLE.missingKeywords.map((term) => (
              <div
                key={term}
                style={{
                  display: "flex",
                  color: "#9d2b3a",
                  border: "1px dashed #FB7185",
                  borderRadius: 999,
                  padding: "2px 10px",
                  fontSize: 15,
                }}
              >
                {term}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", color: "#1B2A31", fontSize: 18, fontWeight: 700, marginTop: 4 }}>
            {SAMPLE.score}/100 · {SAMPLE.opportunities} opportunities found
          </div>
        </div>
      </div>
    ),
    size,
  );
}
