"use client";

import { useWorkload } from "../../context/WorkloadContext.js";
import { EmptyState, LoadingBlock } from "./StateMessages.js";

// Wrapper for pages that need a calculated estimate.
// Usage: <RequireEstimate>{(estimate) => <Page data={estimate} />}</RequireEstimate>
export default function RequireEstimate({ children }) {
  const { estimate, ready } = useWorkload();

  if (!ready) return <LoadingBlock />;
  if (!estimate) {
    return (
      <EmptyState
        title="No workload yet"
        message="Enter your workload details first. The results will appear here."
        actionHref="/workload"
        actionLabel="Create a workload"
      />
    );
  }
  return children(estimate);
}
