// ABES CLOUD RATE CARD (fictional). All amounts are in rupees.
// Source: Problem 2 PDF, page 1. Nothing here is ever really charged.

export const RATE_CARD = {
  // IaaS virtual machines (price per hour, capacity in requests/second)
  iaasVms: {
    small: { label: "VM Small (2 vCPU, 4 GB)", pricePerHour: 4, capacityRps: 100 },
    medium: { label: "VM Medium (4 vCPU, 8 GB)", pricePerHour: 8, capacityRps: 200 },
    large: { label: "VM Large (8 vCPU, 16 GB)", pricePerHour: 16, capacityRps: 400 },
  },

  // Reserved IaaS: 40% off, but charged for ALL 720 hours of the month.
  reservedDiscount: 0.4,

  // PaaS app instance
  paas: { pricePerHour: 6, capacityRps: 150 },

  // SaaS subscription (capacity is unlimited)
  saas: { pricePerUserPerMonth: 150 },

  // On-premise server (same as a VM Large)
  onPremise: {
    hardwareCost: 240000, // one-time, spread over 36 months
    amortisationMonths: 36,
    maintenancePerMonth: 3000, // power and upkeep
    capacityRps: 400,
  },

  storagePerGbMonth: 2,
  dataTransferOutPerGb: 5,
};
