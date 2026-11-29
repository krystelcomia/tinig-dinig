import { NextResponse } from "next/server";
import { and, eq, or } from "drizzle-orm";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { z } from "zod";
import {
  account as accountTable,
  getDb,
  session as sessionTable,
  user as userTable,
} from "@/db";
import { evaluatePasswordStrength } from "@/lib/constants";

const RecoverPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, "Ilagay ang iyong email o username.")
    .max(160),
  recoveryCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Ang recovery code ay dapat eksaktong 6 na numero."),
  newPassword: z.string().min(8).max(128),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = RecoverPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Pakisuri ang iyong mga inilagay na detalye.",
        },
        { status: 400 }
      );
    }

    const cleanId = parsed.data.identifier.toLowerCase();
    const { recoveryCode, newPassword } = parsed.data;

    if (!evaluatePasswordStrength(newPassword).isValid) {
      return NextResponse.json(
        {
          error:
            "Ang bagong password ay dapat may hindi bababa sa 8 karakter, may malaki at maliit na titik, at may numero.",
        },
        { status: 400 }
      );
    }

    const db = getDb();
    const [target] = await db
      .select({
        id: userTable.id,
        banned: userTable.banned,
        accountStatus: userTable.accountStatus,
        recoveryCodeHash: userTable.recoveryCodeHash,
      })
      .from(userTable)
      .where(
        or(eq(userTable.email, cleanId), eq(userTable.username, cleanId))
      )
      .limit(1);

    if (!target || !target.recoveryCodeHash) {
      return NextResponse.json(
        {
          error:
            "Hindi tugma ang account o ang 6-digit na recovery code. Pakisuri muli.",
        },
        { status: 400 }
      );
    }

    if (target.banned || target.accountStatus === "deactivated") {
      return NextResponse.json(
        {
          error:
            "Ang iyong account ay kasalukuyang hindi aktibo. Makipag-ugnayan sa administrator.",
        },
        { status: 403 }
      );
    }

    const validCode = await verifyPassword({
      hash: target.recoveryCodeHash,
      password: recoveryCode,
    });

    if (!validCode) {
      return NextResponse.json(
        {
          error:
            "Hindi tugma ang account o ang 6-digit na recovery code. Pakisuri muli.",
        },
        { status: 400 }
      );
    }

    const newPasswordHash = await hashPassword(newPassword);

    const updatedAccounts = await db
      .update(accountTable)
      .set({
        password: newPasswordHash,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(accountTable.userId, target.id),
          eq(accountTable.providerId, "credential")
        )
      )
      .returning({ id: accountTable.id });

    if (updatedAccounts.length === 0) {
      return NextResponse.json(
        {
          error:
            "Walang lokal na password account na na-update. Makipag-ugnayan sa administrator.",
        },
        { status: 400 }
      );
    }

    // Revoke existing sessions so old sessions must authenticate with the new password
    await db.delete(sessionTable).where(eq(sessionTable.userId, target.id));

    return NextResponse.json({
      ok: true,
      message:
        "Matagumpay na napalitan ang iyong password! Maaari ka nang mag-log in.",
    });
  } catch (error) {
    console.error("Recover password error:", error);
    return NextResponse.json(
      { error: "Nagkaroon ng problema habang pinapalitan ang password." },
      { status: 500 }
    );
  }
}
