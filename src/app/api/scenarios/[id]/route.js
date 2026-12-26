import { NextResponse } from "next/server";
import { deleteScenario, getScenario, isValidScenarioId } from "../../../../services/scenarioService.js";

export const dynamic = "force-dynamic";

// GET /api/scenarios/{id} -> one full saved scenario
export async function GET(request, { params }) {
  if (!isValidScenarioId(params.id)) {
    return NextResponse.json({ error: "Scenario id is not valid." }, { status: 400 });
  }
  try {
    const scenario = await getScenario(params.id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json(scenario);
  } catch (error) {
    console.error("Get scenario failed:", error);
    return NextResponse.json({ error: "Could not load the scenario." }, { status: 500 });
  }
}

// DELETE /api/scenarios/{id}
export async function DELETE(request, { params }) {
  if (!isValidScenarioId(params.id)) {
    return NextResponse.json({ error: "Scenario id is not valid." }, { status: 400 });
  }
  try {
    const wasDeleted = await deleteScenario(params.id);
    if (!wasDeleted) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id: params.id });
  } catch (error) {
    console.error("Delete scenario failed:", error);
    return NextResponse.json({ error: "Could not delete the scenario." }, { status: 500 });
  }
}
