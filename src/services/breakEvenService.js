import { RATE_CARD } from "../config/rateCard.js";
import { roundTo } from "../lib/numbers.js";

const MONTHS_TO_SHOW = 60;

// BONUS 1: in which month does on-premise become cheaper than cloud?
//
// Cloud cost grows by the same amount every month (pay-as-you-go).
// On-premise has a big payment on day one (the hardware) and then a smaller monthly cost.
// So we compare CUMULATIVE cash spent after each month, not the amortised monthly figure.
export function calculateBreakEven(workload, costOptions) {
  const onPremise = costOptions.find((option) => option.key === "on-premise");
  const cloudOptions = costOptions.filter((option) => option.key !== "on-premise");
  const cheapestCloud = cloudOptions.reduce((lowest, option) => (option.total < lowest.total ? option : lowest));

  const upfrontCost = onPremise.details.upfrontHardwareCost;
  // Running cost per month = maintenance + storage + transfer (hardware is already paid upfront)
  const onPremiseRunningPerMonth = onPremise.details.maintenancePerMonth + onPremise.storage + onPremise.transfer;
  const cloudPerMonth = cheapestCloud.total;

  const series = [];
  let breakEvenMonth = null;

  for (let month = 0; month <= MONTHS_TO_SHOW; month++) {
    const cloudCumulative = cloudPerMonth * month;
    const onPremiseCumulative = upfrontCost + onPremiseRunningPerMonth * month;
    series.push({
      month,
      cloud: roundTo(cloudCumulative),
      onPremise: roundTo(onPremiseCumulative),
    });
    if (breakEvenMonth === null && month > 0 && onPremiseCumulative < cloudCumulative) {
      breakEvenMonth = month;
    }
  }

  const message =
    breakEvenMonth === null
      ? `On-premise does not become cheaper than ${cheapestCloud.label} within ${MONTHS_TO_SHOW} months.`
      : `On-premise becomes cheaper than ${cheapestCloud.label} in month ${breakEvenMonth}.`;

  return {
    comparedAgainst: cheapestCloud.label,
    cloudPerMonth: roundTo(cloudPerMonth),
    upfrontCost,
    onPremiseRunningPerMonth: roundTo(onPremiseRunningPerMonth),
    breakEvenMonth,
    monthsShown: MONTHS_TO_SHOW,
    message,
    series,
  };
}
