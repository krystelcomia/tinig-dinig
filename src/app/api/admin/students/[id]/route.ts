import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { getAdminStudentDetail } from "@/lib/queries/admin";
import {
  getDb,
  notifications,
  session as sessionTable,
  user as userTable,
} from "@/db";

const UpdateStudentSchema = z.object({
  accountStatus: z.enum(["active", "deactivated"]).optional(),
  reason: z.string().max(400).optional().nullable(),
  assignedAdminId: z.string().optional().nullable(),
  gradeOrSection: z.string().trim().max(80).optional().nullable(),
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
    const parsed = UpdateStudentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    const db = getDb();
    const [target] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        role: userTable.role,
        accountStatus: userTable.accountStatus,
        assignedAdminId: userTable.assignedAdminId,
        gradeOrSection: userTable.gradeOrSection,
      })
      .from(userTable)
      .where(and(eq(userTable.id, id), eq(userTable.role, "student")))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: "Hindi natagpuan ang mag-aaral." }, { status: 404 });
    }

    const updates: Record<string, unknown> = { updatedAt: new Date() };

    if (parsed.data.accountStatus !== undefined) {
      const isDeactivating = parsed.data.accountStatus === "deactivated";
      updates.accountStatus = parsed.data.accountStatus;
      updates.banned = isDeactivating;
      updates.banReason = isDeactivating
        ? parsed.data.reason?.trim() || "Deactivated by administrator."
        : null;
    }

    let nextAdminName: string | null = null;
    if (parsed.data.assignedAdminId !== undefined) {
      if (parsed.data.assignedAdminId === null || parsed.data.assignedAdminId === "") {
        updates.assignedAdminId = null;
      } else {
        const [assignedAdmin] = await db
          .select({ id: userTable.id, name: userTable.name })
          .from(userTable)
          .where(
            and(
              eq(userTable.id, parsed.data.assignedAdminId),
              eq(userTable.role, "admin")
            )
          )
          .limit(1);
        if (!assignedAdmin) {
          return NextResponse.json(
            { error: "Hindi natagpuan ang tagapangasiwa." },
            { status: 400 }
          );
        }
        updates.assignedAdminId = assignedAdmin.id;
        nextAdminName = assignedAdmin.name;
      }
    }

    if (parsed.data.gradeOrSection !== undefined) {
      updates.gradeOrSection = parsed.data.gradeOrSection || null;
    }

    await db.update(userTable).set(updates).where(eq(userTable.id, id));

    if (parsed.data.accountStatus === "deactivated") {
      // Immediately terminate active sessions for deactivated accounts
      await db.delete(sessionTable).where(eq(sessionTable.userId, id));
    }

    if (parsed.data.accountStatus !== undefined) {
      const isDeactivating = parsed.data.accountStatus === "deactivated";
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
    }

    if (parsed.data.assignedAdminId !== undefined) {
      const linked = Boolean(updates.assignedAdminId);
      await logAdminAction({
        adminId: user.id,
        adminName: user.name,
        action: linked ? "STUDENT_LINKED" : "STUDENT_UNLINKED",
        entityType: "student",
        entityId: target.id,
        entityLabel: target.name,
        details: {
          assignedAdminId: updates.assignedAdminId ?? null,
          assignedAdminName: nextAdminName,
        },
      });

      if (linked && nextAdminName) {
        await db.insert(notifications).values({
          userId: target.id,
          type: "account_linked",
          title: "Nakakonektang Tagapangasiwa",
          message: `Ang iyong student account ay ikinonekta sa tagapangasiwang si ${nextAdminName}.`,
          linkUrl: "/dashboard",
        });
      }
    }

    return NextResponse.json({
      ok: true,
      accountStatus:
        (updates.accountStatus as string | undefined) ?? target.accountStatus,
      assignedAdminId:
        updates.assignedAdminId !== undefined
          ? (updates.assignedAdminId as string | null)
          : target.assignedAdminId,
      assignedAdminName: nextAdminName,
      gradeOrSection:
        updates.gradeOrSection !== undefined
          ? (updates.gradeOrSection as string | null)
          : target.gradeOrSection,
    });
  } catch (error) {
    console.error("Update student error:", error);
    return NextResponse.json(
      { error: "Nabigo sa pag-update ng mag-aaral." },
      { status: 500 }
    );
  }
}
