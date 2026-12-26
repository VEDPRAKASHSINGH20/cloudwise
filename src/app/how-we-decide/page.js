import PageHeader from "../../components/common/PageHeader.js";
import { CLOUD_CONFIG } from "../../config/cloudConfig.js";
import { RATE_CARD } from "../../config/rateCard.js";
import { RECOMMENDATION_RULES } from "../../services/recommendationService.js";
import { COST_ASSUMPTIONS } from "../../services/costCalculator.js";

// Server page: it prints the SAME rules and numbers the calculations use,
// so this page can never disagree with the code.
export default function HowWeDecidePage() {
  return (
    <>
      <PageHeader title="How We Decide" description="Every rule behind the recommendations, the scaling policy and the cost assumptions." />

      <div className="space-y-6">
        <section>
          <h2 className="mb-2 text-lg font-semibold">Recommendation rules</h2>
          <p className="mb-3 text-sm text-slate-600">
            Rules run in order within each category and the first matching rule wins. The same inputs always give the same answer.
          </p>
          <div className="panel overflow-x-auto p-0">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr>
                  <th className="table-head">Rule</th>
                  <th className="table-head">If</th>
                  <th className="table-head">Then</th>
                  <th className="table-head">Why</th>
                </tr>
              </thead>
              <tbody>
                {RECOMMENDATION_RULES.map((rule) => (
                  <tr key={rule.id}>
                    <td className="table-cell font-medium">{rule.id}</td>
                    <td className="table-cell">{rule.condition}</td>
                    <td className="table-cell font-semibold text-blue-800">{rule.outcome}</td>
                    <td className="table-cell text-slate-600">{rule.explanation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2 className="text-lg font-semibold">Auto-scaling policy</h2>
          <p className="mt-2 text-sm">
            Instances needed = ceiling(requests per second ÷ (instance capacity × {Math.round(CLOUD_CONFIG.targetUtilisation * 100)}%)), never below{" "}
            {CLOUD_CONFIG.minimumInstances}.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Scale-up is delayed by {CLOUD_CONFIG.scaleUpDelayHours} hour: new instances serve traffic only from the next hour.</li>
            <li>Scale-down is immediate, so instance count never goes above what the current hour needs.</li>
            <li>Hour 0 is a warm start: the system is assumed to be already sized for hour 0.</li>
            <li>An hour is an SLA breach when available instances are fewer than needed instances.</li>
            <li>Fixed provisioning means buying enough instances for the peak hour and running them for all {CLOUD_CONFIG.hoursPerMonth} hours.</li>
            <li>Waste % = (fixed instance-hours − needed instance-hours) ÷ fixed instance-hours.</li>
          </ul>
        </section>

        <section className="panel">
          <h2 className="text-lg font-semibold">Cost assumptions</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {COST_ASSUMPTIONS.map((assumption, index) => <li key={index}>{assumption}</li>)}
          </ul>
        </section>

        <section className="panel overflow-x-auto">
          <h2 className="text-lg font-semibold">ABES Cloud rate card (fictional)</h2>
          <table className="mt-2 w-full min-w-[420px] border-collapse">
            <thead>
              <tr><th className="table-head">Option</th><th className="table-head">Price</th><th className="table-head">Capacity</th></tr>
            </thead>
            <tbody>
              {Object.values(RATE_CARD.iaasVms).map((vm) => (
                <tr key={vm.label}><td className="table-cell">IaaS {vm.label}</td><td className="table-cell">₹{vm.pricePerHour} per hour</td><td className="table-cell">{vm.capacityRps} req/s</td></tr>
              ))}
              <tr><td className="table-cell">Reserved IaaS</td><td className="table-cell">{Math.round(RATE_CARD.reservedDiscount * 100)}% off, all {CLOUD_CONFIG.hoursPerMonth} hours</td><td className="table-cell">Same as on-demand</td></tr>
              <tr><td className="table-cell">PaaS app instance</td><td className="table-cell">₹{RATE_CARD.paas.pricePerHour} per hour</td><td className="table-cell">{RATE_CARD.paas.capacityRps} req/s</td></tr>
              <tr><td className="table-cell">SaaS subscription</td><td className="table-cell">₹{RATE_CARD.saas.pricePerUserPerMonth} per user per month</td><td className="table-cell">Unlimited</td></tr>
              <tr><td className="table-cell">On-premise server</td><td className="table-cell">₹{RATE_CARD.onPremise.hardwareCost.toLocaleString("en-IN")} over {RATE_CARD.onPremise.amortisationMonths} months + ₹{RATE_CARD.onPremise.maintenancePerMonth.toLocaleString("en-IN")} per month</td><td className="table-cell">{RATE_CARD.onPremise.capacityRps} req/s</td></tr>
              <tr><td className="table-cell">Storage</td><td className="table-cell">₹{RATE_CARD.storagePerGbMonth} per GB-month</td><td className="table-cell">-</td></tr>
              <tr><td className="table-cell">Data transfer out</td><td className="table-cell">₹{RATE_CARD.dataTransferOutPerGb} per GB</td><td className="table-cell">-</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
