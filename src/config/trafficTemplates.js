// Ready-made 24-hour traffic curves (requests per second for hours 0..23).
// These are example shapes chosen by us, not official values.

export const TRAFFIC_TEMPLATES = {
  "college-erp": {
    label: "College ERP",
    description: "Busy during college hours, quiet at night.",
    curve: [5, 3, 2, 2, 2, 4, 10, 40, 120, 180, 200, 190, 150, 170, 180, 160, 100, 60, 30, 20, 15, 10, 8, 6],
  },
  "food-delivery": {
    label: "Food delivery",
    description: "Sharp peaks at lunch and dinner.",
    curve: [20, 10, 5, 3, 3, 5, 15, 40, 60, 50, 80, 200, 260, 180, 90, 70, 100, 180, 300, 350, 280, 160, 80, 40],
  },
  "e-commerce": {
    label: "E-commerce",
    description: "Steady daytime traffic with an evening sale peak.",
    curve: [30, 20, 15, 10, 10, 15, 30, 60, 100, 140, 160, 170, 180, 170, 160, 150, 160, 180, 220, 260, 300, 240, 120, 60],
  },
  custom: {
    label: "Custom workload",
    description: "Flat starting curve. Edit all 24 values yourself.",
    curve: Array(24).fill(50),
  },
};
