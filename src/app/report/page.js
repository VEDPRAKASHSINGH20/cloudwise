"use client";

import PageHeader from "../../components/common/PageHeader.js";
import RequireEstimate from "../../components/common/RequireEstimate.js";
import PdfExportButton from "../../components/scenarios/PdfExportButton.js";
import ReportView from "../../components/scenarios/ReportView.js";

// Report for the CURRENT estimate. Use Export PDF, then "Save as PDF".
export default function ReportPage() {
  return (
    <RequireEstimate>
      {(estimate) => (
        <>
          <PageHeader title="Scenario Report" description="A printable summary of your current estimate.">
            <PdfExportButton />
          </PageHeader>
          <ReportView data={estimate} title={estimate.workload.name} />
        </>
      )}
    </RequireEstimate>
  );
}
