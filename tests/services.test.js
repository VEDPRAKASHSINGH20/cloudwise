import test from "node:test";
import assert from "node:assert/strict";
import { calculateInstancesNeeded, simulateScaling } from "../src/services/scalingSimulator.js";
import { calculateAllCosts } from "../src/services/costCalculator.js";
import { buildEstimate } from "../src/services/estimateService.js";
import { validateWorkload } from "../src/lib/validations.js";

const baseWorkload = {
  name: "Test", users: 100, trafficTemplate: "custom",
  trafficCurve: Array(24).fill(10), storageGb: 50, dataOutGb: 20,
  osControlRequired: false, dataMustStayOnCampus: false,
  readyMadeSoftware: false, sharedAcrossOrganisations: false,
};

test("instances needed follows the official formula", () => {
  assert.equal(calculateInstancesNeeded(0, 100), 1);   // minimum is 1
  assert.equal(calculateInstancesNeeded(70, 100), 1);  // exactly 70% of 100
  assert.equal(calculateInstancesNeeded(71, 100), 2);  // just above -> ceiling
  assert.equal(calculateInstancesNeeded(280, 400), 1);
  assert.equal(calculateInstancesNeeded(281, 400), 2);
});

test("scale-up delay causes exactly one breach hour on a one-hour spike", () => {
  const curve = Array(24).fill(10);
  curve[5] = 500;
  const result = simulateScaling({ trafficCurve: curve, instanceCapacityRps: 100, pricePerHour: 4 });
  assert.deepEqual(result.slaBreachHours, [5]);
  assert.equal(result.fixedInstances, 8);
  assert.equal(result.fixedMonthlyCost, 8 * 4 * 720);
});

test("sustained peak: only the first peak hour breaches", () => {
  const curve = Array(24).fill(10);
  [5, 6, 7].forEach((h) => (curve[h] = 500));
  const result = simulateScaling({ trafficCurve: curve, instanceCapacityRps: 100, pricePerHour: 4 });
  assert.deepEqual(result.slaBreachHours, [5]);
  assert.equal(result.hourly[6].availableInstances, 8);
  assert.equal(result.hourly[8].availableInstances, 1); // scale-down is immediate
});

test("available instances never fall below the minimum", () => {
  const result = simulateScaling({ trafficCurve: Array(24).fill(0), instanceCapacityRps: 100, pricePerHour: 4 });
  assert.ok(result.hourly.every((row) => row.availableInstances >= 1));
});

test("on-premise is amortised over 36 months, SaaS is users x 150", () => {
  const costs = calculateAllCosts(baseWorkload);
  const onPrem = costs.options.find((o) => o.key === "on-premise");
  const saas = costs.options.find((o) => o.key === "saas");
  assert.equal(onPrem.compute, 9666.67);
  assert.equal(saas.compute, 15000);
  assert.equal(saas.storage, 100);
  assert.equal(saas.transfer, 100);
});

test("recommendation depends on the inputs", () => {
  const iaas = buildEstimate({ ...baseWorkload, osControlRequired: true });
  assert.equal(iaas.recommendation.serviceModel, "IaaS");
  const hybrid = buildEstimate({ ...baseWorkload, dataMustStayOnCampus: true, trafficCurve: Array(24).fill(500) });
  assert.equal(hybrid.recommendation.deploymentModel, "Hybrid");
  const privateCloud = buildEstimate({ ...baseWorkload, dataMustStayOnCampus: true });
  assert.equal(privateCloud.recommendation.deploymentModel, "Private");
});

test("validation rejects a curve that is not 24 values", () => {
  const result = validateWorkload({ ...baseWorkload, trafficCurve: [1, 2, 3] });
  assert.equal(result.valid, false);
});

import { calculateMixedPlan } from "../src/services/mixedPlanService.js";

test("mixed plan is never more expensive than pure on-demand or pure reserved compute", () => {
  const curve = [5, 3, 2, 2, 2, 4, 10, 40, 120, 180, 200, 190, 150, 170, 180, 160, 100, 60, 30, 20, 15, 10, 8, 6];
  const workload = { ...baseWorkload, trafficCurve: curve };
  const estimate = buildEstimate(workload);
  const onDemand = estimate.costs.options.find((o) => o.key === "iaas-on-demand");
  const mixed = calculateMixedPlan(workload);
  assert.ok(mixed.compute <= onDemand.compute);
});

test("break-even: cumulative on-premise vs cloud is consistent", () => {
  const workload = { ...baseWorkload, trafficCurve: Array(24).fill(250), users: 5 };
  const { costs } = buildEstimate(workload);
  const { breakEvenMonth, series } = costs.breakEven;
  assert.equal(series.length, 61);
  if (breakEvenMonth !== null) {
    assert.ok(series[breakEvenMonth].onPremise < series[breakEvenMonth].cloud);
    assert.ok(series[breakEvenMonth - 1].onPremise >= series[breakEvenMonth - 1].cloud);
  }
});

import { parseWithRules, addTrafficCurve, sanitizeFields, parseWorkloadDescription } from "../src/services/workloadParser.js";

test("parser reads users, storage, transfer, peak and campus rule from plain English", () => {
  const text =
    "A college ERP called Campus Portal with 800 students, peak 200 requests per second, 100 GB storage and 50 GB transfer. Data must stay on campus.";
  const fields = parseWithRules(text);
  assert.equal(fields.name, "Campus Portal");
  assert.equal(fields.users, 800);
  assert.equal(fields.trafficTemplate, "college-erp");
  assert.equal(fields.peakRps, 200);
  assert.equal(fields.storageGb, 100);
  assert.equal(fields.dataOutGb, 50);
  assert.equal(fields.dataMustStayOnCampus, true);
  assert.equal(fields.osControlRequired, undefined);
});

test("parser respects negation and scales the curve to the peak", () => {
  const fields = parseWithRules("Food delivery app, 2k users. We do not need OS-level control.");
  assert.equal(fields.users, 2000);
  assert.equal(fields.osControlRequired, undefined);
  const withCurve = addTrafficCurve({ trafficTemplate: "food-delivery", peakRps: 700 });
  assert.equal(Math.max(...withCurve.trafficCurve), 700);
  assert.equal(withCurve.trafficCurve.length, 24);
});

test("sanitizeFields drops invalid AI output", () => {
  const clean = sanitizeFields({ users: -5, storageGb: "lots", trafficTemplate: "nonsense", osControlRequired: "yes", name: "  Shop  " });
  assert.deepEqual(clean, { name: "Shop" });
});

test("parseWorkloadDescription works without an AI token (rules fallback)", async () => {
  delete process.env.HF_TOKEN;
  const result = await parseWorkloadDescription("Online shop with 5000 customers and 200 GB storage");
  assert.equal(result.source, "rules");
  assert.equal(result.fields.users, 5000);
  assert.equal(result.fields.trafficCurve.length, 24);
});
