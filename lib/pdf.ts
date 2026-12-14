/**
 * A real PDF file, built in the browser from the report that is already on the
 * page. Nothing is uploaded, nothing is stored, and no print dialog is involved:
 * the user gets a .pdf download.
 *
 * The report is rendered off-screen with the print stylesheet applied, captured
 * with the browser's own layout engine (so Arabic shaping and the fonts are
 * exactly what the page shows), and cut into A4 pages at element boundaries so
 * a card is not sliced through the middle of a line of text.
 */

const PAGE_W_MM = 210;
const PAGE_H_MM = 297;
const MARGIN_MM = 12;

function safeBreaks(root: HTMLElement): number[] {
  const base = root.getBoundingClientRect().top;
  const nodes = root.querySelectorAll<HTMLElement>(
    ".report-card, .finding, .course-row, .kw-group, .bar-row, .disclosure, .paper, .report-head, h2, h3, p",
  );
  const points = new Set<number>([0, root.scrollHeight]);
  nodes.forEach((node) => {
    const box = node.getBoundingClientRect();
    points.add(Math.round(box.bottom - base));
  });
  return [...points].sort((a, b) => a - b);
}

export async function downloadReportPdf(node: HTMLElement, fileName: string): Promise<void> {
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);

  const holder = document.createElement("div");
  holder.className = "pdf-doc";
  holder.setAttribute("aria-hidden", "true");
  const clone = node.cloneNode(true) as HTMLElement;
  holder.appendChild(clone);
  document.body.appendChild(holder);

  try {
    const width = clone.scrollWidth;
    const canvas = await toCanvas(clone, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
      width,
      height: clone.scrollHeight,
      style: { margin: "0", maxWidth: "none" },
    });

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    const contentW = PAGE_W_MM - MARGIN_MM * 2;
    const contentH = PAGE_H_MM - MARGIN_MM * 2;
    const pxPerMm = canvas.width / contentW;
    const pageHeightPx = Math.floor(contentH * pxPerMm);
    const breaks = safeBreaks(clone);
    const scale = canvas.width / width;

    let start = 0;
    let page = 0;
    while (start < canvas.height - 2) {
      const wanted = start + pageHeightPx;
      const candidates = breaks
        .map((point) => Math.round(point * scale))
        .filter((point) => point > start + pageHeightPx * 0.35);
      const fits = candidates.filter((point) => point <= wanted);
      const cut =
        wanted >= canvas.height
          ? canvas.height
          : (fits.length ? fits[fits.length - 1] : Math.min(wanted, canvas.height));
      const sliceHeight = Math.max(1, cut - start);

      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = sliceHeight;
      const context = slice.getContext("2d");
      if (!context) throw new Error("canvas unavailable");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, slice.width, slice.height);
      context.drawImage(canvas, 0, start, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);

      if (page > 0) pdf.addPage();
      pdf.addImage(
        slice.toDataURL("image/jpeg", 0.92),
        "JPEG",
        MARGIN_MM,
        MARGIN_MM,
        contentW,
        sliceHeight / pxPerMm,
        undefined,
        "FAST",
      );

      start += sliceHeight;
      page += 1;
      if (page > 40) break;
    }

    pdf.save(fileName);
  } finally {
    holder.remove();
  }
}
