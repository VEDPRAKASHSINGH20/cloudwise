"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, Copy, Trash2 } from "lucide-react";
import PageHeader from "../../../components/common/PageHeader.js";
import { ErrorBanner, LoadingBlock } from "../../../components/common/StateMessages.js";
import { useToast } from "../../../components/common/ToastProvider.js";
import ReportView from "../../../components/scenarios/ReportView.js";
import PdfExportButton from "../../../components/scenarios/PdfExportButton.js";
import { formatDate } from "../../../lib/format.js";

// Shareable page: /scenario/{id}. Loads the saved scenario from the database.
export default function ScenarioPage() {
  const { id } = useParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [scenario, setScenario] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadScenario() {
      try {
        const response = await fetch(`/api/scenarios/${id}`);
        const data = await response.json();
        if (!response.ok) {
          setError(response.status === 404 ? "This scenario does not exist. It may have been deleted." : data.error);
          return;
        }
        setScenario(data);
      } catch {
        setError("Could not reach the server. Check your connection and refresh.");
      }
    }
    loadScenario();
  }, [id]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      showToast("Link copied.");
    } catch {
      showToast("Could not copy. Copy the address from the browser bar.", "error");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this scenario permanently?")) return;
    const response = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
    if (!response.ok) {
      showToast("Could not delete the scenario.", "error");
      return;
    }
    showToast("Scenario deleted.");
    router.push("/scenarios");
  }

  if (error) return <ErrorBanner message={error} />;
  if (!scenario) return <LoadingBlock label="Loading scenario..." />;

  return (
    <>
      <PageHeader title={scenario.name} description={`Saved ${formatDate(scenario.createdAt)}`}>
        <PdfExportButton />
        <button className="btn-secondary" onClick={copyLink}>{copied ? <Check size={16} /> : <Copy size={16} />} Copy link</button>
        <button className="btn-danger" onClick={handleDelete}><Trash2 size={16} /> Delete</button>
      </PageHeader>
      <ReportView data={scenario} title={scenario.name} />
    </>
  );
}
