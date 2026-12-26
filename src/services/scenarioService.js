import { getSql } from "../lib/db.js";
import { buildEstimate } from "./estimateService.js";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidScenarioId(id) {
  return UUID_PATTERN.test(id);
}

// Creates the table if it does not exist yet (same SQL as db/schema.sql).
// Cheap to repeat, and it means a forgotten schema step does not break the app.
async function ensureTable(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      workload JSONB NOT NULL,
      recommendation JSONB NOT NULL,
      costs JSONB NOT NULL,
      scaling JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;
}

// Turns a database row into the JSON the API returns.
function rowToScenario(row) {
  return {
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    workload: row.workload,
    recommendation: row.recommendation,
    costs: row.costs,
    scaling: row.scaling,
  };
}

// Saves a validated workload together with its calculated results.
export async function createScenario(scenarioName, workload) {
  const sql = getSql();
  await ensureTable(sql);

  const estimate = buildEstimate(workload);
  // The summary is stored inside "costs" so the list and compare pages can read it quickly.
  const costsToStore = { ...estimate.costs, summary: estimate.summary };

  const rows = await sql`
    INSERT INTO scenarios (name, workload, recommendation, costs, scaling)
    VALUES (
      ${scenarioName},
      ${JSON.stringify(estimate.workload)}::jsonb,
      ${JSON.stringify(estimate.recommendation)}::jsonb,
      ${JSON.stringify(costsToStore)}::jsonb,
      ${JSON.stringify(estimate.scaling)}::jsonb
    )
    RETURNING *`;
  return rowToScenario(rows[0]);
}

// Short list for the Saved Scenarios page (newest first).
export async function listScenarios() {
  const sql = getSql();
  await ensureTable(sql);

  const rows = await sql`
    SELECT id, name, created_at,
           workload->>'users' AS users,
           recommendation->>'serviceModel' AS service_model,
           recommendation->>'deploymentModel' AS deployment_model,
           costs->'summary'->>'cheapestOption' AS cheapest_option,
           costs->'summary'->>'cheapestMonthlyTotal' AS cheapest_monthly_total
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100`;

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    createdAt: row.created_at,
    users: Number(row.users),
    serviceModel: row.service_model,
    deploymentModel: row.deployment_model,
    cheapestOption: row.cheapest_option,
    cheapestMonthlyTotal: Number(row.cheapest_monthly_total),
  }));
}

// Returns the full scenario, or null if the id does not exist.
export async function getScenario(id) {
  const sql = getSql();
  await ensureTable(sql);
  const rows = await sql`SELECT * FROM scenarios WHERE id = ${id}`;
  return rows.length === 0 ? null : rowToScenario(rows[0]);
}

// Returns true if a row was deleted.
export async function deleteScenario(id) {
  const sql = getSql();
  await ensureTable(sql);
  const rows = await sql`DELETE FROM scenarios WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}
