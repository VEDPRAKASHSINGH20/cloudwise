"use client";

import { FileDown } from "lucide-react";

// Opens the browser print dialog. Choose "Save as PDF" as the destination.
// The sidebar and buttons are hidden by print styles, so the PDF contains only the report.
export default function PdfExportButton() {
  return (
    <button className="btn-secondary" onClick={() => window.print()}>
      <FileDown size={16} /> Export PDF
    </button>
  );
}
