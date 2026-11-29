import "server-only";
import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import {
  favorites,
  genres,
  getDb,
  listeningHistory,
  listeningSessions,
  literaryPieces,
  mediaFiles,
  reviews,
  transcripts,
  transcriptSegments,
  user as userTable,
} from "@/db";

export interface PieceSummaryDTO {
  id: string;
  slug: string;
  title: string;
  authorOrSource: string;
  genreId: string;
  genreName: string;
  genreSlug: string;
  description: string;
  publicationInfo: string | null;
  keywords: string;
  contentType: "audio" | "video" | "text";
  coverImageUrl: string | null;
  durationSeconds: number;
  status: string;
  isFeatured: boolean;
  isPublicSample: boolean;
  publishedAt: Date | null;
  createdAt: Date;
  avgRating: number | null;
  ratingCount: number;
  listenCount: number;
}

export interface PlatformStatsDTO {
  totalPublishedPieces: number;
  availableAudioPresentations: number;
  audioCount: number;
  videoCount: number;
  textCount: number;
  totalRegisteredStudents: number;
  totalListeningActivities: number;
  mostPopularGenre: {
    name: string;
    slug: string;
    pieceCount: number;
    listenCount: number;
  } | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Helper that attaches aggregated rating & listening counts to piece rows using batched SQL queries.
 */
export async function enrichPieceSummaries(
  rows: Array<{
    id: string;
    slug: string;
    title: string;
    authorOrSource: string;
    genreId: string;
    genreName: string;
    genreSlug: string;
    description: string;
    publicationInfo: string | null;
    keywords: string;
    contentType: string;
    coverImageUrl: string | null;
    durationSeconds: number;
    status: string;
    isFeatured: boolean;
    isPublicSample: boolean;
    publishedAt: Date | null;
    createdAt: Date;
  }>
): Promise<PieceSummaryDTO[]> {
  if (rows.length === 0) return [];
  const db = getDb();
  const pieceIds = rows.map((r) => r.id);

  const [ratingRows, listenRows] = await Promise.all([
    db
      .select({
        pieceId: reviews.pieceId,
        avgRating: sql<number>`ROUND(AVG(${reviews.rating})::numeric, 2)::float`,
        ratingCount: sql<number>`COUNT(*)::int`,
      })
      .from(reviews)
      .where(and(inArray(reviews.pieceId, pieceIds), eq(reviews.moderationStatus, "approved")))
      .groupBy(reviews.pieceId),
    db
      .select({
        pieceId: listeningSessions.pieceId,
        listenCount: sql<number>`COUNT(*)::int`,
      })
      .from(listeningSessions)
      .where(inArray(listeningSessions.pieceId, pieceIds))
      .groupBy(listeningSessions.pieceId),
  ]);

  const ratingMap = new Map(ratingRows.map((r) => [r.pieceId, r]));
  const listenMap = new Map(listenRows.map((l) => [l.pieceId, l.listenCount]));

  return rows.map((r) => {
    const ratingInfo = ratingMap.get(r.id);
    return {
      ...r,
      contentType: (r.contentType as "audio" | "video" | "text") || "text",
      avgRating: ratingInfo ? Number(ratingInfo.avgRating) : null,
      ratingCount: ratingInfo?.ratingCount ?? 0,
      listenCount: listenMap.get(r.id) ?? 0,
    };
  });
}

function basePieceSelection() {
  return {
    id: literaryPieces.id,
    slug: literaryPieces.slug,
    title: literaryPieces.title,
    authorOrSource: literaryPieces.authorOrSource,
    genreId: literaryPieces.genreId,
    genreName: genres.name,
    genreSlug: genres.slug,
    description: literaryPieces.description,
    publicationInfo: literaryPieces.publicationInfo,
    keywords: literaryPieces.keywords,
    contentType: literaryPieces.contentType,
    coverImageUrl: literaryPieces.coverImageUrl,
    durationSeconds: literaryPieces.durationSeconds,
    status: literaryPieces.status,
    isFeatured: literaryPieces.isFeatured,
    isPublicSample: literaryPieces.isPublicSample,
    publishedAt: literaryPieces.publishedAt,
    createdAt: literaryPieces.createdAt,
  };
}

export async function getPlatformStats(): Promise<PlatformStatsDTO> {
  const db = getDb();

  const [pieceStatsRows, studentStatsRows, sessionStatsRows, genrePopularityRows] =
    await Promise.all([
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
          audioCount: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.contentType} = 'audio')::int`,
          videoCount: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.contentType} = 'video')::int`,
          textCount: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.contentType} = 'text')::int`,
        })
        .from(literaryPieces)
        .where(and(eq(literaryPieces.status, "published"), isNull(literaryPieces.deletedAt))),
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
        })
        .from(userTable)
        .where(and(eq(userTable.role, "student"), eq(userTable.accountStatus, "active"))),
      db
        .select({
          total: sql<number>`COUNT(*)::int`,
        })
        .from(listeningSessions),
      db
        .select({
          name: genres.name,
          slug: genres.slug,
          pieceCount: sql<number>`COUNT(DISTINCT ${literaryPieces.id})::int`,
          listenCount: sql<number>`COUNT(${listeningSessions.id})::int`,
        })
        .from(genres)
        .innerJoin(
          literaryPieces,
          and(
            eq(literaryPieces.genreId, genres.id),
            eq(literaryPieces.status, "published"),
            isNull(literaryPieces.deletedAt)
          )
        )
        .leftJoin(listeningSessions, eq(listeningSessions.pieceId, literaryPieces.id))
        .groupBy(genres.id, genres.name, genres.slug)
        .orderBy(
          desc(sql`COUNT(${listeningSessions.id})`),
          desc(sql`COUNT(DISTINCT ${literaryPieces.id})`),
          asc(genres.sortOrder)
        )
        .limit(1),
    ]);

  const pieceStats = pieceStatsRows[0] ?? {
    total: 0,
    audioCount: 0,
    videoCount: 0,
    textCount: 0,
  };
  const topGenre = genrePopularityRows[0] ?? null;

  return {
    totalPublishedPieces: pieceStats.total,
    availableAudioPresentations: pieceStats.audioCount + pieceStats.videoCount,
    audioCount: pieceStats.audioCount,
    videoCount: pieceStats.videoCount,
    textCount: pieceStats.textCount,
    totalRegisteredStudents: studentStatsRows[0]?.total ?? 0,
    totalListeningActivities: sessionStatsRows[0]?.total ?? 0,
    mostPopularGenre: topGenre,
  };
}

export async function getPopularGenresWithCounts() {
  const db = getDb();

  const rows = await db
    .select({
      id: genres.id,
      slug: genres.slug,
      name: genres.name,
      description: genres.description,
      iconKey: genres.iconKey,
      sortOrder: genres.sortOrder,
      pieceCount: sql<number>`COUNT(DISTINCT ${literaryPieces.id}) FILTER (WHERE ${literaryPieces.status} = 'published' AND ${literaryPieces.deletedAt} IS NULL)::int`,
      listenCount: sql<number>`COUNT(${listeningSessions.id})::int`,
    })
    .from(genres)
    .leftJoin(literaryPieces, eq(literaryPieces.genreId, genres.id))
    .leftJoin(listeningSessions, eq(listeningSessions.pieceId, literaryPieces.id))
    .groupBy(genres.id)
    .orderBy(asc(genres.sortOrder));

  return rows;
}

export async function getHomepageCollections() {
  const db = getDb();

  const baseWhere = and(
    eq(literaryPieces.status, "published"),
    isNull(literaryPieces.deletedAt)
  );

  const allPublishedRows = await db
    .select(basePieceSelection())
    .from(literaryPieces)
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .where(baseWhere)
    .orderBy(desc(literaryPieces.publishedAt), desc(literaryPieces.createdAt));

  const enriched = await enrichPieceSummaries(allPublishedRows);

  const featured = enriched.filter((p) => p.isFeatured || p.isPublicSample).slice(0, 6);
  const recentlyAdded = [...enriched]
    .sort((a, b) => {
      const da = (a.publishedAt ?? a.createdAt).getTime();
      const dbTime = (b.publishedAt ?? b.createdAt).getTime();
      return dbTime - da;
    })
    .slice(0, 6);

  const mostListened = [...enriched]
    .sort((a, b) => b.listenCount - a.listenCount || b.ratingCount - a.ratingCount)
    .slice(0, 6);

  const topRated = [...enriched]
    .sort(
      (a, b) =>
        (b.avgRating ?? 0) - (a.avgRating ?? 0) ||
        b.ratingCount - a.ratingCount ||
        b.listenCount - a.listenCount
    )
    .slice(0, 6);

  return {
    featured: featured.length > 0 ? featured : enriched.slice(0, 6),
    recentlyAdded,
    mostListened,
    topRated,
  };
}

export interface ExploreFilters {
  q?: string;
  genre?: string;
  type?: "all" | "audio" | "video" | "text";
  sort?: "recent" | "popular" | "highest_rated" | "alphabetical";
  page?: number;
  pageSize?: number;
}

export async function explorePublishedPieces(filters: ExploreFilters = {}) {
  const db = getDb();
  const page = Math.max(1, Number(filters.page ?? 1));
  const pageSize = Math.min(24, Math.max(1, Number(filters.pageSize ?? 12)));

  const conditions = [
    eq(literaryPieces.status, "published"),
    isNull(literaryPieces.deletedAt),
  ];

  if (filters.genre && filters.genre !== "all") {
    conditions.push(eq(genres.slug, filters.genre));
  }

  if (filters.type && filters.type !== "all") {
    conditions.push(eq(literaryPieces.contentType, filters.type));
  }

  const trimmedQ = filters.q?.trim();
  if (trimmedQ) {
    const pattern = `%${trimmedQ}%`;
    conditions.push(
      or(
        ilike(literaryPieces.title, pattern),
        ilike(literaryPieces.authorOrSource, pattern),
        ilike(literaryPieces.keywords, pattern),
        ilike(literaryPieces.description, pattern),
        ilike(genres.name, pattern)
      )!
    );
  }

  const matchedRows = await db
    .select(basePieceSelection())
    .from(literaryPieces)
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .where(and(...conditions))
    .orderBy(desc(literaryPieces.publishedAt), desc(literaryPieces.createdAt));

  const enriched = await enrichPieceSummaries(matchedRows);

  const sort = filters.sort ?? "recent";
  const sorted = [...enriched].sort((a, b) => {
    if (sort === "popular") {
      return b.listenCount - a.listenCount || b.ratingCount - a.ratingCount;
    }
    if (sort === "highest_rated") {
      return (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.ratingCount - a.ratingCount;
    }
    if (sort === "alphabetical") {
      return a.title.localeCompare(b.title, "fil");
    }
    const ta = (a.publishedAt ?? a.createdAt).getTime();
    const tb = (b.publishedAt ?? b.createdAt).getTime();
    return tb - ta;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages,
  };
}

export async function getPieceDetail(
  idOrSlug: string,
  viewer?: { id: string; role: "student" | "admin" } | null
) {
  const db = getDb();

  const whereMatch = UUID_REGEX.test(idOrSlug)
    ? eq(literaryPieces.id, idOrSlug)
    : eq(literaryPieces.slug, idOrSlug);

  const [pieceRow] = await db
    .select({
      ...basePieceSelection(),
      mediaFileId: literaryPieces.mediaFileId,
      language: literaryPieces.language,
      mediaUrl: mediaFiles.url,
      mediaMimeType: mediaFiles.mimeType,
      mediaFileName: mediaFiles.fileName,
      mediaFileSizeBytes: mediaFiles.fileSizeBytes,
      deletedAt: literaryPieces.deletedAt,
    })
    .from(literaryPieces)
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .leftJoin(mediaFiles, eq(literaryPieces.mediaFileId, mediaFiles.id))
    .where(whereMatch)
    .limit(1);

  if (!pieceRow || pieceRow.deletedAt) {
    return null;
  }

  // Only published pieces are accessible to students/public; drafts/archived only for admin
  if (pieceRow.status !== "published" && viewer?.role !== "admin") {
    return null;
  }

  const [
    [transcriptRow],
    segmentRows,
    approvedReviewRows,
    [listenAgg],
    viewerHistoryRows,
    viewerFavoriteRows,
    viewerReviewRows,
    relatedRows,
  ] = await Promise.all([
    db
      .select()
      .from(transcripts)
      .where(eq(transcripts.pieceId, pieceRow.id))
      .limit(1),
    db
      .select()
      .from(transcriptSegments)
      .where(eq(transcriptSegments.pieceId, pieceRow.id))
      .orderBy(asc(transcriptSegments.segmentIndex)),
    db
      .select({
        id: reviews.id,
        studentId: reviews.studentId,
        studentName: userTable.name,
        studentUsername: userTable.username,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        updatedAt: reviews.updatedAt,
      })
      .from(reviews)
      .innerJoin(userTable, eq(reviews.studentId, userTable.id))
      .where(
        and(eq(reviews.pieceId, pieceRow.id), eq(reviews.moderationStatus, "approved"))
      )
      .orderBy(desc(reviews.createdAt)),
    db
      .select({
        listenCount: sql<number>`COUNT(*)::int`,
      })
      .from(listeningSessions)
      .where(eq(listeningSessions.pieceId, pieceRow.id)),
    viewer
      ? db
          .select()
          .from(listeningHistory)
          .where(
            and(
              eq(listeningHistory.pieceId, pieceRow.id),
              eq(listeningHistory.studentId, viewer.id)
            )
          )
          .limit(1)
      : Promise.resolve([]),
    viewer
      ? db
          .select({ id: favorites.id })
          .from(favorites)
          .where(
            and(eq(favorites.pieceId, pieceRow.id), eq(favorites.studentId, viewer.id))
          )
          .limit(1)
      : Promise.resolve([]),
    viewer
      ? db
          .select()
          .from(reviews)
          .where(and(eq(reviews.pieceId, pieceRow.id), eq(reviews.studentId, viewer.id)))
          .limit(1)
      : Promise.resolve([]),
    db
      .select(basePieceSelection())
      .from(literaryPieces)
      .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
      .where(
        and(
          eq(literaryPieces.genreId, pieceRow.genreId),
          eq(literaryPieces.status, "published"),
          isNull(literaryPieces.deletedAt),
          sql`${literaryPieces.id} <> ${pieceRow.id}`
        )
      )
      .orderBy(desc(literaryPieces.publishedAt))
      .limit(4),
  ]);

  const ratingCount = approvedReviewRows.length;
  const avgRating =
    ratingCount > 0
      ? Number(
          (
            approvedReviewRows.reduce((sum, r) => sum + r.rating, 0) / ratingCount
          ).toFixed(2)
        )
      : null;

  const related = await enrichPieceSummaries(relatedRows);

  return {
    piece: {
      ...pieceRow,
      contentType: pieceRow.contentType as "audio" | "video" | "text",
      avgRating,
      ratingCount,
      listenCount: listenAgg?.listenCount ?? 0,
    },
    transcript: transcriptRow ?? null,
    segments: segmentRows,
    reviews: approvedReviewRows,
    viewerHistory: viewerHistoryRows[0] ?? null,
    isFavorited: viewerFavoriteRows.length > 0,
    viewerReview: viewerReviewRows[0] ?? null,
    relatedPieces: related,
  };
}
