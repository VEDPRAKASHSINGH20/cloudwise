import { neon } from "@neondatabase/serverless";

// Returns a SQL function connected to Neon.
// The connection string comes from the DATABASE_URL environment variable,
// so no password is ever written in the code.
export function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. See .env.example");
  }
  return neon(process.env.DATABASE_URL);
}
