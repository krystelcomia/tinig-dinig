import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { getDb, literaryPieces, notifications, reviews, user as userTable } from "@/db";

const ReviewInputSchema = z.object({
  pieceId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1500).optional().nullable(),
});

async function upsertStudentReview(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  const raw = await request.json();
  const parsed = ReviewInputSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Pumili ng rating mula 1 hanggang 5 bituin." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [piece] = await db
    .select({ id: literaryPieces.id, title: literaryPieces.title, slug: literaryPieces.slug })
    .from(literaryPieces)
    .where(
      and(
        eq(literaryPieces.id, parsed.data.pieceId),
        eq(literaryPieces.status, "published"),
        isNull(literaryPieces.deletedAt)
      )
    )
    .limit(1);

  if (!piece) {
    return NextResponse.json({ error: "Hindi natagpuan ang piyesa." }, { status: 404 });
  }

  const cleanComment = parsed.data.comment?.trim() || null;

  const [existing] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.studentId, user.id), eq(reviews.pieceId, piece.id)))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(reviews)
      .set({
        rating: parsed.data.rating,
        comment: cleanComment,
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, existing.id))
      .returning();

    return NextResponse.json({ review: updated, updated: true });
  }

  const [created] = await db
    .insert(reviews)
    .values({
      studentId: user.id,
      pieceId: piece.id,
      rating: parsed.data.rating,
      comment: cleanComment,
      moderationStatus: "approved",
    })
    .returning();

  // Notify admins of new student review
  try {
    const admins = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.role, "admin"));

    if (admins.length > 0) {
      await db.insert(notifications).values(
        admins.map((adm) => ({
          userId: adm.id,
          type: "new_review",
          title: "Bagong Rating at Puna",
          message: `${user.name} ay nagbigay ng ${parsed.data.rating}/5 bituin sa "${piece.title}".`,
          linkUrl: "/admin/reviews",
          pieceId: piece.id,
        }))
      );
    }
  } catch (err) {
    console.error("Admin review notification error:", err);
  }

  return NextResponse.json({ review: created, updated: false }, { status: 201 });
}

export async function POST(request: Request) {
  try {
    return await upsertStudentReview(request);
  } catch (error) {
    console.error("Submit review error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-save ng rating." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    return await upsertStudentReview(request);
  } catch (error) {
    console.error("Update review error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-update ng rating." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get("id");
    const pieceId = searchParams.get("pieceId");

    const db = getDb();
    if (reviewId) {
      await db
        .delete(reviews)
        .where(and(eq(reviews.id, reviewId), eq(reviews.studentId, user.id)));
    } else if (pieceId) {
      await db
        .delete(reviews)
        .where(and(eq(reviews.pieceId, pieceId), eq(reviews.studentId, user.id)));
    } else {
      return NextResponse.json({ error: "Kinakailangan ang review ID." }, { status: 400 });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete review error:", error);
    return NextResponse.json({ error: "Nabigo sa pagbura ng rating." }, { status: 500 });
  }
}
