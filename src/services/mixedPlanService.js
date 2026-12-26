import { CLOUD_CONFIG } from "../config/cloudConfig.js";
import { RATE_CARD } from "../config/rateCard.js";
import { roundTo } from "../lib/numbers.js";
import { simulateScaling } from "./scalingSimulator.js";
import { calculateStorageCost, calculateTransferCost } from "./costCalculator.js";

// BONUS 2: reserved instances for the base load + on-demand instances for the peaks.
//
// Idea: a reserved instance is cheap per hour (40% off) but we pay for all 720 hours.
// An on-demand instance costs more per hour but we pay only for the hours it runs.
// So: if an instance is needed for MANY hours, reserve it; if only for a FEW hours, rent on demand.
//
// Algorithm (brute force, easy to explain):
// for every VM size, for every possible number of reserved instances (0 .. peak),
// work out the total monthly cost and keep the cheapest.
export function calculateMixedPlan(workload) {
  let best = null;

  for (const [sizeKey, vm] of Object.entries(RATE_CARD.iaasVms)) {
    const simulation = simulateScaling({
      trafficCurve: workload.trafficCurve,
      instanceCapacityRps: vm.capacityRps,
      pricePerHour: vm.pricePerHour,
    });
    const runningPerHour = simulation.hourly.map((row) => row.availableInstances);
    const peakInstances = Math.max(...runningPerHour);
    const reservedPrice = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);

    for (let reserved = 0; reserved <= peakInstances; reserved++) {
      const reservedCost = reserved * reservedPrice * CLOUD_CONFIG.hoursPerMonth;

      // Only the instances ABOVE the reserved count are rented on demand each hour.
      const onDemandHoursPerDay = runningPerHour.reduce((sum, running) => sum + Math.max(0, running - reserved), 0);
      const onDemandCost = onDemandHoursPerDay * vm.pricePerHour * CLOUD_CONFIG.daysPerMonth;

      const compute = reservedCost + onDemandCost;
      if (best === null || compute < best.compute) {
        best = { sizeKey, vm, reserved, peakInstances, runningPerHour, reservedCost, onDemandCost, compute, onDemandHoursPerDay };
      }
    }
  }

  const storage = calculateStorageCost(workload.storageGb);
  const transfer = calculateTransferCost(workload.dataOutGb);

  return {
    vmSize: best.sizeKey,
    vmLabel: best.vm.label,
    reservedInstances: best.reserved,
    peakInstances: best.peakInstances,
    onDemandInstanceHoursPerMonth: best.onDemandHoursPerDay * CLOUD_CONFIG.daysPerMonth,
    reservedCost: roundTo(best.reservedCost),
    onDemandCost: roundTo(best.onDemandCost),
    compute: roundTo(best.compute),
    storage,
    transfer,
    total: roundTo(best.compute + storage + transfer),
    hourly: best.runningPerHour.map((running, hour) => ({
      hour,
      reserved: Math.min(running, best.reserved),
      onDemand: Math.max(0, running - best.reserved),
    })),
  };
}
