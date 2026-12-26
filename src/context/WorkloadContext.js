"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

// Holds the CURRENT estimate so all pages (Recommendations, Costs, Simulator) can show it.
// This is only a working copy in the browser tab. Permanent data lives in Neon (saved scenarios).
const STORAGE_KEY = "cloudwise-current-estimate";
const WorkloadContext = createContext(null);

async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  return { response, data };
}

export function WorkloadProvider({ children }) {
  const [estimate, setEstimate] = useState(null);
  const [ready, setReady] = useState(false); // true once we tried restoring the last estimate
  const [loading, setLoading] = useState(false);

  // Restore the last estimate if the person refreshed the page (convenience only).
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setEstimate(JSON.parse(saved));
    } catch {
      // Storage may be blocked. The app still works without it.
    }
    setReady(true);
  }, []);

  // Sends the workload to POST /api/estimate.
  const runEstimate = useCallback(async (payload) => {
    setLoading(true);
    try {
      const { response, data } = await postJson("/api/estimate", payload);
      if (!response.ok) {
        return { ok: false, message: data.error || "Estimate failed.", details: data.details || [] };
      }
      setEstimate(data);
      try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch {
        // ignore
      }
      return { ok: true };
    } catch {
      return { ok: false, message: "Could not reach the server. Check your connection and try again.", details: [] };
    } finally {
      setLoading(false);
    }
  }, []);

  // Saves the current workload to Neon through POST /api/scenarios.
  const saveScenario = useCallback(
    async (scenarioName) => {
      if (!estimate) return { ok: false, message: "Run an estimate first." };
      try {
        const { response, data } = await postJson("/api/scenarios", { ...estimate.workload, scenarioName });
        if (!response.ok) return { ok: false, message: data.error || "Could not save the scenario." };
        return { ok: true, scenario: data };
      } catch {
        return { ok: false, message: "Could not reach the server. Check your connection and try again." };
      }
    },
    [estimate]
  );

  return (
    <WorkloadContext.Provider value={{ estimate, ready, loading, runEstimate, saveScenario }}>
      {children}
    </WorkloadContext.Provider>
  );
}

export function useWorkload() {
  return useContext(WorkloadContext);
}
