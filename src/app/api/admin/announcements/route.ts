import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { announcements, getDb, notifications, user as userTable } from "@/db";

const AnnouncementSchema = z.object({
  title: z.string().trim().min(3, "Kinakailangan ang pamagat ng anunsyo.").max(180),
  body: z.string().trim().min(10, "Kinakailangan ang nilalaman ng anunsyo.").max(2000),
  targetGroup: z.enum(["all_students", "active_students"]).default("active_students"),
});

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const raw = await request.json();
    const parsed = AnnouncementSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Hindi wastong anunsyo." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(announcements)
      .values({
        title: parsed.data.title,
        body: parsed.data.body,
        targetGroup: parsed.data.targetGroup,
        createdById: user.id,
      })
      .returning();

    const targetCondition =
      parsed.data.targetGroup === "active_students"
        ? and(eq(userTable.role, "student"), eq(userTable.accountStatus, "active"))
        : eq(userTable.role, "student");

    const students = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(targetCondition);

    if (students.length > 0) {
      await db.insert(notifications).values(
        students.map((s) => ({
          userId: s.id,
          type: "announcement",
          title: created.title,
          message: created.body,
          linkUrl: "/notifications",
          announcementId: created.id,
        }))
      );
    }

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: "ANNOUNCEMENT_PUBLISHED",
      entityType: "announcement",
      entityId: created.id,
      entityLabel: created.title,
      details: {
        targetGroup: created.targetGroup,
        recipientsCount: students.length,
      },
    });

    return NextResponse.json(
      { announcement: created, recipientsCount: students.length },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create announcement error:", error);
    return NextResponse.json(
      { error: "Nabigo sa paglalathala ng anunsyo." },
      { status: 500 }
    );
  }
}
