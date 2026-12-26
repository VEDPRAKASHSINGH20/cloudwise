"use client";

import PageHeader from "../../components/common/PageHeader.js";
import RequireEstimate from "../../components/common/RequireEstimate.js";
import RecommendationSection from "../../components/recommendations/RecommendationSection.js";

export default function RecommendationsPage() {
  return (
    <>
      <PageHeader title="Recommendations" description="The service and deployment model that fit your inputs, with the reasons." />
      <RequireEstimate>{(estimate) => <RecommendationSection data={estimate} />}</RequireEstimate>
    </>
  );
}
