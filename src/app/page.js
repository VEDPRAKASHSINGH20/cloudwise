"use client";

import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import PageHeader from "../components/common/PageHeader.js";
import RequireEstimate from "../components/common/RequireEstimate.js";
import StatCard from "../components/common/StatCard.js";
import TrafficChart from "../components/charts/TrafficChart.js";
import SaveScenarioForm from "../components/scenarios/SaveScenarioForm.js";
import { averageOf, formatRupees, getSummary } from "../lib/format.js";

function DashboardContent({ estimate }) {
  const summary = getSummary(estimate);
  const { workload, recommendation } = estimate;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Service model" value={recommendation.serviceModel} hint={`${recommendation.deploymentModel} deployment`} />
        <StatCard label="Lowest monthly cost" value={formatRupees(summary.cheapestMonthlyTotal)} hint={summary.cheapestOption} tone="good" />
        <StatCard label="SLA breach hours" value={summary.slaBreachHours.length} tone={summary.slaBreachHours.length ? "bad" : "good"}
          hint="caused by the scale-up delay" />
        <StatCard label="Saved by scaling" value={formatRupees(summary.estimatedMonthlySavings)} tone="good"
          hint={`${summary.overProvisioningWastePercent}% waste if fixed for peak`} />
      </div>

      <div className="panel">
        <h2 className="text-base font-semibold">{workload.name}: daily traffic</h2>
        <p className="mb-2 text-sm text-slate-600">
          {workload.users.toLocaleString("en-IN")} users, peak {Math.max(...workload.trafficCurve)} req/s, average {averageOf(workload.trafficCurve).toFixed(1)} req/s.
        </p>
        <TrafficChart values={workload.trafficCurve} />
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link className="btn-secondary" href="/recommendations">Recommendations</Link>
        <Link className="btn-secondary" href="/costs">Cost analysis</Link>
        <Link className="btn-secondary" href="/simulator">Auto scaling simulator</Link>
        <Link className="btn-secondary" href="/report">PDF report</Link>
      </div>

      <SaveScenarioForm defaultName={workload.name} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="A summary of your current workload estimate.">
        <Link href="/workload" className="btn-primary"><FilePlus2 size={16} /> New workload</Link>
      </PageHeader>
      <RequireEstimate>{(estimate) => <DashboardContent estimate={estimate} />}</RequireEstimate>
    </>
  );
}
