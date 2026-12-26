import { CLOUD_CONFIG } from "../config/cloudConfig.js";
import { RATE_CARD } from "../config/rateCard.js";
import { roundTo } from "../lib/numbers.js";
import { calculateInstancesNeeded, simulateScaling } from "./scalingSimulator.js";

// Storage and transfer are charged the same way for every option (see assumptions below).
export function calculateStorageCost(storageGb) {
  return roundTo(storageGb * RATE_CARD.storagePerGbMonth);
}

export function calculateTransferCost(dataOutGb) {
  return roundTo(dataOutGb * RATE_CARD.dataTransferOutPerGb);
}

function buildOption(key, label, compute, workload, details) {
  const storage = calculateStorageCost(workload.storageGb);
  const transfer = calculateTransferCost(workload.dataOutGb);
  return {
    key,
    label,
    compute: roundTo(compute),
    storage,
    transfer,
    total: roundTo(compute + storage + transfer),
    details,
  };
}

// 1. On-demand IaaS: try Small, Medium, Large and keep the cheapest.
// Billing follows the instances that actually run each hour (elastic).
function calculateOnDemandIaas(workload) {
  let best = null;

  for (const [sizeKey, vm] of Object.entries(RATE_CARD.iaasVms)) {
    const simulation = simulateScaling({
      trafficCurve: workload.trafficCurve,
      instanceCapacityRps: vm.capacityRps,
      pricePerHour: vm.pricePerHour,
    });
    if (best === null || simulation.elasticMonthlyCost < best.simulation.elasticMonthlyCost) {
      best = { sizeKey, vm, simulation };
    }
  }

  const option = buildOption("iaas-on-demand", "IaaS On-demand", best.simulation.elasticMonthlyCost, workload, {
    vmSize: best.sizeKey,
    vmLabel: best.vm.label,
    pricePerHour: best.vm.pricePerHour,
    capacityRps: best.vm.capacityRps,
    peakInstances: best.simulation.fixedInstances,
    instanceHoursPerMonth: best.simulation.runningInstanceHoursPerDay * CLOUD_CONFIG.daysPerMonth,
    billing: "Instances actually running each hour x hourly price x 30 days",
  });
  return { option, simulation: best.simulation };
}

// 2. Reserved IaaS: a FIXED number of instances (enough for the peak),
// charged for all 720 hours with 40% off.
function calculateReservedIaas(workload) {
  const peakRps = Math.max(...workload.trafficCurve);
  let best = null;

  for (const [sizeKey, vm] of Object.entries(RATE_CARD.iaasVms)) {
    const instances = calculateInstancesNeeded(peakRps, vm.capacityRps);
    const discountedPrice = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);
    const monthlyCompute = instances * discountedPrice * CLOUD_CONFIG.hoursPerMonth;
    if (best === null || monthlyCompute < best.monthlyCompute) {
      best = { sizeKey, vm, instances, discountedPrice, monthlyCompute };
    }
  }

  return buildOption("iaas-reserved", "IaaS Reserved", best.monthlyCompute, workload, {
    vmSize: best.sizeKey,
    vmLabel: best.vm.label,
    instances: best.instances,
    discountedPricePerHour: roundTo(best.discountedPrice, 2),
    hoursCharged: CLOUD_CONFIG.hoursPerMonth,
    billing: "Peak-sized instances x 60% of hourly price x 720 hours (always on)",
  });
}

// 3. PaaS: same simulation, using the PaaS capacity and price.
function calculatePaas(workload) {
  const simulation = simulateScaling({
    trafficCurve: workload.trafficCurve,
    instanceCapacityRps: RATE_CARD.paas.capacityRps,
    pricePerHour: RATE_CARD.paas.pricePerHour,
  });
  const option = buildOption("paas", "PaaS", simulation.elasticMonthlyCost, workload, {
    pricePerHour: RATE_CARD.paas.pricePerHour,
    capacityRps: RATE_CARD.paas.capacityRps,
    peakInstances: simulation.fixedInstances,
    instanceHoursPerMonth: simulation.runningInstanceHoursPerDay * CLOUD_CONFIG.daysPerMonth,
    billing: "Instances actually running each hour x Rs 6 x 30 days",
  });
  return { option, simulation };
}

// 4. SaaS: Rs 150 per user per month. Capacity is unlimited.
function calculateSaas(workload) {
  const compute = workload.users * RATE_CARD.saas.pricePerUserPerMonth;
  return buildOption("saas", "SaaS", compute, workload, {
    users: workload.users,
    pricePerUserPerMonth: RATE_CARD.saas.pricePerUserPerMonth,
    billing: "Users x Rs 150 per month",
  });
}

// 5. On-premise: the Rs 2,40,000 hardware is spread over 36 months (amortised),
// plus Rs 3,000 maintenance a month. Servers are fixed, sized for the peak.
function calculateOnPremise(workload) {
  const peakRps = Math.max(...workload.trafficCurve);
  const servers = calculateInstancesNeeded(peakRps, RATE_CARD.onPremise.capacityRps);
  const monthlyHardware = RATE_CARD.onPremise.hardwareCost / RATE_CARD.onPremise.amortisationMonths;
  const monthlyMaintenance = RATE_CARD.onPremise.maintenancePerMonth;
  const compute = servers * (monthlyHardware + monthlyMaintenance);

  return buildOption("on-premise", "On-premise", compute, workload, {
    servers,
    hardwareAmortisedPerMonth: roundTo(servers * monthlyHardware),
    maintenancePerMonth: roundTo(servers * monthlyMaintenance),
    upfrontHardwareCost: servers * RATE_CARD.onPremise.hardwareCost,
    billing: "Servers x (2,40,000 / 36 + 3,000) per month",
  });
}

export const COST_ASSUMPTIONS = [
  "A month is 30 days = 720 hours. The daily traffic curve repeats every day.",
  "On-demand IaaS and PaaS are billed for the instances running each hour; the cheapest VM size is chosen.",
  "Reserved IaaS is sized for the peak hour and charged for all 720 hours at 40% off.",
  "PaaS 'scales one instance at a time' is treated as: instances are added in whole units of 150 req/s.",
  "SaaS compute cost is users x Rs 150. Capacity is unlimited, so no scaling is needed.",
  "On-premise hardware (Rs 2,40,000) is amortised over 36 months; it is not a monthly payment.",
  "Storage (Rs 2/GB-month) and data transfer out (Rs 5/GB) are charged the same way for all five options so they can be compared fairly.",
  "The cheapest option is not always the best technical choice (control, compliance, effort).",
];

// Calculates all five options for one workload.
export function calculateAllCosts(workload) {
  const onDemand = calculateOnDemandIaas(workload);
  const paas = calculatePaas(workload);

  const options = [
    onDemand.option,
    calculateReservedIaas(workload),
    paas.option,
    calculateSaas(workload),
    calculateOnPremise(workload),
  ];

  const cheapest = options.reduce((lowest, option) => (option.total < lowest.total ? option : lowest));

  return {
    options,
    cheapestKey: cheapest.key,
    assumptions: COST_ASSUMPTIONS,
    onDemandScaling: onDemand.simulation,
    paasScaling: paas.simulation,
  };
}
