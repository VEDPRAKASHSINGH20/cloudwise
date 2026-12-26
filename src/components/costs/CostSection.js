import { getSummary, formatRupees } from "../../lib/format.js";
import CostTable from "./CostTable.js";
import CostBarChart from "../charts/CostBarChart.js";
import BreakEvenChart from "../charts/BreakEvenChart.js";
import MixedPlanChart from "../charts/MixedPlanChart.js";

export default function CostSection({ data }) {
  const { costs } = data;
  const summary = getSummary(data);
  const { mixedPlan, breakEven } = costs;

  return (
    <section className="space-y-4">
      <CostTable options={costs.options} cheapestKey={costs.cheapestKey} recommendedLabel={summary.recommendedOption} />

      <div className="rounded-md border border-slate-200 bg-slate-100 p-3 text-sm text-slate-700">
        Lowest cost is <strong>{summary.cheapestOption}</strong> ({formatRupees(summary.cheapestMonthlyTotal)}), but cheapest is not always
        best. Your recommended model fits <strong>{summary.recommendedOption}</strong> ({formatRupees(summary.recommendedMonthlyTotal)}).
      </div>

      <div className="panel">
        <h2 className="mb-2 text-base font-semibold">Monthly cost by component</h2>
        <CostBarChart options={costs.options} />
      </div>

      {mixedPlan && (
        <div className="panel">
          <h2 className="text-base font-semibold">Mixed plan: reserved base + on-demand peaks</h2>
          <p className="mt-1 text-sm text-slate-600">
            Cheapest mix found automatically: reserve <strong>{mixedPlan.reservedInstances}</strong> × {mixedPlan.vmLabel} for the base load and
            rent the rest on demand. Compute {formatRupees(mixedPlan.compute)}, total {formatRupees(mixedPlan.total)} per month.
            That saves {formatRupees(mixedPlan.savingsVsOnDemand)} against on-demand and {formatRupees(mixedPlan.savingsVsReserved)} against
            all-reserved (compute, storage and transfer included in both totals).
          </p>
          <div className="mt-3">
            <MixedPlanChart hourly={mixedPlan.hourly} />
          </div>
        </div>
      )}

      {breakEven && (
        <div className="panel">
          <h2 className="text-base font-semibold">Break-even: on-premise vs cloud</h2>
          <p className="mt-1 text-sm text-slate-600">{breakEven.message}</p>
          <p className="text-xs text-slate-500">
            On-premise pays {formatRupees(breakEven.upfrontCost)} up front, then {formatRupees(breakEven.onPremiseRunningPerMonth)} per month.
            Cloud costs {formatRupees(breakEven.cloudPerMonth)} per month.
          </p>
          <div className="mt-3">
            <BreakEvenChart breakEven={breakEven} />
          </div>
        </div>
      )}

      <div className="panel">
        <h2 className="text-base font-semibold">Assumptions</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {costs.assumptions.map((assumption, index) => (
            <li key={index}>{assumption}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
