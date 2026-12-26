import ScenarioView from "./ScenarioView.js";
import { formatRupees, getSummary } from "../../lib/format.js";

// Builds the written conclusions from the calculated numbers (nothing is hard-coded).
function buildConclusions(data) {
  const summary = getSummary(data);
  const { recommendation, costs, scaling } = data;
  const lines = [];

  lines.push(`Use ${recommendation.serviceModel} on a ${recommendation.deploymentModel} cloud for this workload.`);
  lines.push(
    summary.cheapestIsRecommended
      ? `${summary.cheapestOption} is both the lowest-cost option and the one that fits the recommended model (${formatRupees(summary.cheapestMonthlyTotal)} per month).`
      : `${summary.cheapestOption} is the lowest-cost option (${formatRupees(summary.cheapestMonthlyTotal)} per month), but the recommended model fits ${summary.recommendedOption} (${formatRupees(summary.recommendedMonthlyTotal)} per month). Cheapest is not always best.`
  );
  lines.push(
    `Elastic scaling saves ${formatRupees(scaling.monthlySavings)} per month (${scaling.savingsPercent}%) compared with fixed provisioning for the peak, which would waste ${scaling.overProvisioningWastePercent}% of its capacity.`
  );
  lines.push(
    scaling.slaBreachCount === 0
      ? "The scale-up delay causes no SLA breach hours."
      : `The scale-up delay causes ${scaling.slaBreachCount} SLA breach hour(s). Consider keeping spare instances before known peaks.`
  );
  if (costs.breakEven) lines.push(costs.breakEven.message);
  if (costs.mixedPlan) {
    lines.push(
      `A mixed plan (${costs.mixedPlan.reservedInstances} reserved ${costs.mixedPlan.vmLabel} plus on-demand for peaks) costs ${formatRupees(costs.mixedPlan.total)} per month.`
    );
  }
  return lines;
}

// Printable report: workload details, conclusions, then the full analysis with charts.
export default function ReportView({ data, title }) {
  const { workload } = data;
  const conclusions = buildConclusions(data);
  const yesNo = (value) => (value ? "Yes" : "No");

  return (
    <div className="space-y-8">
      <div className="hidden print:block">
        <h1 className="text-2xl font-semibold">CloudWise report: {title}</h1>
        <p className="text-sm text-slate-600">Generated {new Date().toLocaleDateString("en-IN", { dateStyle: "long" })}. All costs are simulated using the fictional ABES Cloud rate card.</p>
      </div>

      <div className="panel">
        <h2 className="text-base font-semibold">Workload information</h2>
        <dl className="mt-3 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          <div className="flex justify-between"><dt className="text-slate-600">Application</dt><dd>{workload.name}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Users</dt><dd>{workload.users.toLocaleString("en-IN")}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Storage</dt><dd>{workload.storageGb} GB</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Data transfer out</dt><dd>{workload.dataOutGb} GB per month</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">OS-level control required</dt><dd>{yesNo(workload.osControlRequired)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Data must stay on campus</dt><dd>{yesNo(workload.dataMustStayOnCampus)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Ready-made software fits</dt><dd>{yesNo(workload.readyMadeSoftware)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Shared with other organisations</dt><dd>{yesNo(workload.sharedAcrossOrganisations)}</dd></div>
        </dl>
      </div>

      <div className="panel">
        <h2 className="text-base font-semibold">Conclusions</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {conclusions.map((line, index) => <li key={index}>{line}</li>)}
        </ul>
      </div>

      <ScenarioView data={data} />
    </div>
  );
}
