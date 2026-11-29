import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getApiUser, logAdminAction } from "@/lib/dal";
import { slugify } from "@/lib/constants";
import { buildSegmentsFromText } from "@/lib/stt";
import { getAdminPiecesList } from "@/lib/queries/admin";
import {
  getDb,
  literaryPieces,
  mediaFiles,
  notifications,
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

const CreatePieceSchema = z.object({
  title: z.string().trim().min(2, "Kinakailangan ang pamagat.").max(200),
  authorOrSource: z.string().trim().min(2, "Kinakailangan ang may-akda o pinagmulan.").max(180),
  genreId: z.string().uuid("Pumili ng wastong genre."),
  description: z.string().trim().min(10, "Maglagay ng maikling paglalarawan.").max(3000),
  publicationInfo: z.string().trim().max(400).optional().nullable(),
  keywords: z.string().trim().max(400).optional().default(""),
  contentType: z.enum(["audio", "video", "text"]),
  mediaFileId: z.string().uuid().optional().nullable(),
  coverMediaFileId: z.string().uuid().optional().nullable(),
  coverImageUrl: z.string().url().optional().nullable(),
  durationSeconds: z.number().int().min(0).default(0),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  isFeatured: z.boolean().default(false),
  isPublicSample: z.boolean().default(false),
  transcriptContent: z.string().trim().default(""),
  rawGeneratedText: z.string().optional().nullable(),
  verificationStatus: z
    .enum(["generated", "edited", "verified", "manual", "failed"])
    .default("manual"),
  sttProvider: z.string().optional().nullable(),
  sttModel: z.string().optional().nullable(),
  detectedLanguage: z.string().optional().nullable(),
  sttError: z.string().optional().nullable(),
  segments: z.array(SegmentSchema).optional(),
});

export async function GET(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const items = await getAdminPiecesList({
    q: searchParams.get("q") || undefined,
    status: searchParams.get("status") || undefined,
    contentType: searchParams.get("contentType") || undefined,
  });

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const raw = await request.json();
    const parsed = CreatePieceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Hindi wastong datos ng piyesa." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const db = getDb();

    if (data.contentType !== "text" && !data.mediaFileId) {
      return NextResponse.json(
        { error: "Mag-upload muna ng audio o video file para sa piyesang ito." },
        { status: 400 }
      );
    }

    if (data.status === "published" && !data.transcriptContent.trim()) {
      return NextResponse.json(
        { error: "Kinakailangan ang beripikadong transkrip o teksto bago ilathala." },
        { status: 400 }
      );
    }

    // Never allow publishing a raw unreviewed STT transcript without admin verification/manual confirmation
    if (
      data.status === "published" &&
      data.contentType !== "text" &&
      data.verificationStatus === "generated"
    ) {
      return NextResponse.json(
        {
          error:
            "Suriin at kumpirmahin muna ang nabuong transkrip (markahan bilang beripikado) bago ito ilathala.",
        },
        { status: 400 }
      );
    }

    let resolvedCoverUrl = data.coverImageUrl || null;
    if (data.coverMediaFileId && !resolvedCoverUrl) {
      const [coverMedia] = await db
        .select({ url: mediaFiles.url })
        .from(mediaFiles)
        .where(eq(mediaFiles.id, data.coverMediaFileId))
        .limit(1);
      resolvedCoverUrl = coverMedia?.url ?? null;
    }

    const baseSlug = slugify(data.title) || "piyesa";
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;
    const now = new Date();

    const [createdPiece] = await db
      .insert(literaryPieces)
      .values({
        slug: uniqueSlug,
        title: data.title,
        authorOrSource: data.authorOrSource,
        genreId: data.genreId,
        description: data.description,
        publicationInfo: data.publicationInfo || null,
        keywords: data.keywords,
        contentType: data.contentType,
        mediaFileId: data.contentType === "text" ? null : data.mediaFileId ?? null,
        coverMediaFileId: data.coverMediaFileId ?? null,
        coverImageUrl: resolvedCoverUrl,
        durationSeconds: data.contentType === "text" ? 0 : data.durationSeconds,
        status: data.status,
        isFeatured: data.isFeatured,
        isPublicSample: data.isPublicSample,
        language: "fil",
        createdById: user.id,
        publishedAt: data.status === "published" ? now : null,
      })
      .returning();

    const finalVerificationStatus =
      data.contentType === "text"
        ? "verified"
        : data.verificationStatus;

    const [createdTranscript] = await db
      .insert(transcripts)
      .values({
        pieceId: createdPiece.id,
        rawGeneratedText: data.rawGeneratedText ?? null,
        content: data.transcriptContent,
        verificationStatus: finalVerificationStatus,
        sttProvider: data.sttProvider ?? null,
        sttModel: data.sttModel ?? null,
        detectedLanguage: data.detectedLanguage ?? null,
        sttError: data.sttError ?? null,
        verifiedById: finalVerificationStatus === "verified" ? user.id : null,
        verifiedAt: finalVerificationStatus === "verified" ? now : null,
      })
      .returning();

    const segmentsToInsert =
      data.segments && data.segments.length > 0
        ? data.segments
        : buildSegmentsFromText(
            data.transcriptContent,
            data.contentType === "text" ? 0 : data.durationSeconds
          );

    if (segmentsToInsert.length > 0) {
      await db.insert(transcriptSegments).values(
        segmentsToInsert.map((s) => ({
          transcriptId: createdTranscript.id,
          pieceId: createdPiece.id,
          segmentIndex: s.segmentIndex,
          paragraphIndex: s.paragraphIndex,
          startSeconds: s.startSeconds,
          endSeconds: s.endSeconds,
          text: s.text,
        }))
      );
    }

    await logAdminAction({
      adminId: user.id,
      adminName: user.name,
      action: data.status === "published" ? "PIECE_CREATED_AND_PUBLISHED" : "PIECE_CREATED",
      entityType: "piece",
      entityId: createdPiece.id,
      entityLabel: createdPiece.title,
      details: {
        contentType: createdPiece.contentType,
        status: createdPiece.status,
        verificationStatus: finalVerificationStatus,
      },
    });

    if (createdPiece.status === "published") {
      const activeStudents = await db
        .select({ id: userTable.id })
        .from(userTable)
        .where(and(eq(userTable.role, "student"), eq(userTable.accountStatus, "active")));

      if (activeStudents.length > 0) {
        await db.insert(notifications).values(
          activeStudents.map((s) => ({
            userId: s.id,
            type: "new_piece",
            title: "Bagong Piyesang Pampanitikan",
            message: `Nailathala na ang "${createdPiece.title}" ni ${createdPiece.authorOrSource}. Pakinggan at basahin na ito ngayon.`,
            linkUrl: `/pieces/${createdPiece.slug}`,
            pieceId: createdPiece.id,
          }))
        );
      }
    }

    revalidatePath("/");
    revalidatePath("/explore");
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    revalidatePath("/admin/pieces");

    return NextResponse.json({ piece: createdPiece }, { status: 201 });
  } catch (error) {
    console.error("Create piece error:", error);
    return NextResponse.json({ error: "Nabigo sa paggawa ng piyesa." }, { status: 500 });
  }
}
