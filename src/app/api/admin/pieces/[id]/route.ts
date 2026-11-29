import { NextResponse } from "next/server";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { deleteMediaIfUnreferenced } from "@/lib/storage";
import { buildSegmentsFromText } from "@/lib/stt";
import {
  getDb,
  listeningHistory,
  literaryPieces,
  mediaFiles,
  notifications,
  reviews,
  transcripts,
  transcriptSegments,
  user as userTable,
} from "@/db";

const SegmentSchema = z.object({
  segmentIndex: z.number().int().min(0),
  paragraphIndex: z.number().int().min(0),
  startSeconds: z.number().min(0),
  endSeconds: z.number().min(0),
  text: z.string().min(1),
});

const UpdatePieceSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  authorOrSource: z.string().trim().min(2).max(180).optional(),
  genreId: z.string().uuid().optional(),
  description: z.string().trim().min(10).max(3000).optional(),
  publicationInfo: z.string().trim().max(400).optional().nullable(),
  keywords: z.string().trim().max(400).optional(),
  contentType: z.enum(["audio", "video", "text"]).optional(),
  mediaFileId: z.string().uuid().optional().nullable(),
  coverMediaFileId: z.string().uuid().optional().nullable(),
  coverImageUrl: z.string().url().optional().nullable(),
  durationSeconds: z.number().int().min(0).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
  isFeatured: z.boolean().optional(),
  isPublicSample: z.boolean().optional(),
  transcriptContent: z.string().trim().optional(),
  rawGeneratedText: z.string().optional().nullable(),
  verificationStatus: z
    .enum(["generated", "edited", "verified", "manual", "failed"])
    .optional(),
  sttProvider: z.string().optional().nullable(),
  sttModel: z.string().optional().nullable(),
  detectedLanguage: z.string().optional().nullable(),
  sttError: z.string().optional().nullable(),
  segments: z.array(SegmentSchema).optional(),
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
  const db = getDb();

  const [piece] = await db
    .select()
    .from(literaryPieces)
    .where(and(eq(literaryPieces.id, id), isNull(literaryPieces.deletedAt)))
    .limit(1);

  if (!piece) {
    return NextResponse.json({ error: "Hindi natagpuan ang piyesa." }, { status: 404 });
  }

  const [[transcript], segments, media, [historyAgg], [reviewAgg]] = await Promise.all([
    db.select().from(transcripts).where(eq(transcripts.pieceId, id)).limit(1),
    db
      .select()
      .from(transcriptSegments)
      .where(eq(transcriptSegments.pieceId, id))
      .orderBy(asc(transcriptSegments.segmentIndex)),
    piece.mediaFileId
      ? db.select().from(mediaFiles).where(eq(mediaFiles.id, piece.mediaFileId)).limit(1)
      : Promise.resolve([]),
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(listeningHistory)
      .where(eq(listeningHistory.pieceId, id)),
    db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(reviews)
      .where(eq(reviews.pieceId, id)),
  ]);

  return NextResponse.json({
    piece,
    mediaFile: media[0] ?? null,
    transcript: transcript ?? null,
    segments,
    dependencies: {
      historyCount: historyAgg?.count ?? 0,
      reviewCount: reviewAgg?.count ?? 0,
    },
  });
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
    const parsed = UpdatePieceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Hindi wastong datos." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(literaryPieces)
      .where(and(eq(literaryPieces.id, id), isNull(literaryPieces.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Hindi natagpuan ang piyesa." }, { status: 404 });
    }

    const [existingTranscript] = await db
      .select()
      .from(transcripts)
      .where(eq(transcripts.pieceId, id))
      .limit(1);

    const data = parsed.data;
    const nextContentType = data.contentType ?? existing.contentType;
    const nextStatus = data.status ?? existing.status;
    const nextTranscriptContent =
      data.transcriptContent ?? existingTranscript?.content ?? "";
    const nextVerificationStatus =
      data.verificationStatus ?? existingTranscript?.verificationStatus ?? "manual";

    if (nextStatus === "published") {
      if (!nextTranscriptContent.trim()) {
        return NextResponse.json(
          { error: "Kinakailangan ang transkrip o teksto bago ilathala ang piyesa." },
          { status: 400 }
        );
      }
      if (nextContentType !== "text" && nextVerificationStatus === "generated") {
        return NextResponse.json(
          {
            error:
              "Kailangan munang suriin at kumpirmahin (Verify) ang nabuong transkrip bago ilathala.",
          },
          { status: 400 }
        );
      }
      if (nextContentType !== "text" && !(data.mediaFileId ?? existing.mediaFileId)) {
        return NextResponse.json(
          { error: "Kinakailangan ang media file bago ilathala." },
          { status: 400 }
        );
      }
    }

    let resolvedCoverUrl =
      data.coverImageUrl !== undefined ? data.coverImageUrl : existing.coverImageUrl;
    if (data.coverMediaFileId && data.coverImageUrl === undefined) {
      const [coverMedia] = await db
        .select({ url: mediaFiles.url })
        .from(mediaFiles)
        .where(eq(mediaFiles.id, data.coverMediaFileId))
        .limit(1);
      if (coverMedia) resolvedCoverUrl = coverMedia.url;
    }

    const now = new Date();
    const wasPublished = existing.status === "published";
    const isNowPublished = nextStatus === "published";

    const [updatedPiece] = await db
      .update(literaryPieces)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.authorOrSource !== undefined ? { authorOrSource: data.authorOrSource } : {}),
        ...(data.genreId !== undefined ? { genreId: data.genreId } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.publicationInfo !== undefined ? { publicationInfo: data.publicationInfo } : {}),
        ...(data.keywords !== undefined ? { keywords: data.keywords } : {}),
        ...(data.contentType !== undefined ? { contentType: data.contentType } : {}),
        ...(data.mediaFileId !== undefined
          ? { mediaFileId: nextContentType === "text" ? null : data.mediaFileId }
          : {}),
        ...(data.coverMediaFileId !== undefined ? { coverMediaFileId: data.coverMediaFileId } : {}),
        coverImageUrl: resolvedCoverUrl,
        ...(data.durationSeconds !== undefined
          ? { durationSeconds: nextContentType === "text" ? 0 : data.durationSeconds }
          : {}),
        status: nextStatus,
        ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        ...(data.isPublicSample !== undefined ? { isPublicSample: data.isPublicSample } : {}),
        publishedAt:
          !wasPublished && isNowPublished
            ? existing.publishedAt ?? now
            : existing.publishedAt,
        updatedAt: now,
      })
      .where(eq(literaryPieces.id, id))
      .returning();

    if (
      data.transcriptContent !== undefined ||
      data.verificationStatus !== undefined ||
      data.segments !== undefined
    ) {
      let transcriptId = existingTranscript?.id;
      const finalVerStatus =
        nextContentType === "text" && data.verificationStatus === undefined
          ? "verified"
          : nextVerificationStatus;

      if (existingTranscript) {
        await db
          .update(transcripts)
          .set({
            ...(data.transcriptContent !== undefined ? { content: data.transcriptContent } : {}),
            ...(data.rawGeneratedText !== undefined
              ? { rawGeneratedText: data.rawGeneratedText }
              : {}),
            verificationStatus: finalVerStatus,
            ...(data.sttProvider !== undefined ? { sttProvider: data.sttProvider } : {}),
            ...(data.sttModel !== undefined ? { sttModel: data.sttModel } : {}),
            ...(data.detectedLanguage !== undefined
              ? { detectedLanguage: data.detectedLanguage }
              : {}),
            ...(data.sttError !== undefined ? { sttError: data.sttError } : {}),
            verifiedById: finalVerStatus === "verified" ? user.id : existingTranscript.verifiedById,
            verifiedAt: finalVerStatus === "verified" ? now : existingTranscript.verifiedAt,
            updatedAt: now,
          })
          .where(eq(transcripts.id, existingTranscript.id));
      } else {
        const [insertedT] = await db
          .insert(transcripts)
          .values({
            pieceId: id,
            rawGeneratedText: data.rawGeneratedText ?? null,
            content: nextTranscriptContent,
            verificationStatus: finalVerStatus,
            sttProvider: data.sttProvider ?? null,
            sttModel: data.sttModel ?? null,
            detectedLanguage: data.detectedLanguage ?? null,
            sttError: data.sttError ?? null,
            verifiedById: finalVerStatus === "verified" ? user.id : null,
            verifiedAt: finalVerStatus === "verified" ? now : null,
          })
          .returning();
        transcriptId = insertedT.id;
      }

      if (transcriptId && (data.segments !== undefined || data.transcriptContent !== undefined)) {
        const nextSegs =
          data.segments && data.segments.length > 0
            ? data.segments
            : buildSegmentsFromText(
                nextTranscriptContent,
                nextContentType === "text" ? 0 : updatedPiece.durationSeconds
              );

        await db.delete(transcriptSegments).where(eq(transcriptSegments.pieceId, id));
        if (nextSegs.length > 0) {
          await db.insert(transcriptSegments).values(
            nextSegs.map((s) => ({
              transcriptId,
              pieceId: id,
              segmentIndex: s.segmentIndex,
              paragraphIndex: s.paragraphIndex,
              startSeconds: s.startSeconds,
              endSeconds: s.endSeconds,
              text: s.text,
            }))
          );
        }
      }
    }

    const actionCode =
      !wasPublished && isNowPublished
        ? "PIECE_PUBLISHED"
        : wasPublished && nextStatus === "draft"
          ? "PIECE_UNPUBLISHED"
          : nextStatus === "archived" && existing.status !== "archived"
            ? "PIECE_ARCHIVED"
            : "PIECE_UPDATED";

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: actionCode,
      entityType: "piece",
      entityId: updatedPiece.id,
      entityLabel: updatedPiece.title,
      details: { previousStatus: existing.status, newStatus: updatedPiece.status },
    });

    if (!wasPublished && isNowPublished) {
      const activeStudents = await db
        .select({ id: userTable.id })
        .from(userTable)
        .where(and(eq(userTable.role, "student"), eq(userTable.accountStatus, "active")));

      if (activeStudents.length > 0) {
        await db.insert(notifications).values(
          activeStudents.map((s) => ({
            userId: s.id,
            type: "new_piece",
            title: "Bagong Piyesang Nailathala",
            message: `Maaari nang pakinggan at basahin ang "${updatedPiece.title}" ni ${updatedPiece.authorOrSource}.`,
            linkUrl: `/pieces/${updatedPiece.slug}`,
            pieceId: updatedPiece.id,
          }))
        );
      }
    }

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath(`/pieces/${updatedPiece.slug}`);
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/admin/pieces");

    return NextResponse.json({ piece: updatedPiece });
  } catch (error) {
    console.error("Update piece error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-update ng piyesa." }, { status: 500 });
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
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") === "archive" ? "archive" : "delete";

  try {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(literaryPieces)
      .where(and(eq(literaryPieces.id, id), isNull(literaryPieces.deletedAt)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Hindi natagpuan ang piyesa." }, { status: 404 });
    }

    if (mode === "archive") {
      await db
        .update(literaryPieces)
        .set({ status: "archived", updatedAt: new Date() })
        .where(eq(literaryPieces.id, id));

      await logAdminAction({
        adminId: user.id,
        adminName: user.name,
        action: "PIECE_ARCHIVED",
        entityType: "piece",
        entityId: existing.id,
        entityLabel: existing.title,
      });

      revalidatePath("/");
      revalidatePath("/explore");
      revalidatePath("/admin/pieces");
      return NextResponse.json({ archived: true });
    }

    // Soft-delete preserves historical listening/rating analytics while hiding piece from library
    await db
      .update(literaryPieces)
      .set({
        deletedAt: new Date(),
        status: "archived",
        updatedAt: new Date(),
      })
      .where(eq(literaryPieces.id, id));

    // Only delete associated media blobs if no other active piece references them
    if (existing.mediaFileId) {
      await deleteMediaIfUnreferenced(existing.mediaFileId, existing.id);
    }
    if (existing.coverMediaFileId) {
      await deleteMediaIfUnreferenced(existing.coverMediaFileId, existing.id);
    }

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: "PIECE_DELETED",
      entityType: "piece",
      entityId: existing.id,
      entityLabel: existing.title,
      details: { softDeleted: true },
    });

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/admin/pieces");

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Delete piece error:", error);
    return NextResponse.json({ error: "Nabigo sa pagtanggal ng piyesa." }, { status: 500 });
  }
}
