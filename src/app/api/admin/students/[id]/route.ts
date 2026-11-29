import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { getAdminStudentDetail } from "@/lib/queries/admin";
import { getDb, session as sessionTable, user as userTable } from "@/db";

const UpdateStudentStatusSchema = z.object({
  accountStatus: z.enum(["active", "deactivated"]),
  reason: z.string().max(400).optional().nullable(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { id } = await context.params;
  const detail = await getAdminStudentDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "Hindi natagpuan ang mag-aaral." }, { status: 404 });
  }

  return NextResponse.json(detail);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const raw = await request.json();
    const parsed = UpdateStudentStatusSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
    }

    const db = getDb();
    const [target] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        role: userTable.role,
        accountStatus: userTable.accountStatus,
      })
      .from(userTable)
      .where(and(eq(userTable.id, id), eq(userTable.role, "student")))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: "Hindi natagpuan ang mag-aaral." }, { status: 404 });
    }

    const isDeactivating = parsed.data.accountStatus === "deactivated";

    await db
      .update(userTable)
      .set({
        accountStatus: parsed.data.accountStatus,
        banned: isDeactivating,
        banReason: isDeactivating
          ? parsed.data.reason?.trim() || "Deactivated by administrator."
          : null,
        updatedAt: new Date(),
      })
      .where(eq(userTable.id, id));

    if (isDeactivating) {
      // Immediately terminate active sessions for deactivated accounts
      await db.delete(sessionTable).where(eq(sessionTable.userId, id));
    }

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: isDeactivating ? "STUDENT_DEACTIVATED" : "STUDENT_REACTIVATED",
      entityType: "student",
      entityId: target.id,
      entityLabel: target.name,
      details: {
        email: target.email,
        reason: parsed.data.reason ?? null,
      },
    });

    return NextResponse.json({
      ok: true,
      accountStatus: parsed.data.accountStatus,
    });
  } catch (error) {
    console.error("Update student status error:", error);
    return NextResponse.json(
      { error: "Nabigo sa pag-update ng katayuan ng mag-aaral." },
      { status: 500 }
    );
  }
}
