import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export async function GET() {
  await connection();
  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    return Response.json({ ok: true, service: "tinig-dinig" });
  } catch (error) {
    console.error("Health check error:", error);
    return Response.json({ ok: false, error: "Database unavailable" }, { status: 500 });
  }
}
