"use client";

import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompactRupees, formatRupees } from "../../lib/format.js";

// Cumulative money spent: cloud (straight line) vs on-premise (starts high at month 0).
export default function BreakEvenChart({ breakEven }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <LineChart data={breakEven.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="month" tick={{ fontSize: 11 }} label={{ value: "Month", position: "insideBottom", offset: -2, fontSize: 11 }} />
          <YAxis tickFormatter={formatCompactRupees} tick={{ fontSize: 11 }} width={56} />
          <Tooltip formatter={(value) => formatRupees(value)} labelFormatter={(month) => `Month ${month}`} />
          <Legend verticalAlign="top" />
          {breakEven.breakEvenMonth !== null && (
            <ReferenceLine x={breakEven.breakEvenMonth} stroke="#dc2626" strokeDasharray="4 2" label={{ value: "Break-even", fontSize: 11, fill: "#dc2626" }} />
          )}
          <Line type="monotone" dataKey="cloud" name={breakEven.comparedAgainst} stroke="#1d4ed8" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="onPremise" name="On-premise" stroke="#ea580c" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
