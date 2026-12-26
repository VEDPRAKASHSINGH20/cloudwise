"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatHour } from "../../lib/format.js";

// Two traffic curves on one chart (used by the Compare page).
export default function TrafficCompareChart({ nameA, curveA, nameB, curveB }) {
  const data = curveA.map((rps, hour) => ({ hour: formatHour(hour), a: rps, b: curveB[hour] }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={2} />
          <YAxis tick={{ fontSize: 11 }} width={40} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="a" name={nameA} stroke="#1d4ed8" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="b" name={nameB} stroke="#ea580c" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
