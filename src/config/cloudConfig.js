// OFFICIAL SYSTEM PARAMETERS (Problem 2 PDF, page 1).
// Every student uses the same values. Change them ONLY here.

export const CLOUD_CONFIG = {
  // Each instance should run at 70% of its capacity (the rest is headroom).
  targetUtilisation: 0.7,

  // There must always be at least this many instances running.
  minimumInstances: 1,

  // A newly requested instance serves traffic only from the NEXT hour.
  scaleUpDelayHours: 1,

  // Monthly billing period: 30 days x 24 hours = 720 hours.
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720,
};
