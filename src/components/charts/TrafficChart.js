"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatHour } from "../../lib/format.js";

// values = array of 24 requests-per-second numbers
export default function TrafficChart({ values }) {
  const data = values.map((rps, hour) => ({ hour: formatHour(hour), rps }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
          <YAxis tick={{ fontSize: 11 }} width={40} />
          <Tooltip formatter={(value) => [`${value} req/s`, "Traffic"]} />
          <Area type="monotone" dataKey="rps" stroke="#1d4ed8" fill="#dbeafe" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
