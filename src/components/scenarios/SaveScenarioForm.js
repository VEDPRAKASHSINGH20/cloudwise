"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Loader2, Save } from "lucide-react";
import { useWorkload } from "../../context/WorkloadContext.js";
import { useToast } from "../common/ToastProvider.js";

// Saves the current estimate to Neon and shows the shareable link.
export default function SaveScenarioForm({ defaultName }) {
  const { saveScenario } = useWorkload();
  const { showToast } = useToast();
  const [name, setName] = useState(defaultName);
  const [saving, setSaving] = useState(false);
  const [savedScenario, setSavedScenario] = useState(null);
  const [copied, setCopied] = useState(false);

  async function handleSave() {
    setSaving(true);
    const result = await saveScenario(name.trim() || defaultName);
    setSaving(false);
    if (!result.ok) {
      showToast(result.message, "error");
      return;
    }
    setSavedScenario(result.scenario);
    showToast("Scenario saved.");
  }

  async function copyLink() {
    const link = `${window.location.origin}/scenario/${savedScenario.id}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      showToast("Link copied.");
    } catch {
      showToast("Could not copy. Select the link and copy it manually.", "error");
    }
  }

  return (
    <div className="panel">
      <h2 className="text-base font-semibold">Save this scenario</h2>
      <p className="mt-1 text-sm text-slate-600">Saved scenarios are stored in the cloud database and get their own shareable link.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input className="field-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} aria-label="Scenario name" />
        <button className="btn-primary shrink-0" onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />} Save scenario
        </button>
      </div>
      {savedScenario && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <Link href={`/scenario/${savedScenario.id}`} className="text-blue-700 underline">
            /scenario/{savedScenario.id}
          </Link>
          <button className="btn-secondary px-2 py-1" onClick={copyLink}>
            {copied ? <Check size={14} /> : <Copy size={14} />} Copy link
          </button>
        </div>
      )}
    </div>
  );
}
