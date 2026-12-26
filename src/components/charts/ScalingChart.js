"use client";

import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatHour } from "../../lib/format.js";

// Instances needed vs instances available vs fixed peak provisioning.
// Red vertical lines mark SLA breach hours.
export default function ScalingChart({ scaling }) {
  const data = scaling.hourly.map((row) => ({
    hour: formatHour(row.hour),
    required: row.requiredInstances,
    available: row.availableInstances,
    fixed: scaling.fixedInstances,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
          <Tooltip />
          <Legend />
          {scaling.slaBreachHours.map((hour) => (
            <ReferenceLine key={hour} x={formatHour(hour)} stroke="#dc2626" strokeDasharray="4 2" />
          ))}
          <Line type="stepAfter" dataKey="required" name="Needed" stroke="#1d4ed8" strokeWidth={2} dot={false} />
          <Line type="stepAfter" dataKey="available" name="Available (after delay)" stroke="#059669" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="fixed" name="Fixed for peak" stroke="#64748b" strokeDasharray="6 4" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
