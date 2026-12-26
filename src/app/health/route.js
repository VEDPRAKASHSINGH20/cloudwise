import { NextResponse } from "next/server";

// Always run on request (never cached), so the commit is always current.
export const dynamic = "force-dynamic";

// GET /health
// ROLL_NO is set in the Vercel environment variables.
// Vercel fills VERCEL_GIT_COMMIT_SHA automatically on every deploy.
export function GET() {
  const fullCommit = process.env.VERCEL_GIT_COMMIT_SHA || process.env.COMMIT_HASH || "unknown";

  return NextResponse.json({
    roll_no: process.env.ROLL_NO || "ROLL_NO_NOT_SET",
    problem: 2,
    commit: fullCommit === "unknown" ? fullCommit : fullCommit.slice(0, 7),
  });
}
