import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { getDb, user as userTable } from "@/db";

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2, "Kinakailangan ang buong pangalan.").max(120),
  username: z
    .string()
    .trim()
    .min(3, "Ang username ay dapat hindi bababa sa 3 karakter.")
    .max(30)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Mga titik, numero, '.', '-', '_' lamang ang maaari sa username.")
    .optional(),
  gradeOrSection: z.string().trim().max(80).optional().nullable(),
  preferredFontSize: z.number().int().min(14).max(28).optional(),
  preferredLineSpacing: z.enum(["compact", "normal", "relaxed", "loose"]).optional(),
  emailNotifications: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = UpdateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Hindi wastong impormasyon." },
        { status: 400 }
      );
    }

    const db = getDb();
    const normalizedUsername = parsed.data.username
      ? parsed.data.username.toLowerCase()
      : undefined;

    if (normalizedUsername) {
      const dup = await db
        .select({ id: userTable.id })
        .from(userTable)
        .where(and(eq(userTable.username, normalizedUsername), ne(userTable.id, user.id)))
        .limit(1);

      if (dup.length > 0) {
        return NextResponse.json(
          { error: "Ang username na ito ay ginagamit na ng ibang account." },
          { status: 409 }
        );
      }
    }

    const [updated] = await db
      .update(userTable)
      .set({
        name: parsed.data.name,
        ...(normalizedUsername
          ? { username: normalizedUsername, displayUsername: parsed.data.username }
          : {}),
        ...(parsed.data.gradeOrSection !== undefined
          ? { gradeOrSection: parsed.data.gradeOrSection || null }
          : {}),
        ...(parsed.data.preferredFontSize !== undefined
          ? { preferredFontSize: parsed.data.preferredFontSize }
          : {}),
        ...(parsed.data.preferredLineSpacing !== undefined
          ? { preferredLineSpacing: parsed.data.preferredLineSpacing }
          : {}),
        ...(parsed.data.emailNotifications !== undefined
          ? { emailNotifications: parsed.data.emailNotifications }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(userTable.id, user.id))
      .returning({
        id: userTable.id,
        name: userTable.name,
        username: userTable.username,
        gradeOrSection: userTable.gradeOrSection,
        preferredFontSize: userTable.preferredFontSize,
        preferredLineSpacing: userTable.preferredLineSpacing,
        emailNotifications: userTable.emailNotifications,
      });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-update ng profile." }, { status: 500 });
  }
}
