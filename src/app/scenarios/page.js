"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { GitCompare, Trash2 } from "lucide-react";
import PageHeader from "../../components/common/PageHeader.js";
import { EmptyState, ErrorBanner, LoadingBlock } from "../../components/common/StateMessages.js";
import { useToast } from "../../components/common/ToastProvider.js";
import { formatDate, formatRupees } from "../../lib/format.js";

export default function ScenariosPage() {
  const { showToast } = useToast();
  const [scenarios, setScenarios] = useState(null);
  const [error, setError] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);

  const loadScenarios = useCallback(async () => {
    try {
      const response = await fetch("/api/scenarios");
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Could not load scenarios.");
        return;
      }
      setScenarios(data.scenarios);
    } catch {
      setError("Could not reach the server. Check your connection and refresh.");
    }
  }, []);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  function toggleSelected(id) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((existing) => existing !== id);
      if (current.length === 2) return [current[1], id]; // keep only the two newest picks
      return [...current, id];
    });
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this scenario permanently?")) return;
    const response = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showToast("Could not delete the scenario.", "error");
      return;
    }
    setSelectedIds((current) => current.filter((existing) => existing !== id));
    showToast("Scenario deleted.");
    loadScenarios();
  }

  return (
    <>
      <PageHeader title="Saved Scenarios" description="Scenarios are stored in the cloud database. Select two to compare them.">
        {selectedIds.length === 2 ? (
          <Link className="btn-primary" href={`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`}><GitCompare size={16} /> Compare selected</Link>
        ) : (
          <button className="btn-primary" disabled><GitCompare size={16} /> Select two to compare</button>
        )}
      </PageHeader>

      {error && <ErrorBanner message={error} />}
      {!error && scenarios === null && <LoadingBlock label="Loading scenarios..." />}
      {scenarios && scenarios.length === 0 && (
        <EmptyState title="No saved scenarios" message="Create a workload and press Save scenario on the dashboard."
          actionHref="/workload" actionLabel="Create a workload" />
      )}

      {scenarios && scenarios.length > 0 && (
        <div className="panel overflow-x-auto p-0">
          <table className="w-full min-w-[720px] border-collapse">
            <thead>
              <tr>
                <th className="table-head w-10">Pick</th>
                <th className="table-head">Name</th>
                <th className="table-head">Models</th>
                <th className="table-head text-right">Users</th>
                <th className="table-head text-right">Lowest cost / month</th>
                <th className="table-head">Saved</th>
                <th className="table-head"></th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((scenario) => (
                <tr key={scenario.id}>
                  <td className="table-cell">
                    <input type="checkbox" className="h-4 w-4" checked={selectedIds.includes(scenario.id)}
                      onChange={() => toggleSelected(scenario.id)} aria-label={`Select ${scenario.name}`} />
                  </td>
                  <td className="table-cell font-medium">
                    <Link href={`/scenario/${scenario.id}`} className="text-blue-700 hover:underline">{scenario.name}</Link>
                  </td>
                  <td className="table-cell">{scenario.serviceModel} / {scenario.deploymentModel}</td>
                  <td className="table-cell text-right">{scenario.users.toLocaleString("en-IN")}</td>
                  <td className="table-cell text-right">{formatRupees(scenario.cheapestMonthlyTotal)}<div className="text-xs text-slate-500">{scenario.cheapestOption}</div></td>
                  <td className="table-cell">{formatDate(scenario.createdAt)}</td>
                  <td className="table-cell text-right">
                    <button className="btn-danger" onClick={() => handleDelete(scenario.id)} aria-label={`Delete ${scenario.name}`}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
