import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  favorites,
  genres,
  getDb,
  listeningHistory,
  listeningSessions,
  literaryPieces,
  notifications,
  reviews,
} from "@/db";
import { enrichPieceSummaries } from "./public";

export async function getStudentDashboardData(studentId: string) {
  const db = getDb();

  const [historyRows, sessionAggRows, favoriteRows, allPublishedRows] = await Promise.all([
    db
      .select({
        historyId: listeningHistory.id,
        pieceId: listeningHistory.pieceId,
        lastPositionSeconds: listeningHistory.lastPositionSeconds,
        totalListenedSeconds: listeningHistory.totalListenedSeconds,
        progressPercent: listeningHistory.progressPercent,
        completed: listeningHistory.completed,
        completedAt: listeningHistory.completedAt,
        lastAccessedAt: listeningHistory.lastAccessedAt,
        slug: literaryPieces.slug,
        title: literaryPieces.title,
        authorOrSource: literaryPieces.authorOrSource,
        contentType: literaryPieces.contentType,
        coverImageUrl: literaryPieces.coverImageUrl,
        durationSeconds: literaryPieces.durationSeconds,
        genreId: literaryPieces.genreId,
        genreName: genres.name,
        genreSlug: genres.slug,
      })
      .from(listeningHistory)
      .innerJoin(literaryPieces, eq(listeningHistory.pieceId, literaryPieces.id))
      .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
      .where(
        and(
          eq(listeningHistory.studentId, studentId),
          eq(literaryPieces.status, "published"),
          isNull(literaryPieces.deletedAt)
        )
      )
      .orderBy(desc(listeningHistory.lastAccessedAt)),
    db
      .select({
        sessionCount: sql<number>`COUNT(*)::int`,
        totalDurationSeconds: sql<number>`COALESCE(SUM(${listeningSessions.durationSeconds}), 0)::int`,
      })
      .from(listeningSessions)
      .where(eq(listeningSessions.studentId, studentId)),
    db
      .select({
        pieceId: favorites.pieceId,
        genreId: literaryPieces.genreId,
      })
      .from(favorites)
      .innerJoin(literaryPieces, eq(favorites.pieceId, literaryPieces.id))
      .where(eq(favorites.studentId, studentId)),
    db
      .select({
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
      })
      .from(literaryPieces)
      .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
      .where(
        and(eq(literaryPieces.status, "published"), isNull(literaryPieces.deletedAt))
      )
      .orderBy(desc(literaryPieces.publishedAt), desc(literaryPieces.createdAt)),
  ]);

  const enrichedPublished = await enrichPieceSummaries(allPublishedRows);

  // Compute student's favorite genre from listening history + favorites
  const genreAffinity = new Map<string, { name: string; score: number }>();
  for (const h of historyRows) {
    const cur = genreAffinity.get(h.genreId) ?? { name: h.genreName, score: 0 };
    cur.score += 2 + Math.round(h.progressPercent / 50);
    genreAffinity.set(h.genreId, cur);
  }
  for (const fav of favoriteRows) {
    const matchPiece = enrichedPublished.find((p) => p.id === fav.pieceId);
    if (matchPiece) {
      const cur = genreAffinity.get(fav.genreId) ?? {
        name: matchPiece.genreName,
        score: 0,
      };
      cur.score += 2;
      genreAffinity.set(fav.genreId, cur);
    }
  }

  let favoriteGenre: string | null = null;
  let topGenreId: string | null = null;
  let bestScore = -1;
  for (const [gid, info] of genreAffinity.entries()) {
    if (info.score > bestScore) {
      bestScore = info.score;
      favoriteGenre = info.name;
      topGenreId = gid;
    }
  }

  const completedIds = new Set(
    historyRows.filter((h) => h.completed).map((h) => h.pieceId)
  );
  const exploredGenreIds = new Set([
    ...historyRows.map((h) => h.genreId),
    ...favoriteRows.map((f) => f.genreId),
  ]);

  const continueListening = [
    ...historyRows.filter((h) => !h.completed),
    ...historyRows.filter((h) => h.completed),
  ].slice(0, 6);

  const recommendedPieces = [...enrichedPublished]
    .filter((p) => !completedIds.has(p.id))
    .sort((a, b) => {
      const aBoost =
        (a.genreId === topGenreId ? 10 : exploredGenreIds.has(a.genreId) ? 5 : 0) +
        a.listenCount;
      const bBoost =
        (b.genreId === topGenreId ? 10 : exploredGenreIds.has(b.genreId) ? 5 : 0) +
        b.listenCount;
      return bBoost - aBoost;
    })
    .slice(0, 6);

  const recentlyAdded = [...enrichedPublished].slice(0, 4);
  const popularPieces = [...enrichedPublished]
    .sort((a, b) => b.listenCount - a.listenCount || (b.avgRating ?? 0) - (a.avgRating ?? 0))
    .slice(0, 4);

  const featuredActivity =
    continueListening[0] ??
    (enrichedPublished[0]
      ? {
          pieceId: enrichedPublished[0].id,
          slug: enrichedPublished[0].slug,
          title: enrichedPublished[0].title,
          genreName: enrichedPublished[0].genreName,
          contentType: enrichedPublished[0].contentType,
          coverImageUrl: enrichedPublished[0].coverImageUrl,
          durationSeconds: enrichedPublished[0].durationSeconds,
          lastPositionSeconds: 0,
          progressPercent: 0,
          completed: false,
        }
      : null);

  return {
    stats: {
      totalPiecesExplored: historyRows.length,
      totalListeningActivities: sessionAggRows[0]?.sessionCount ?? 0,
      totalListeningSeconds: sessionAggRows[0]?.totalDurationSeconds ?? 0,
      totalCompletedPieces: completedIds.size,
      favoriteGenre,
    },
    featuredActivity,
    continueListening,
    recommendedPieces:
      recommendedPieces.length > 0 ? recommendedPieces : enrichedPublished.slice(0, 6),
    recentlyAdded,
    popularPieces,
  };
}

