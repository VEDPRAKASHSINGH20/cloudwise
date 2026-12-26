// Display helpers (used only by the UI).

export function formatRupees(amount) {
  return "₹" + Number(amount).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function formatCompactRupees(amount) {
  return "₹" + new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(amount);
}

export function formatNumber(value) {
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function formatHour(hour) {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatDate(isoString) {
  return new Date(isoString).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function averageOf(values) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

// Saved scenarios keep the summary inside "costs"; fresh estimates have it at the top level.
export function getSummary(data) {
  return data.summary || data.costs.summary;
}
