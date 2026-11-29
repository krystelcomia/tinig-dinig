import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

let _pool: Pool | null = null;
let _db: NodePgDatabase<typeof schema> | null = null;

/**
 * Returns the shared PostgreSQL connection pool, registering it with Vercel Fluid Compute
 * so idle connections close cleanly before the function suspends.
 */
export function getPool(): Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not configured in the environment.");
    }
    _pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 20_000,
    });
    attachDatabasePool(_pool);
  }
  return _pool;
}

/**
 * Returns the lazy-initialized Drizzle ORM database client bound to Tinig-Dinig's schema.
 */
export function getDb(): NodePgDatabase<typeof schema> {
  if (!_db) {
    _db = drizzle(getPool(), { schema });
  }
  return _db;
}

export * from "./schema";
