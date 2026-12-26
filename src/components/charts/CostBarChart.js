"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompactRupees, formatRupees } from "../../lib/format.js";

// Stacked bars: compute + storage + transfer for each of the five options.
export default function CostBarChart({ options }) {
  const data = options.map((option) => ({
    name: option.label,
    Compute: option.compute,
    Storage: option.storage,
    Transfer: option.transfer,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
          <YAxis tickFormatter={formatCompactRupees} tick={{ fontSize: 11 }} width={56} />
          <Tooltip formatter={(value) => formatRupees(value)} />
          <Legend />
          <Bar dataKey="Compute" stackId="cost" fill="#1d4ed8" />
          <Bar dataKey="Storage" stackId="cost" fill="#0891b2" />
          <Bar dataKey="Transfer" stackId="cost" fill="#94a3b8" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
