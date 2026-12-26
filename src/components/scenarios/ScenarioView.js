import StatCard from "../common/StatCard.js";
import TrafficChart from "../charts/TrafficChart.js";
import RecommendationSection from "../recommendations/RecommendationSection.js";
import CostSection from "../costs/CostSection.js";
import SimulatorSection from "../simulator/SimulatorSection.js";
import { formatRupees, getSummary } from "../../lib/format.js";

// Complete read-only view of one scenario (used by /scenario/[id]).
export default function ScenarioView({ data }) {
  const { workload } = data;
  const summary = getSummary(data);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Users" value={workload.users.toLocaleString("en-IN")} hint={`${workload.storageGb} GB storage, ${workload.dataOutGb} GB out`} />
        <StatCard label="Lowest monthly cost" value={formatRupees(summary.cheapestMonthlyTotal)} hint={summary.cheapestOption} />
        <StatCard label="SLA breach hours" value={summary.slaBreachHours.length} tone={summary.slaBreachHours.length ? "bad" : "good"} />
        <StatCard label="Saved by scaling" value={formatRupees(summary.estimatedMonthlySavings)} tone="good" hint="per month" />
      </div>

      <div className="panel">
        <h2 className="mb-2 text-base font-semibold">Traffic pattern</h2>
        <TrafficChart values={workload.trafficCurve} />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold">Recommendation</h2>
        <RecommendationSection data={data} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Cost analysis</h2>
        <CostSection data={data} />
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Auto-scaling simulation</h2>
        <SimulatorSection data={data} />
      </div>
    </div>
  );
}
