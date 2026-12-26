-- Run this once in the Neon SQL Editor.
CREATE TABLE IF NOT EXISTS scenarios (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  workload        JSONB NOT NULL,   -- the workload input
  recommendation  JSONB NOT NULL,   -- service + deployment model and reasons
  costs           JSONB NOT NULL,   -- five-option cost breakdown
  scaling         JSONB NOT NULL,   -- 24-hour scaling simulation
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS scenarios_created_at_idx ON scenarios (created_at DESC);
