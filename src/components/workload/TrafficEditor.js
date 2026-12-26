"use client";

import TrafficChart from "../charts/TrafficChart.js";
import { formatHour } from "../../lib/format.js";

// 24 editable boxes (one per hour) plus a live preview chart.
// values = array of 24 strings, errors = object like { "trafficCurve[3]": "message" }
export default function TrafficEditor({ values, errors, onChange }) {
  const previewValues = values.map((text) => {
    const number = Number(text);
    return Number.isFinite(number) && text.trim() !== "" ? number : 0;
  });

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {values.map((text, hour) => {
          const error = errors[`trafficCurve[${hour}]`];
          return (
            <div key={hour}>
              <label className="mb-0.5 block text-xs text-slate-600" htmlFor={`hour-${hour}`}>
                {formatHour(hour)}
              </label>
              <input
                id={`hour-${hour}`}
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={text}
                onChange={(event) => onChange(hour, event.target.value)}
                className={`field-input ${error ? "field-input-error" : ""}`}
                aria-invalid={Boolean(error)}
                title={error || ""}
              />
              {error && <p className="mt-0.5 text-xs text-red-600">{error}</p>}
            </div>
          );
        })}
      </div>
      <div className="mt-4">
        <p className="mb-1 text-xs text-slate-500">Preview (requests per second)</p>
        <TrafficChart values={previewValues} />
      </div>
    </div>
  );
}
