"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import PageHeader from "../../components/common/PageHeader.js";
import { EmptyState, ErrorBanner, LoadingBlock } from "../../components/common/StateMessages.js";
import TrafficCompareChart from "../../components/charts/TrafficCompareChart.js";
import { averageOf, formatNumber, formatRupees, getSummary } from "../../lib/format.js";

function costOf(scenario, optionKey) {
  return scenario.costs.options.find((option) => option.key === optionKey).total;
}

// Each row says how to read one value from a scenario.
// better: "lower" or "higher" marks the winning cell green. Rows that differ get a yellow background.
const COMPARISON_ROWS = [
  { label: "Users", get: (s) => s.workload.users, format: formatNumber },
  { label: "Peak traffic (req/s)", get: (s) => Math.max(...s.workload.trafficCurve), format: formatNumber },
  { label: "Average traffic (req/s)", get: (s) => averageOf(s.workload.trafficCurve), format: formatNumber },
  { label: "Storage (GB)", get: (s) => s.workload.storageGb, format: formatNumber },
  { label: "Data transfer out (GB)", get: (s) => s.workload.dataOutGb, format: formatNumber },
  { label: "Service model", get: (s) => s.recommendation.serviceModel },
  { label: "Deployment model", get: (s) => s.recommendation.deploymentModel },
  { label: "IaaS on-demand / month", get: (s) => costOf(s, "iaas-on-demand"), format: formatRupees, better: "lower" },
  { label: "IaaS reserved / month", get: (s) => costOf(s, "iaas-reserved"), format: formatRupees, better: "lower" },
  { label: "PaaS / month", get: (s) => costOf(s, "paas"), format: formatRupees, better: "lower" },
  { label: "SaaS / month", get: (s) => costOf(s, "saas"), format: formatRupees, better: "lower" },
  { label: "On-premise / month", get: (s) => costOf(s, "on-premise"), format: formatRupees, better: "lower" },
  { label: "Lowest option", get: (s) => getSummary(s).cheapestOption },
  { label: "Lowest total / month", get: (s) => getSummary(s).cheapestMonthlyTotal, format: formatRupees, better: "lower" },
  { label: "IaaS VM size used", get: (s) => s.costs.options[0].details.vmLabel },
  { label: "Instances for fixed peak", get: (s) => s.scaling.fixedInstances, format: formatNumber },
  { label: "SLA breach hours", get: (s) => s.scaling.slaBreachCount, format: formatNumber, better: "lower" },
  { label: "Over-provisioning waste", get: (s) => s.scaling.overProvisioningWastePercent, format: (v) => `${v}%`, better: "lower" },
  { label: "Saved by scaling / month", get: (s) => s.scaling.monthlySavings, format: formatRupees, better: "higher" },
];

function ScenarioSelect({ label, value, onChange, scenarios }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <select className="field-input" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a scenario</option>
        {scenarios.map((scenario) => (
          <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
        ))}
      </select>
    </div>
  );
}

function ComparisonTable({ a, b }) {
  return (
    <div className="panel overflow-x-auto p-0">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th className="table-head">Measure</th>
            <th className="table-head">{a.name}</th>
            <th className="table-head">{b.name}</th>
          </tr>
        </thead>
        <tbody>
          {COMPARISON_ROWS.map((row) => {
            const valueA = row.get(a);
            const valueB = row.get(b);
            const differs = String(valueA) !== String(valueB);
            const format = row.format || ((value) => value);

            // Decide which side wins for rows where "better" is defined.
            let winner = null;
            if (differs && row.better === "lower") winner = valueA < valueB ? "a" : "b";
            if (differs && row.better === "higher") winner = valueA > valueB ? "a" : "b";
            const winnerClass = "bg-emerald-100 font-semibold text-emerald-900";

            return (
              <tr key={row.label} className={differs ? "bg-amber-50" : ""}>
                <td className="table-cell text-slate-600">{row.label}</td>
                <td className={`table-cell ${winner === "a" ? winnerClass : ""}`}>{format(valueA)}</td>
                <td className={`table-cell ${winner === "b" ? winnerClass : ""}`}>{format(valueB)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CompareContent() {
  const searchParams = useSearchParams();
  const [scenarioList, setScenarioList] = useState(null);
  const [idA, setIdA] = useState(searchParams.get("a") || "");
  const [idB, setIdB] = useState(searchParams.get("b") || "");
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [error, setError] = useState("");

  // Load the list for the drop-downs.
  useEffect(() => {
    fetch("/api/scenarios")
      .then((response) => response.json().then((data) => ({ response, data })))
      .then(({ response, data }) => (response.ok ? setScenarioList(data.scenarios) : setError(data.error)))
      .catch(() => setError("Could not reach the server. Check your connection and refresh."));
  }, []);

  // Load the full scenario whenever a selection changes.
  useEffect(() => {
    async function load(id, setter) {
      if (!id) return setter(null);
      try {
        const response = await fetch(`/api/scenarios/${id}`);
        const data = await response.json();
        if (!response.ok) {
          setError(data.error);
          return setter(null);
        }
        setError("");
        setter(data);
      } catch {
        setError("Could not load the scenario.");
      }
    }
    load(idA, setA);
    load(idB, setB);
  }, [idA, idB]);

  if (error && !scenarioList) return <ErrorBanner message={error} />;
  if (!scenarioList) return <LoadingBlock label="Loading scenarios..." />;
  if (scenarioList.length < 2) {
    return (
      <EmptyState title="Save at least two scenarios" message="Comparison needs two saved scenarios. Create and save another workload."
        actionHref="/workload" actionLabel="Create a workload" />
    );
  }

  return (
    <div className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <div className="panel grid gap-4 sm:grid-cols-2">
        <ScenarioSelect label="Scenario A" value={idA} onChange={setIdA} scenarios={scenarioList} />
        <ScenarioSelect label="Scenario B" value={idB} onChange={setIdB} scenarios={scenarioList} />
      </div>

      {a && b ? (
        <>
          <p className="text-sm text-slate-600">
            Yellow rows differ. Green cells show the better value (lower cost, fewer breaches, higher savings).
          </p>
          <ComparisonTable a={a} b={b} />
          <div className="panel">
            <h2 className="mb-2 text-base font-semibold">Traffic patterns</h2>
            <TrafficCompareChart nameA={a.name} curveA={a.workload.trafficCurve} nameB={b.name} curveB={b.workload.trafficCurve} />
          </div>
        </>
      ) : (
        <EmptyState title="Pick two scenarios" message="Choose Scenario A and Scenario B to see them side by side." />
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <>
      <PageHeader title="Compare Scenarios" description="Two saved scenarios side by side, with the differences highlighted." />
      <Suspense fallback={<LoadingBlock />}>
        <CompareContent />
      </Suspense>
    </>
  );
}
