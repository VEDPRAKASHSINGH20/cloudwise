"use client";

import PageHeader from "../../components/common/PageHeader.js";
import RequireEstimate from "../../components/common/RequireEstimate.js";
import SimulatorSection from "../../components/simulator/SimulatorSection.js";

export default function SimulatorPage() {
  return (
    <>
      <PageHeader title="Auto Scaling Simulator" description="How many instances you need each hour, and what elastic scaling saves compared with fixed provisioning for the peak." />
      <RequireEstimate>{(estimate) => <SimulatorSection data={estimate} />}</RequireEstimate>
    </>
  );
}
