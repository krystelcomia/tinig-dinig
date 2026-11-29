import { NextResponse } from "next/server";
import { eq, or } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { z } from "zod";
import { getDb, user as userTable } from "@/db";
import { getAuth } from "@/lib/auth";
import { evaluatePasswordStrength } from "@/lib/constants";

const RegisterStudentSchema = z.object({
  name: z.string().trim().min(2, "Kinakailangan ang buong pangalan.").max(120),
  studentId: z.string().trim().min(2, "Kinakailangan ang Student ID.").max(64),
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
  password: z.string().min(8).max(128),
  recoveryCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Ang recovery code ay dapat eksaktong 6 na numero."),
  agreedTerms: z.literal(true, {
    error: "Kailangan mong sumang-ayon sa Mga Tuntunin at Kundisyon bago magpatuloy.",
  }),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = RegisterStudentSchema.safeParse(raw);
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

    const {
      name,
      studentId,
      email,
      username,
      gradeOrSection,
      password,
      recoveryCode,
    } = parsed.data;

    const cleanEmail = email.toLowerCase();
    const cleanUsername = username.toLowerCase();
    const cleanStudentId = studentId.trim();

    if (!evaluatePasswordStrength(password).isValid) {
      return NextResponse.json(
        {
          error:
            "Ang password ay dapat may hindi bababa sa 8 karakter, may malaki at maliit na titik, at may numero.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const existingRows = await db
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

    for (const row of existingRows) {
      if (row.email === cleanEmail) {
        return NextResponse.json(
          { error: "Ang email na ito ay nakarehistro na." },
          { status: 409 }
        );
      }
      if (row.username === cleanUsername) {
        return NextResponse.json(
          { error: "Ang username na ito ay ginagamit na ng ibang mag-aaral." },
          { status: 409 }
        );
      }
      if (row.studentId === cleanStudentId) {
        return NextResponse.json(
          { error: "Ang Student ID na ito ay nakarehistro na." },
          { status: 409 }
        );
      }
    }

    const signUpPayload = {
      name,
      email: cleanEmail,
      password,
      username: cleanUsername,
      displayUsername: username.trim(),
      studentId: cleanStudentId,
      gradeOrSection: gradeOrSection?.trim() || undefined,
      termsAcceptedAt: new Date(),
      callbackURL: "/dashboard",
    };

    const authResponse = await getAuth().api.signUpEmail({
      body: signUpPayload as NonNullable<
        Parameters<ReturnType<typeof getAuth>["api"]["signUpEmail"]>[0]
      >["body"],
      headers: request.headers,
      asResponse: true,
    });

    if (!authResponse.ok) {
      let msg = "Hindi matagumpay ang pagpaparehistro.";
      try {
        const errJson = (await authResponse.json()) as { message?: string };
        if (errJson?.message) msg = errJson.message;
      } catch {
        // ignore JSON parse failure
      }
      return NextResponse.json({ error: msg }, { status: authResponse.status });
    }

    const recoveryCodeHash = await hashPassword(recoveryCode);
    await db
      .update(userTable)
      .set({
        recoveryCodeHash,
        updatedAt: new Date(),
      })
      .where(eq(userTable.email, cleanEmail));

    const payloadText = await authResponse.text();
    const resHeaders = new Headers();
    resHeaders.set("Content-Type", "application/json");
    const cookies =
      typeof authResponse.headers.getSetCookie === "function"
        ? authResponse.headers.getSetCookie()
        : [];
    for (const c of cookies) {
      resHeaders.append("Set-Cookie", c);
    }

    return new NextResponse(payloadText, {
      status: authResponse.status,
      headers: resHeaders,
    });
  } catch (error) {
    console.error("Student registration error:", error);
    return NextResponse.json(
      { error: "Nagkaroon ng problema habang ginagawa ang iyong account." },
      { status: 500 }
    );
  }
}
