import { NextResponse } from "next/server";
import { validateWorkload } from "../../../lib/validations.js";
import { buildEstimate } from "../../../services/estimateService.js";

export const dynamic = "force-dynamic";

// POST /api/estimate
// 200 = success, 400 = body is not valid JSON, 422 = JSON is valid but inputs are wrong, 500 = our bug.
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

  try {
    return NextResponse.json(buildEstimate(workload), { status: 200 });
  } catch (error) {
    console.error("Estimate failed:", error);
    return NextResponse.json({ error: "Could not calculate the estimate." }, { status: 500 });
  }
}
