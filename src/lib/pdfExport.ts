export interface PdfExportProgress {
  currentPage: number;
  totalPages: number;
  percent: number;
}

export function buildPdfFileName(examTitle: string): string {
  const cleaned = examTitle
    .replace(/admit\s*card\s*[-–—:]?\s*/i, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return cleaned ? `Admit_Cards_${cleaned}.pdf` : "Admit_Cards.pdf";
}

export async function exportPagesToPdf(
  pageElements: HTMLElement[],
  examTitle: string,
  onProgress?: (progress: PdfExportProgress) => void
): Promise<void> {
  if (pageElements.length === 0) return;

  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas"),
    import("jspdf"),
  ]);

  // A4 portrait dimensions in millimeters
  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 0; // Page elements already include exact 8mm print padding

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const totalPages = pageElements.length;

  for (let i = 0; i < totalPages; i++) {
    const el = pageElements[i];

    onProgress?.({
      currentPage: i + 1,
      totalPages,
      percent: Math.round((i / totalPages) * 100),
    });

    // Yield briefly to keep UI progress bar responsive on large batches
    await new Promise((resolve) => setTimeout(resolve, 16));

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: "#ffffff",
      logging: false,
      width: el.scrollWidth,
      height: el.scrollHeight,
      windowWidth: el.scrollWidth,
      windowHeight: el.scrollHeight,
      onclone: (clonedDoc) => {
        // Compensate for html2canvas v1.4.1 text baseline shift inside bordered table cells and badges
        const fixStyle = clonedDoc.createElement("style");
        fixStyle.textContent = `
          img { display: inline-block !important; }
          .a4-page table.timetable-table td,
          .a4-page table.timetable-table th {
            vertical-align: middle !important;
            padding-top: 1px !important;
            padding-bottom: 5px !important;
          }
          .a4-page [data-pdf-address="true"] {
            padding-bottom: 4px !important;
            line-height: 1.4 !important;
          }
          .a4-page [data-pdf-badge="true"] {
            margin-top: 2px !important;
            padding-top: 1px !important;
            padding-bottom: 5px !important;
          }
          .a4-page [data-pdf-sign-label="true"] {
            padding-top: 0px !important;
            padding-bottom: 4px !important;
          }
        `;
        clonedDoc.head.appendChild(fixStyle);

        const clonedTarget = clonedDoc.querySelector<HTMLElement>(
          `[data-pdf-page-index="${i}"]`
        );
        if (clonedTarget) {
          // Ensure off-screen preview sheets render at origin inside html2canvas clone
          const parentWrapper = clonedTarget.parentElement;
          if (parentWrapper) {
            parentWrapper.classList.remove("preview-sheet-offscreen");
            parentWrapper.style.position = "static";
            parentWrapper.style.left = "auto";
            parentWrapper.style.top = "auto";
          }
          clonedTarget.style.boxShadow = "none";
          clonedTarget.style.margin = "0";
          clonedTarget.style.borderRadius = "0";
          clonedTarget.style.border = "none";
          clonedTarget.style.width = "210mm";
          clonedTarget.style.minHeight = "297mm";
          clonedTarget.style.padding = "7mm 8mm";
        }
      },
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.94);

    if (i > 0) {
      pdf.addPage("a4", "portrait");
    }

    const availableWidth = pageWidthMm - marginMm * 2;
    const availableHeight = pageHeightMm - marginMm * 2;
    const imgRatio = canvas.width / canvas.height;
    let renderWidth = availableWidth;
    let renderHeight = renderWidth / imgRatio;

    if (renderHeight > availableHeight) {
      renderHeight = availableHeight;
      renderWidth = renderHeight * imgRatio;
    }

    const offsetX = marginMm + (availableWidth - renderWidth) / 2;
    const offsetY = marginMm;

    pdf.addImage(imgData, "JPEG", offsetX, offsetY, renderWidth, renderHeight, undefined, "FAST");

    onProgress?.({
      currentPage: i + 1,
      totalPages,
      percent: Math.round(((i + 1) / totalPages) * 100),
    });
  }

  pdf.save(buildPdfFileName(examTitle));
}