export async function getStudentHistoryList(
  studentId: string,
  filter: "all" | "recent" | "completed" | "in_progress" = "all"
) {
  const db = getDb();

  const conditions = [eq(listeningHistory.studentId, studentId)];
  if (filter === "completed") {
    conditions.push(eq(listeningHistory.completed, true));
  } else if (filter === "in_progress") {
    conditions.push(eq(listeningHistory.completed, false));
  }

  const rows = await db
    .select({
      id: listeningHistory.id,
      pieceId: literaryPieces.id,
      slug: literaryPieces.slug,
      title: literaryPieces.title,
      authorOrSource: literaryPieces.authorOrSource,
      coverImageUrl: literaryPieces.coverImageUrl,
      contentType: literaryPieces.contentType,
      durationSeconds: literaryPieces.durationSeconds,
      pieceDeletedAt: literaryPieces.deletedAt,
      genreName: genres.name,
      genreSlug: genres.slug,
      lastPositionSeconds: listeningHistory.lastPositionSeconds,
      totalListenedSeconds: listeningHistory.totalListenedSeconds,
      progressPercent: listeningHistory.progressPercent,
      completed: listeningHistory.completed,
      completedAt: listeningHistory.completedAt,
      lastAccessedAt: listeningHistory.lastAccessedAt,
    })
    .from(listeningHistory)
    .innerJoin(literaryPieces, eq(listeningHistory.pieceId, literaryPieces.id))
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .where(and(...conditions))
    .orderBy(desc(listeningHistory.lastAccessedAt));

  if (filter === "recent") {
    return rows.slice(0, 10);
  }
  return rows;
}

export async function getStudentFavoritesList(studentId: string) {
  const db = getDb();

  const rows = await db
    .select({
      favoriteId: favorites.id,
      savedAt: favorites.createdAt,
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
    })
    .from(favorites)
    .innerJoin(literaryPieces, eq(favorites.pieceId, literaryPieces.id))
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .where(
      and(
        eq(favorites.studentId, studentId),
        eq(literaryPieces.status, "published"),
        isNull(literaryPieces.deletedAt)
      )
    )
    .orderBy(desc(favorites.createdAt));

  return enrichPieceSummaries(rows);
}

export async function getStudentReviewsList(studentId: string) {
  const db = getDb();

  return db
    .select({
      id: reviews.id,
      pieceId: literaryPieces.id,
      pieceSlug: literaryPieces.slug,
      pieceTitle: literaryPieces.title,
      coverImageUrl: literaryPieces.coverImageUrl,
      genreName: genres.name,
      contentType: literaryPieces.contentType,
      rating: reviews.rating,
      comment: reviews.comment,
      moderationStatus: reviews.moderationStatus,
      createdAt: reviews.createdAt,
      updatedAt: reviews.updatedAt,
    })
    .from(reviews)
    .innerJoin(literaryPieces, eq(reviews.pieceId, literaryPieces.id))
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .where(eq(reviews.studentId, studentId))
    .orderBy(desc(reviews.updatedAt));
}

export async function getNotificationsForUser(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(60);

  const unreadCount = rows.filter((r) => !r.isRead).length;
  return { items: rows, unreadCount };
}

export async function getStudentFavoriteIds(studentId: string, pieceIds: string[]) {
  if (pieceIds.length === 0) return new Set<string>();
  const db = getDb();
  const rows = await db
    .select({ pieceId: favorites.pieceId })
    .from(favorites)
    .where(and(eq(favorites.studentId, studentId), inArray(favorites.pieceId, pieceIds)));
  return new Set(rows.map((r) => r.pieceId));
}
