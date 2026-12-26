import { NextResponse } from "next/server";
import { parseWorkloadDescription } from "../../../services/workloadParser.js";

export const dynamic = "force-dynamic";

// POST /api/parse-workload   body: { "description": "plain English text" }
// Returns { source: "ai" | "rules", fields: {...} } to pre-fill the workload form.
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const description = typeof body?.description === "string" ? body.description.trim() : "";
  if (description.length < 5 || description.length > 1000) {
    return NextResponse.json(
      { error: "Describe the workload in 5 to 1000 characters.", details: [{ field: "description", message: "Description must be 5 to 1000 characters." }] },
      { status: 422 }
    );
  }

  try {
    const result = await parseWorkloadDescription(description);
    return NextResponse.json(result);
  } catch (error) {
    console.error("Parse workload failed:", error);
    return NextResponse.json({ error: "Could not read the description." }, { status: 500 });
  }
}
