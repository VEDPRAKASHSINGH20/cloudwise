import { formatRupees } from "../../lib/format.js";

// Comparison table: compute, storage, transfer and total for the five options.
export default function CostTable({ options, cheapestKey, recommendedLabel }) {
  return (
    <div className="panel overflow-x-auto p-0">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th className="table-head">Option</th>
            <th className="table-head text-right">Compute</th>
            <th className="table-head text-right">Storage</th>
            <th className="table-head text-right">Data transfer</th>
            <th className="table-head text-right">Total / month</th>
          </tr>
        </thead>
        <tbody>
          {options.map((option) => {
            const isCheapest = option.key === cheapestKey;
            return (
              <tr key={option.key} className={isCheapest ? "bg-emerald-50" : ""}>
                <td className="table-cell">
                  <div className="font-medium">{option.label}</div>
                  <div className="text-xs text-slate-500">{option.details.billing}</div>
                  <div className="mt-1 flex gap-1">
                    {isCheapest && <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-xs text-white">Lowest cost</span>}
                    {option.label === recommendedLabel && (
                      <span className="rounded bg-blue-700 px-1.5 py-0.5 text-xs text-white">Fits recommended model</span>
                    )}
                  </div>
                </td>
                <td className="table-cell text-right">{formatRupees(option.compute)}</td>
                <td className="table-cell text-right">{formatRupees(option.storage)}</td>
                <td className="table-cell text-right">{formatRupees(option.transfer)}</td>
                <td className="table-cell text-right font-semibold">{formatRupees(option.total)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
