"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatHour } from "../../lib/format.js";

// Per hour: how many instances are reserved and how many are rented on demand.
export default function MixedPlanChart({ hourly }) {
  const data = hourly.map((row) => ({
    hour: formatHour(row.hour),
    Reserved: row.reserved,
    "On-demand": row.onDemand,
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} width={32} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Reserved" stackId="plan" fill="#1d4ed8" />
          <Bar dataKey="On-demand" stackId="plan" fill="#f59e0b" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
