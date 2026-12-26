import { recommend } from "./recommendationService.js";
import { calculateAllCosts } from "./costCalculator.js";
import { calculateBreakEven } from "./breakEvenService.js";
import { calculateMixedPlan } from "./mixedPlanService.js";
import { roundTo } from "../lib/numbers.js";

// Which cost row matches the recommended service model?
// For IaaS we pick the cheaper of on-demand and reserved.
function findRecommendedOption(serviceModel, options) {
  const byKey = (key) => options.find((option) => option.key === key);
  if (serviceModel === "SaaS") return byKey("saas");
  if (serviceModel === "PaaS") return byKey("paas");
  const onDemand = byKey("iaas-on-demand");
  const reserved = byKey("iaas-reserved");
  return reserved.total < onDemand.total ? reserved : onDemand;
}

// Used by POST /api/estimate and by the saved scenarios.
export function buildEstimate(workload) {
  const recommendation = recommend(workload);
  const costs = calculateAllCosts(workload);
  const cheapest = costs.options.find((option) => option.key === costs.cheapestKey);
  const recommendedOption = findRecommendedOption(recommendation.serviceModel, costs.options);
  const scaling = costs.onDemandScaling;

  // Bonus features
  const breakEven = calculateBreakEven(workload, costs.options);
  const mixedPlan = calculateMixedPlan(workload);
  const onDemand = costs.options.find((option) => option.key === "iaas-on-demand");
  const reserved = costs.options.find((option) => option.key === "iaas-reserved");
  mixedPlan.savingsVsOnDemand = roundTo(onDemand.total - mixedPlan.total);
  mixedPlan.savingsVsReserved = roundTo(reserved.total - mixedPlan.total);

  return {
    workload,
    recommendation,
    costs: {
      options: costs.options,
      cheapestKey: costs.cheapestKey,
      assumptions: costs.assumptions,
      breakEven,
      mixedPlan,
    },
    scaling,
    paasScaling: costs.paasScaling,
    summary: {
      cheapestOption: cheapest.label,
      cheapestMonthlyTotal: cheapest.total,
      recommendedOption: recommendedOption.label,
      recommendedMonthlyTotal: recommendedOption.total,
      cheapestIsRecommended: cheapest.key === recommendedOption.key,
      slaBreachHours: scaling.slaBreachHours,
      overProvisioningWastePercent: scaling.overProvisioningWastePercent,
      estimatedMonthlySavings: scaling.monthlySavings,
      note: "The cheapest option is not always the best technical choice. Service and deployment models follow the rules on the How We Decide page.",
    },
  };
}
