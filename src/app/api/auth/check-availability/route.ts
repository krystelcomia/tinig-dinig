import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, user as userTable } from "@/db";

const CheckSchema = z.object({
  email: z.string().email().optional(),
  username: z.string().min(2).optional(),
  studentId: z.string().min(2).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CheckSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid check payload" }, { status: 400 });
    }

    const db = getDb();
    const conflicts = {
      email: false,
      username: false,
      studentId: false,
    };

    const tasks: Promise<void>[] = [];

    if (parsed.data.email) {
      const normalizedEmail = parsed.data.email.trim().toLowerCase();
      tasks.push(
        db
          .select({ id: userTable.id })
          .from(userTable)
          .where(eq(userTable.email, normalizedEmail))
          .limit(1)
          .then((rows) => {
            conflicts.email = rows.length > 0;
          })
      );
    }

    if (parsed.data.username) {
      const normalizedUsername = parsed.data.username.trim().toLowerCase();
      tasks.push(
        db
          .select({ id: userTable.id })
          .from(userTable)
          .where(eq(userTable.username, normalizedUsername))
          .limit(1)
          .then((rows) => {
            conflicts.username = rows.length > 0;
          })
      );
    }

    if (parsed.data.studentId) {
      const cleanId = parsed.data.studentId.trim();
      tasks.push(
        db
          .select({ id: userTable.id })
          .from(userTable)
          .where(eq(userTable.studentId, cleanId))
          .limit(1)
          .then((rows) => {
            conflicts.studentId = rows.length > 0;
          })
      );
    }

    await Promise.all(tasks);

    return NextResponse.json({
      available: !conflicts.email && !conflicts.username && !conflicts.studentId,
      conflicts,
    });
  } catch (error) {
    console.error("Availability check error:", error);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
