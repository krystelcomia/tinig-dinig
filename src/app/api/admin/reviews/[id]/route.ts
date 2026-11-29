import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { getDb, literaryPieces, reviews } from "@/db";

const ModerateReviewSchema = z.object({
  moderationStatus: z.enum(["approved", "hidden"]),
  moderationNote: z.string().max(400).optional().nullable(),
});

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
    const parsed = ModerateReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid moderation payload" }, { status: 400 });
    }

    const db = getDb();
    const [existing] = await db
      .select({
        id: reviews.id,
        pieceId: reviews.pieceId,
        rating: reviews.rating,
        pieceTitle: literaryPieces.title,
      })
      .from(reviews)
      .innerJoin(literaryPieces, eq(reviews.pieceId, literaryPieces.id))
      .where(eq(reviews.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Hindi natagpuan ang review." }, { status: 404 });
    }

    await db
      .update(reviews)
      .set({
        moderationStatus: parsed.data.moderationStatus,
        moderationNote: parsed.data.moderationNote?.trim() || null,
        moderatedById: user.id,
        moderatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, id));

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action:
        parsed.data.moderationStatus === "hidden" ? "REVIEW_HIDDEN" : "REVIEW_APPROVED",
      entityType: "review",
      entityId: existing.id,
      entityLabel: `${existing.pieceTitle} (${existing.rating}★)`,
      details: { moderationNote: parsed.data.moderationNote ?? null },
    });

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/admin/reviews");

    return NextResponse.json({ ok: true, moderationStatus: parsed.data.moderationStatus });
  } catch (error) {
    console.error("Moderate review error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-moderate ng puna." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { id } = await context.params;

  try {
    const db = getDb();
    const [existing] = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        pieceTitle: literaryPieces.title,
      })
      .from(reviews)
      .innerJoin(literaryPieces, eq(reviews.pieceId, literaryPieces.id))
      .where(eq(reviews.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Hindi natagpuan ang review." }, { status: 404 });
    }

    await db.delete(reviews).where(eq(reviews.id, id));

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: "REVIEW_DELETED",
      entityType: "review",
      entityId: existing.id,
      entityLabel: `${existing.pieceTitle} (${existing.rating}★)`,
      details: { removedComment: existing.comment ?? null },
    });

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/admin/reviews");

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete review error:", error);
    return NextResponse.json({ error: "Nabigo sa pagbura ng puna." }, { status: 500 });
  }
}
