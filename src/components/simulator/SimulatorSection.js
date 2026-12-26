"use client";

import { useState } from "react";
import StatCard from "../common/StatCard.js";
import ScalingChart from "../charts/ScalingChart.js";
import TrafficChart from "../charts/TrafficChart.js";
import { formatHour, formatRupees } from "../../lib/format.js";

export default function SimulatorSection({ data }) {
  // Saved scenarios only keep the IaaS simulation; fresh estimates also have PaaS.
  const [platform, setPlatform] = useState("iaas");
  const scaling = platform === "paas" && data.paasScaling ? data.paasScaling : data.scaling;
  const iaasLabel = data.costs.options[0].details.vmLabel;
  const breachCount = scaling.slaBreachCount;

  return (
    <section className="space-y-4">
      {data.paasScaling && (
        <div className="flex gap-2 print:hidden">
          <button className={platform === "iaas" ? "btn-primary" : "btn-secondary"} onClick={() => setPlatform("iaas")}>
            IaaS ({iaasLabel})
          </button>
          <button className={platform === "paas" ? "btn-primary" : "btn-secondary"} onClick={() => setPlatform("paas")}>
            PaaS (150 req/s)
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="SLA breach hours" value={breachCount} tone={breachCount > 0 ? "bad" : "good"}
          hint={breachCount > 0 ? "Hours: " + scaling.slaBreachHours.map(formatHour).join(", ") : "No hour is short of instances"} />
        <StatCard label="Over-provisioning waste" value={`${scaling.overProvisioningWastePercent}%`} tone="warning"
          hint="Fixed peak capacity that traffic did not need" />
        <StatCard label="Money saved by scaling" value={formatRupees(scaling.monthlySavings)}
          tone="good" hint={`${scaling.savingsPercent}% less than fixed peak provisioning`} />
        <StatCard label="Fixed instances for peak" value={scaling.fixedInstances}
          hint={`Peak traffic ${scaling.peakRps} req/s`} />
      </div>

      <div className="panel">
        <h2 className="mb-2 text-base font-semibold">Instances per hour</h2>
        <p className="mb-2 text-xs text-slate-500">Red dashed lines mark SLA breach hours caused by the scale-up delay.</p>
        <ScalingChart scaling={scaling} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel">
          <h2 className="mb-2 text-base font-semibold">Traffic (requests per second)</h2>
          <TrafficChart values={scaling.hourly.map((row) => row.requestsPerSecond)} />
        </div>
        <div className="panel">
          <h2 className="text-base font-semibold">Fixed peak vs elastic (per month)</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Fixed for peak</dt><dd className="font-medium">{formatRupees(scaling.fixedMonthlyCost)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Elastic scaling</dt><dd className="font-medium">{formatRupees(scaling.elasticMonthlyCost)}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-2"><dt className="text-slate-600">Saved</dt><dd className="font-semibold text-emerald-700">{formatRupees(scaling.monthlySavings)}</dd></div>
          </dl>
          <h3 className="mt-4 text-sm font-semibold">Scaling policy</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-slate-600">
            {scaling.policy.map((line, index) => <li key={index}>{line}</li>)}
          </ul>
        </div>
      </div>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full min-w-[640px] border-collapse">
          <thead>
            <tr>
              <th className="table-head">Hour</th>
              <th className="table-head text-right">Req/s</th>
              <th className="table-head text-right">Needed</th>
              <th className="table-head text-right">Available</th>
              <th className="table-head text-right">Utilisation</th>
              <th className="table-head">Status</th>
            </tr>
          </thead>
          <tbody>
            {scaling.hourly.map((row) => (
              <tr key={row.hour} className={row.slaBreach ? "bg-red-50" : ""}>
                <td className="table-cell">{formatHour(row.hour)}</td>
                <td className="table-cell text-right">{row.requestsPerSecond}</td>
                <td className="table-cell text-right">{row.requiredInstances}</td>
                <td className="table-cell text-right">{row.availableInstances}</td>
                <td className="table-cell text-right">{row.utilisationPercent}%</td>
                <td className="table-cell">{row.slaBreach ? <span className="font-medium text-red-700">SLA breach</span> : "OK"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
