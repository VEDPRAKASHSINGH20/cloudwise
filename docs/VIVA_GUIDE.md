# Viva guide (read this before the evaluation)

## 30-second explanation
CloudWise takes a startup's workload (users, 24-hour traffic, storage, transfer, OS control, campus rule),
recommends a service model and a deployment model using fixed rules, compares the monthly cost of five
options using the ABES rate card, and simulates auto-scaling hour by hour.

## Which file does what
| File | Job |
|---|---|
| `src/config/cloudConfig.js` | The official parameters (70%, minimum 1, delay 1 hour, 720 hours) |
| `src/config/rateCard.js` | All prices and capacities |
| `src/services/scalingSimulator.js` | Instances formula + hourly simulation + SLA breaches + waste + savings |
| `src/services/costCalculator.js` | Monthly cost of the five options |
| `src/services/recommendationService.js` | The rules (also shown on How We Decide) |
| `src/services/breakEvenService.js` | Bonus 1: cumulative cost, on-premise vs cloud |
| `src/services/mixedPlanService.js` | Bonus 2: cheapest reserved + on-demand mix |
| `src/services/workloadParser.js` | Bonus 4: plain-English to form values |
| `src/services/scenarioService.js` | Save, list, load, delete in Neon |
| `src/lib/validations.js` | Checks the workload JSON |
| `src/app/health/route.js` | GET /health |
| `src/app/api/*/route.js` | API endpoints (serverless functions) |

## Algorithms in simple words
- **Instances needed:** divide traffic by what one instance can safely handle (capacity x 70%), round up, never below 1.
- **Scale-up delay:** instances you ask for in hour H work only from hour H+1. So the instances running now are
  limited by what was needed one hour ago. Scale-down is immediate.
- **SLA breach:** an hour where running instances are fewer than needed.
- **Waste %:** how much of the "fixed for peak" capacity the traffic did not need.
- **Savings:** cost of fixed peak instances for 720 hours minus the cost of instances that actually ran.
- **On-premise:** hardware Rs 2,40,000 / 36 months + Rs 3,000 upkeep per month. Not a monthly payment of 2,40,000.
- **Break-even:** compare total cash spent: on-premise pays the hardware on day one, cloud grows every month.
- **Mixed plan:** try every number of reserved instances and keep the cheapest total.

## Likely live changes (and where)
| Request | Change |
|---|---|
| Change target utilisation to 80% | `targetUtilisation` in `cloudConfig.js` |
| Scale-up delay of 2 hours | `scaleUpDelayHours` in `cloudConfig.js` (formula already handles it) |
| Change a price | `rateCard.js` |
| New traffic template | `trafficTemplates.js` |
| Change the Hybrid threshold | `campusServerLimitRps` in `recommendationService.js` |
| Exclude storage/transfer for SaaS | `buildOption` / `calculateSaas` in `costCalculator.js` |

After a change run `npm test` (some expected numbers in tests depend on the parameters), commit, push, and Vercel redeploys.

## 800 users question
See README section 5. Short answer: free-tier limits and Neon wake-up time fail first; Vercel serverless functions scale out
automatically; the database is accessed over HTTPS so connections do not run out.
