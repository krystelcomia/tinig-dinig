import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";

const LogImpersonationSchema = z.object({
  phase: z.enum(["start", "stop"]),
  studentId: z.string(),
  studentName: z.string(),
});

export async function POST(request: Request) {
  const admin = await getApiUser(request);
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const raw = await request.json();
    const parsed = LogImpersonationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid log payload" }, { status: 400 });
    }

    await logAdminAction({
      adminId: admin.id,
      adminName: admin.name,
      action:
        parsed.data.phase === "start"
          ? "ADMIN_STUDENT_VIEW_START"
          : "ADMIN_STUDENT_VIEW_STOP",
      entityType: "student",
      entityId: parsed.data.studentId,
      entityLabel: parsed.data.studentName,
      details: { phase: parsed.data.phase },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to log preview" }, { status: 500 });
  }
}
