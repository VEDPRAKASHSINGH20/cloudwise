"use client";

import PageHeader from "../../components/common/PageHeader.js";
import RequireEstimate from "../../components/common/RequireEstimate.js";
import CostSection from "../../components/costs/CostSection.js";

export default function CostsPage() {
  return (
    <>
      <PageHeader title="Cost Analysis" description="Monthly cost (30 days = 720 hours) of five options using the ABES Cloud rate card. All costs are simulated." />
      <RequireEstimate>{(estimate) => <CostSection data={estimate} />}</RequireEstimate>
    </>
  );
}
