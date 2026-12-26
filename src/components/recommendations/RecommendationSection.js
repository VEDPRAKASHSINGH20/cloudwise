import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { MODEL_INFO } from "./modelInfo.js";

function ModelCard({ title, model }) {
  return (
    <div className="panel">
      <p className="text-sm text-slate-600">{title}</p>
      <p className="mt-1 text-3xl font-semibold text-blue-800">{model}</p>
      <p className="mt-2 text-sm text-slate-600">{MODEL_INFO[model]}</p>
    </div>
  );
}

export default function RecommendationSection({ data }) {
  const { recommendation } = data;

  return (
    <section className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <ModelCard title="Recommended service model" model={recommendation.serviceModel} />
        <ModelCard title="Recommended deployment model" model={recommendation.deploymentModel} />
      </div>

      <div className="panel">
        <h2 className="text-base font-semibold">Why we recommend this</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {recommendation.reasons.map((reason, index) => (
            <li key={index}>{reason}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">
          Rules applied: {recommendation.rulesFired.join(", ")}.{" "}
          <Link href="/how-we-decide" className="text-blue-700 underline">
            See every rule
          </Link>
        </p>
      </div>

      {recommendation.warnings.map((warning, index) => (
        <div key={index} className="flex gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle size={18} className="shrink-0" /> {warning}
        </div>
      ))}
    </section>
  );
}
