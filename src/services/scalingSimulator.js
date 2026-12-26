import { CLOUD_CONFIG } from "../config/cloudConfig.js";
import { roundTo } from "../lib/numbers.js";

// Official formula:
// instances = ceiling(requests per second / (instance capacity x target utilisation)),
// and never below the minimum number of instances.
export function calculateInstancesNeeded(requestsPerSecond, instanceCapacityRps) {
  const usableCapacity = instanceCapacityRps * CLOUD_CONFIG.targetUtilisation;
  // toFixed removes tiny floating point errors (e.g. 4.0000000001 would wrongly give 5)
  const ratio = Number((requestsPerSecond / usableCapacity).toFixed(9));
  return Math.max(CLOUD_CONFIG.minimumInstances, Math.ceil(ratio));
}

// SCALING POLICY (explained in simple words):
// - Scale UP is delayed: instances requested in hour H serve traffic only from hour H+delay.
//   So the instances available now are limited by what was needed "delay" hours ago.
// - Scale DOWN is immediate: if traffic falls, extra instances are removed right away.
// - Hour 0 is a "warm start": we assume the system was already sized for hour 0.
// Putting it together: available(h) = lowest "needed" value in the window [h - delay, h].
export function calculateAvailableInstances(requiredPerHour, hour) {
  const windowStart = Math.max(0, hour - CLOUD_CONFIG.scaleUpDelayHours);
  const recentRequirements = requiredPerHour.slice(windowStart, hour + 1);
  return Math.max(CLOUD_CONFIG.minimumInstances, Math.min(...recentRequirements));
}

// Runs the 24-hour simulation for one instance type.
export function simulateScaling({ trafficCurve, instanceCapacityRps, pricePerHour }) {
  const requiredPerHour = trafficCurve.map((rps) => calculateInstancesNeeded(rps, instanceCapacityRps));

  const hourly = trafficCurve.map((rps, hour) => {
    const requiredInstances = requiredPerHour[hour];
    const availableInstances = calculateAvailableInstances(requiredPerHour, hour);
    return {
      hour,
      requestsPerSecond: rps,
      requiredInstances,
      availableInstances,
      // capacity at the 70% target, and utilisation measured against full capacity
      targetCapacityRps: roundTo(availableInstances * instanceCapacityRps * CLOUD_CONFIG.targetUtilisation, 2),
      utilisationPercent: roundTo((rps / (availableInstances * instanceCapacityRps)) * 100, 1),
      // SLA breach = fewer instances running than the formula says we need
      slaBreach: availableInstances < requiredInstances,
    };
  });

  const slaBreachHours = hourly.filter((row) => row.slaBreach).map((row) => row.hour);

  // Fixed provisioning: buy enough instances for the PEAK hour and keep them all day.
  const peakRps = Math.max(...trafficCurve);
  const fixedInstances = Math.max(...requiredPerHour);

  const neededInstanceHours = requiredPerHour.reduce((sum, count) => sum + count, 0);
  const runningInstanceHours = hourly.reduce((sum, row) => sum + row.availableInstances, 0);
  const fixedInstanceHours = fixedInstances * CLOUD_CONFIG.hoursPerDay;

  // Waste = share of the fixed capacity that the traffic did not actually need.
  const wastePercent = ((fixedInstanceHours - neededInstanceHours) / fixedInstanceHours) * 100;

  // Fixed plan pays for every instance for all 720 hours; elastic plan pays for what runs.
  const fixedMonthlyCost = fixedInstances * pricePerHour * CLOUD_CONFIG.hoursPerMonth;
  const elasticMonthlyCost = runningInstanceHours * pricePerHour * CLOUD_CONFIG.daysPerMonth;
  const monthlySavings = fixedMonthlyCost - elasticMonthlyCost;

  return {
    instanceCapacityRps,
    pricePerHour,
    peakRps,
    fixedInstances,
    hourly,
    slaBreachHours,
    slaBreachCount: slaBreachHours.length,
    neededInstanceHoursPerDay: neededInstanceHours,
    runningInstanceHoursPerDay: runningInstanceHours,
    fixedInstanceHoursPerDay: fixedInstanceHours,
    overProvisioningWastePercent: roundTo(wastePercent, 2),
    fixedMonthlyCost: roundTo(fixedMonthlyCost),
    elasticMonthlyCost: roundTo(elasticMonthlyCost),
    monthlySavings: roundTo(monthlySavings),
    savingsPercent: fixedMonthlyCost === 0 ? 0 : roundTo((monthlySavings / fixedMonthlyCost) * 100, 2),
    policy: [
      `Instances needed = ceiling(requests per second / (capacity x ${Math.round(CLOUD_CONFIG.targetUtilisation * 100)}%)), minimum ${CLOUD_CONFIG.minimumInstances}.`,
      `Scale-up is delayed by ${CLOUD_CONFIG.scaleUpDelayHours} hour(s): new instances serve traffic only from the next hour.`,
      "Scale-down is immediate, so instance count never rises above what the current hour needs.",
      "Hour 0 is a warm start: the system is assumed to be already sized for hour 0.",
      "An hour is an SLA breach when available instances are fewer than required instances.",
    ],
  };
}
