"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useToast } from "../common/ToastProvider.js";

const FIELD_LABELS = {
  name: "Name", users: "Users", trafficTemplate: "Traffic template", trafficCurve: "Traffic curve",
  storageGb: "Storage", dataOutGb: "Data transfer", osControlRequired: "OS control",
  dataMustStayOnCampus: "Data on campus", readyMadeSoftware: "Ready-made software", sharedAcrossOrganisations: "Shared",
};

// Plain-English box. It only fills the form. The person still reviews and presses Calculate.
export default function AiWorkloadInput({ onApply }) {
  const { showToast } = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  async function handleFill() {
    setBusy(true);
    try {
      const response = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: text }),
      });
      const data = await response.json();
      if (!response.ok) {
        showToast(data.error || "Could not read the description.", "error");
        return;
      }
      if (Object.keys(data.fields).length === 0) {
        showToast("Nothing recognised. Mention users, storage, traffic or requirements.", "error");
        return;
      }
      onApply(data.fields);
      setLastResult(data);
      showToast("Form filled. Please check the values.");
    } catch {
      showToast("Could not reach the server. Try again.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel space-y-3">
      <h2 className="flex items-center gap-2 text-base font-semibold"><Sparkles size={16} /> Describe it in plain English (optional)</h2>
      <textarea
        className="field-input min-h-[90px]"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={1000}
        placeholder="Example: A college ERP called Campus Portal with 800 students, peak 200 requests per second, 100 GB storage and 50 GB transfer. Data must stay on campus."
      />
      <button type="button" className="btn-secondary" onClick={handleFill} disabled={busy || text.trim().length < 5}>
        {busy ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />} Fill the form
      </button>
      {lastResult && (
        <p className="text-xs text-slate-500">
          Read by {lastResult.source === "ai" ? "an AI model" : "built-in keyword rules"}. Filled:{" "}
          {Object.keys(lastResult.fields).map((key) => FIELD_LABELS[key] || key).join(", ")}.
        </p>
      )}
    </div>
  );
}
