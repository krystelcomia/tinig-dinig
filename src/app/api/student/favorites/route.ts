import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { favorites, getDb } from "@/db";

const FavoriteSchema = z.object({
  pieceId: z.string().uuid(),
});

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Mag-log in upang mag-save sa paborito." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = FavoriteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid pieceId" }, { status: 400 });
    }

    const db = getDb();
    const existing = await db
      .select({ id: favorites.id })
      .from(favorites)
      .where(
        and(
          eq(favorites.studentId, user.id),
          eq(favorites.pieceId, parsed.data.pieceId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db.delete(favorites).where(eq(favorites.id, existing[0].id));
      return NextResponse.json({ favorited: false });
    }

    await db.insert(favorites).values({
      studentId: user.id,
      pieceId: parsed.data.pieceId,
    });

    return NextResponse.json({ favorited: true });
  } catch (error) {
    console.error("Toggle favorite error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-update ng paborito." }, { status: 500 });
  }
}
