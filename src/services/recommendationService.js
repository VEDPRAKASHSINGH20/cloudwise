import { RATE_CARD } from "../config/rateCard.js";
import { CLOUD_CONFIG } from "../config/cloudConfig.js";

// Every rule is listed here, and the "How We Decide" page prints this same list.
export const RECOMMENDATION_RULES = [
  { id: "SVC-1", category: "Service model", condition: "OS-level control is required", outcome: "IaaS",
    explanation: "Only IaaS gives you the operating system (you manage OS, runtime and app)." },
  { id: "SVC-2", category: "Service model", condition: "No OS control needed AND a ready-made software product fits the need", outcome: "SaaS",
    explanation: "SaaS gives finished software; you only manage users and data." },
  { id: "SVC-3", category: "Service model", condition: "No OS control needed AND you build your own application", outcome: "PaaS",
    explanation: "PaaS runs your code while the provider manages servers, OS and scaling." },
  { id: "DEP-1", category: "Deployment model", condition: "Data must stay on campus AND it is shared with other organisations", outcome: "Community",
    explanation: "A community cloud is shared by organisations with the same needs, e.g. several colleges." },
  { id: "DEP-2", category: "Deployment model", condition: "Data must stay on campus AND peak traffic is above what one campus server handles", outcome: "Hybrid",
    explanation: "Keep data on campus (private) and burst extra traffic to the public cloud." },
  { id: "DEP-3", category: "Deployment model", condition: "Data must stay on campus AND peak traffic fits one campus server", outcome: "Private",
    explanation: "A private cloud on campus is enough, so data never leaves." },
  { id: "DEP-4", category: "Deployment model", condition: "No campus restriction AND shared with other organisations", outcome: "Community",
    explanation: "Organisations with common needs can share one cloud and split the cost." },
  { id: "DEP-5", category: "Deployment model", condition: "No campus restriction AND not shared", outcome: "Public",
    explanation: "Public cloud is pay-as-you-go and scales easily when there is no data restriction." },
];

export function recommend(workload) {
  const peakRps = Math.max(...workload.trafficCurve);
  const campusServerLimitRps = RATE_CARD.onPremise.capacityRps * CLOUD_CONFIG.targetUtilisation;
  const reasons = [];
  const warnings = [];
  const rulesFired = [];

  // ----- Service model -----
  let serviceModel;
  if (workload.osControlRequired) {
    serviceModel = "IaaS";
    rulesFired.push("SVC-1");
    reasons.push("OS-level control is required, so IaaS is the only model that gives you the operating system.");
  } else if (workload.readyMadeSoftware) {
    serviceModel = "SaaS";
    rulesFired.push("SVC-2");
    reasons.push(`No OS control is needed and ready-made software fits, so SaaS (${workload.users} users) avoids building anything.`);
  } else {
    serviceModel = "PaaS";
    rulesFired.push("SVC-3");
    reasons.push("No OS control is needed and you build your own app, so PaaS lets the provider manage servers and scaling.");
  }

  // ----- Deployment model -----
  let deploymentModel;
  if (workload.dataMustStayOnCampus && workload.sharedAcrossOrganisations) {
    deploymentModel = "Community";
    rulesFired.push("DEP-1");
    reasons.push("Data must stay on campus and is shared with other organisations, so a Community cloud fits.");
  } else if (workload.dataMustStayOnCampus && peakRps > campusServerLimitRps) {
    deploymentModel = "Hybrid";
    rulesFired.push("DEP-2");
    reasons.push(
      `Data must stay on campus, but peak traffic (${peakRps} req/s) is above one campus server's safe limit (${campusServerLimitRps} req/s). Hybrid keeps data private and bursts to public cloud.`
    );
  } else if (workload.dataMustStayOnCampus) {
    deploymentModel = "Private";
    rulesFired.push("DEP-3");
    reasons.push(
      `Data must stay on campus and peak traffic (${peakRps} req/s) fits one campus server (limit ${campusServerLimitRps} req/s), so Private cloud is enough.`
    );
  } else if (workload.sharedAcrossOrganisations) {
    deploymentModel = "Community";
    rulesFired.push("DEP-4");
    reasons.push("There is no campus restriction and the workload is shared with other organisations, so a Community cloud can split costs.");
  } else {
    deploymentModel = "Public";
    rulesFired.push("DEP-5");
    reasons.push("There is no campus restriction, so Public cloud gives pay-as-you-go pricing and easy elasticity.");
  }

  // ----- Warnings for combinations that need care -----
  if (serviceModel === "SaaS" && workload.dataMustStayOnCampus) {
    warnings.push("SaaS vendors usually host your data on their own cloud. Check that the vendor can keep data on campus.");
  }

  return { serviceModel, deploymentModel, reasons, warnings, rulesFired, peakRps };
}
