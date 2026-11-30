import { NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { getAuth } from "@/lib/auth";
import { evaluatePasswordStrength } from "@/lib/constants";
import { getAdminAccountsList, getAdminStudentsList } from "@/lib/queries/admin";
import { getDb, notifications, user as userTable } from "@/db";

const CreateStudentByAdminSchema = z.object({
  name: z.string().trim().min(2, "Kinakailangan ang buong pangalan.").max(120),
  studentId: z.string().trim().min(2, "Kinakailangan ang Numero ng Mag-aaral.").max(64),
  email: z.string().trim().email("Maglagay ng wastong email."),
  username: z
    .string()
    .trim()
    .min(3, "Ang username ay dapat hindi bababa sa 3 karakter.")
    .max(30)
    .regex(
      /^[a-zA-Z0-9_.-]+$/,
      "Mga titik, numero, '.', '-', '_' lamang ang maaari sa username."
    ),
  gradeOrSection: z.string().trim().max(80).optional().nullable(),
  password: z.string().min(8, "Ang password ay dapat hindi bababa sa 8 karakter.").max(128),
  recoveryCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Ang recovery code ay dapat eksaktong 6 na numero.")
    .optional()
    .nullable(),
  assignedAdminId: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const admin = await getApiUser(request);
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("q") || "";
  const status = searchParams.get("status") || "all";

  const [students, admins] = await Promise.all([
    getAdminStudentsList(search, status),
    getAdminAccountsList(),
  ]);

  return NextResponse.json({
    students,
    admins,
    currentAdminId: admin.id,
  });
}

export async function POST(request: Request) {
  const admin = await getApiUser(request);
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const raw = await request.json();
    const parsed = CreateStudentByAdminSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Hindi wasto ang mga detalyeng inilagay.",
        },
        { status: 400 }
      );
    }

    const cleanEmail = parsed.data.email.toLowerCase();
    const cleanUsername = parsed.data.username.toLowerCase();
    const cleanStudentId = parsed.data.studentId.trim();

    if (!evaluatePasswordStrength(parsed.data.password).isValid) {
      return NextResponse.json(
        {
          error:
            "Ang password ay dapat may hindi bababa sa 8 karakter, may malaki at maliit na titik, at may numero.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const conflicts = await db
      .select({
        email: userTable.email,
        username: userTable.username,
        studentId: userTable.studentId,
      })
      .from(userTable)
      .where(
        or(
          eq(userTable.email, cleanEmail),
          eq(userTable.username, cleanUsername),
          eq(userTable.studentId, cleanStudentId)
        )
      )
      .limit(5);

    for (const row of conflicts) {
      if (row.email === cleanEmail) {
        return NextResponse.json(
          { error: "Ang email na ito ay nakarehistro na." },
          { status: 409 }
        );
      }
      if (row.username === cleanUsername) {
        return NextResponse.json(
          { error: "Ang username na ito ay ginagamit na." },
          { status: 409 }
        );
      }
      if (row.studentId === cleanStudentId) {
        return NextResponse.json(
          { error: "Ang Numero ng Mag-aaral na ito ay nakarehistro na." },
          { status: 409 }
        );
      }
    }

    let resolvedAdminId: string | null = admin.id;
    let resolvedAdminName: string | null = admin.name;
    if (parsed.data.assignedAdminId === null || parsed.data.assignedAdminId === "") {
      resolvedAdminId = null;
      resolvedAdminName = null;
    } else if (
      parsed.data.assignedAdminId &&
      parsed.data.assignedAdminId !== admin.id
    ) {
      const [foundAdmin] = await db
        .select({ id: userTable.id, name: userTable.name })
        .from(userTable)
        .where(
          and(
            eq(userTable.id, parsed.data.assignedAdminId),
            eq(userTable.role, "admin")
          )
        )
        .limit(1);
      if (!foundAdmin) {
        return NextResponse.json(
          { error: "Hindi natagpuan ang napiling tagapangasiwa." },
          { status: 400 }
        );
      }
      resolvedAdminId = foundAdmin.id;
      resolvedAdminName = foundAdmin.name;
    }

    const created = await getAuth().api.createUser({
      body: {
        email: cleanEmail,
        password: parsed.data.password,
        name: parsed.data.name,
        role: undefined,
        data: {
          username: cleanUsername,
          displayUsername: parsed.data.username.trim(),
          studentId: cleanStudentId,
          gradeOrSection: parsed.data.gradeOrSection?.trim() || null,
          accountStatus: "active",
        },
      },
    });

    const recoveryCodeHash = parsed.data.recoveryCode
      ? await hashPassword(parsed.data.recoveryCode)
      : null;

    await db
      .update(userTable)
      .set({
        assignedAdminId: resolvedAdminId,
        ...(recoveryCodeHash ? { recoveryCodeHash } : {}),
        termsAcceptedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userTable.id, created.user.id));

    await db.insert(notifications).values({
      userId: created.user.id,
      type: "account_linked",
      title: "Maligayang Pagdating sa Tinig-Dinig!",
      message: resolvedAdminName
        ? `Ang iyong account ay ginawa at ikinonekta kay ${resolvedAdminName}.`
        : "Handa na ang iyong student account sa Tinig-Dinig.",
      linkUrl: "/dashboard",
    });

    await logAdminAction({
      adminId: admin.id,
      adminName: admin.name,
      action: "STUDENT_CREATED",
      entityType: "student",
      entityId: created.user.id,
      entityLabel: parsed.data.name,
      details: {
        email: cleanEmail,
        studentId: cleanStudentId,
        assignedAdminId: resolvedAdminId,
      },
    });

    const students = await getAdminStudentsList();
    const fullRow = students.find((s) => s.id === created.user.id) ?? null;

    return NextResponse.json(
      { student: fullRow },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin create student error:", error);
    return NextResponse.json(
      { error: "Nabigo sa paggawa ng account ng mag-aaral." },
      { status: 500 }
    );
  }
}
