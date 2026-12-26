import { NextResponse } from "next/server";
import { validateWorkload } from "../../../lib/validations.js";
import { createScenario, listScenarios } from "../../../services/scenarioService.js";

export const dynamic = "force-dynamic";

// GET /api/scenarios -> list of saved scenarios (newest first)
export async function GET() {
  try {
    return NextResponse.json({ scenarios: await listScenarios() });
  } catch (error) {
    console.error("List scenarios failed:", error);
    return NextResponse.json({ error: "Could not load saved scenarios." }, { status: 500 });
  }
}

// POST /api/scenarios
// Body = the workload JSON (same as /api/estimate) plus an optional "scenarioName".
// 201 = saved, 400 = bad JSON, 422 = invalid inputs.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const { valid, errors, workload } = validateWorkload(body);
  if (!valid) {
    return NextResponse.json({ error: "Validation failed.", details: errors }, { status: 422 });
  }

  const scenarioName =
    typeof body.scenarioName === "string" && body.scenarioName.trim() !== "" ? body.scenarioName.trim().slice(0, 80) : workload.name;

  try {
    const scenario = await createScenario(scenarioName, workload);
    return NextResponse.json({ ...scenario, shareUrl: `/scenario/${scenario.id}` }, { status: 201 });
  } catch (error) {
    console.error("Create scenario failed:", error);
    return NextResponse.json({ error: "Could not save the scenario." }, { status: 500 });
  }
}
