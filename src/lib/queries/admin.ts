import "server-only";
import { and, asc, desc, eq, gte, ilike, isNull, lte, or, sql } from "drizzle-orm";
import {
  adminActivityLogs,
  announcements,
  genres,
  getDb,
  listeningHistory,
  listeningSessions,
  literaryPieces,
  mediaFiles,
  reviews,
  transcripts,
  user as userTable,
} from "@/db";

export type DatePreset = "today" | "week" | "month" | "year" | "custom" | "all";

export function resolveDateRange(
  preset: DatePreset = "month",
  fromStr?: string | null,
  toStr?: string | null
): { startDate: Date | null; endDate: Date; preset: DatePreset } {
  const now = new Date();
  let endDate = new Date(now);
  let startDate: Date | null = null;

  if (preset === "today") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  } else if (preset === "week") {
    startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (preset === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (preset === "year") {
    startDate = new Date(now.getFullYear(), 0, 1);
  } else if (preset === "custom") {
    if (fromStr) {
      const parsedFrom = new Date(fromStr);
      if (!Number.isNaN(parsedFrom.getTime())) startDate = parsedFrom;
    }
    if (toStr) {
      const parsedTo = new Date(toStr);
      if (!Number.isNaN(parsedTo.getTime())) {
        parsedTo.setHours(23, 59, 59, 999);
        endDate = parsedTo;
      }
    }
  }

  return { startDate, endDate, preset };
}

export async function getAdminDashboardAnalytics(
  preset: DatePreset = "all",
  fromStr?: string | null,
  toStr?: string | null
) {
  const db = getDb();
  const { startDate, endDate } = resolveDateRange(preset, fromStr, toStr);

  const sessionRangeCond = startDate
    ? and(gte(listeningSessions.startedAt, startDate), lte(listeningSessions.startedAt, endDate))
    : lte(listeningSessions.startedAt, endDate);

  const studentRangeCond = startDate
    ? and(
        eq(userTable.role, "student"),
        gte(userTable.createdAt, startDate),
        lte(userTable.createdAt, endDate)
      )
    : and(eq(userTable.role, "student"), lte(userTable.createdAt, endDate));

  const reviewRangeCond = startDate
    ? and(
        eq(reviews.moderationStatus, "approved"),
        gte(reviews.createdAt, startDate),
        lte(reviews.createdAt, endDate)
      )
    : and(eq(reviews.moderationStatus, "approved"), lte(reviews.createdAt, endDate));

  const [
    [studentCounts],
    [pieceCounts],
    [sessionCounts],
    [ratingCounts],
    popularGenres,
    mostListenedPieces,
    topRatedPieces,
    studentRegsRaw,
    sessionsRaw,
  ] = await Promise.all([
    db
      .select({
        total: sql<number>`COUNT(*)::int`,
        active: sql<number>`COUNT(*) FILTER (WHERE ${userTable.accountStatus} = 'active')::int`,
      })
      .from(userTable)
      .where(eq(userTable.role, "student")),
    db
      .select({
        published: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.status} = 'published')::int`,
        draft: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.status} = 'draft')::int`,
        archived: sql<number>`COUNT(*) FILTER (WHERE ${literaryPieces.status} = 'archived')::int`,
      })
      .from(literaryPieces)
      .where(isNull(literaryPieces.deletedAt)),
    db
      .select({
        total: sql<number>`COUNT(*)::int`,
      })
      .from(listeningSessions)
      .where(sessionRangeCond),
    db
      .select({
        total: sql<number>`COUNT(*)::int`,
        avgRating: sql<number>`ROUND(AVG(${reviews.rating})::numeric, 2)::float`,
      })
      .from(reviews)
      .where(reviewRangeCond),
    db
      .select({
        name: genres.name,
        pieceCount: sql<number>`COUNT(DISTINCT ${literaryPieces.id})::int`,
        listenCount: sql<number>`COUNT(${listeningSessions.id})::int`,
      })
      .from(genres)
      .leftJoin(
        literaryPieces,
        and(eq(literaryPieces.genreId, genres.id), isNull(literaryPieces.deletedAt))
      )
      .leftJoin(
        listeningSessions,
        and(eq(listeningSessions.pieceId, literaryPieces.id), sessionRangeCond)
      )
      .groupBy(genres.id, genres.name)
      .orderBy(desc(sql`COUNT(${listeningSessions.id})`), desc(sql`COUNT(DISTINCT ${literaryPieces.id})`))
      .limit(8),
    db
      .select({
        id: literaryPieces.id,
        title: literaryPieces.title,
        sessions: sql<number>`COUNT(${listeningSessions.id})::int`,
        completed: sql<number>`COUNT(${listeningSessions.id}) FILTER (WHERE ${listeningSessions.completedInSession} = true)::int`,
      })
      .from(literaryPieces)
      .leftJoin(
        listeningSessions,
        and(eq(listeningSessions.pieceId, literaryPieces.id), sessionRangeCond)
      )
      .where(isNull(literaryPieces.deletedAt))
      .groupBy(literaryPieces.id, literaryPieces.title)
      .orderBy(desc(sql`COUNT(${listeningSessions.id})`))
      .limit(7),
    db
      .select({
        id: literaryPieces.id,
        title: literaryPieces.title,
        avgRating: sql<number>`COALESCE(ROUND(AVG(${reviews.rating})::numeric, 2)::float, 0)`,
        reviewCount: sql<number>`COUNT(${reviews.id})::int`,
      })
      .from(literaryPieces)
      .innerJoin(
        reviews,
        and(eq(reviews.pieceId, literaryPieces.id), reviewRangeCond)
      )
      .where(isNull(literaryPieces.deletedAt))
      .groupBy(literaryPieces.id, literaryPieces.title)
      .orderBy(desc(sql`AVG(${reviews.rating})`), desc(sql`COUNT(${reviews.id})`))
      .limit(7),
    db
      .select({
        createdAt: userTable.createdAt,
      })
      .from(userTable)
      .where(studentRangeCond)
      .orderBy(asc(userTable.createdAt)),
    db
      .select({
        startedAt: listeningSessions.startedAt,
        durationSeconds: listeningSessions.durationSeconds,
        completedInSession: listeningSessions.completedInSession,
      })
      .from(listeningSessions)
      .where(sessionRangeCond)
      .orderBy(asc(listeningSessions.startedAt)),
  ]);

  const bucketByMonth = preset === "year" || preset === "all";
  const formatBucket = (d: Date) =>
    bucketByMonth
      ? d.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
      : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  const regMap = new Map<string, number>();
  for (const r of studentRegsRaw) {
    const key = formatBucket(r.createdAt);
    regMap.set(key, (regMap.get(key) ?? 0) + 1);
  }

  const activityMap = new Map<
    string,
    { label: string; sessions: number; minutes: number; completed: number; inProgress: number }
  >();
  for (const s of sessionsRaw) {
    const key = formatBucket(s.startedAt);
    const cur = activityMap.get(key) ?? {
      label: key,
      sessions: 0,
      minutes: 0,
      completed: 0,
      inProgress: 0,
    };
    cur.sessions += 1;
    cur.minutes += Math.round(s.durationSeconds / 60);
    if (s.completedInSession) cur.completed += 1;
    else cur.inProgress += 1;
    activityMap.set(key, cur);
  }

  const mostPopularGenre =
    popularGenres.find((g) => g.listenCount > 0 || g.pieceCount > 0)?.name ?? null;

  return {
    cards: {
      totalStudents: studentCounts?.total ?? 0,
      activeStudents: studentCounts?.active ?? 0,
      totalPublishedPieces: pieceCounts?.published ?? 0,
      totalDraftPieces: pieceCounts?.draft ?? 0,
      totalArchivedPieces: pieceCounts?.archived ?? 0,
      totalListeningActivities: sessionCounts?.total ?? 0,
      totalRatings: ratingCounts?.total ?? 0,
      avgPlatformRating: ratingCounts?.avgRating ?? null,
      mostPopularGenre,
    },
    charts: {
      registrationTrends: Array.from(regMap.entries()).map(([label, students]) => ({
        label,
        students,
      })),
      mostListenedPieces: mostListenedPieces.map((p) => ({
        title: p.title.length > 22 ? `${p.title.slice(0, 20)}…` : p.title,
        fullTitle: p.title,
        sessions: p.sessions,
        completed: p.completed,
      })),
      popularGenres: popularGenres.filter((g) => g.pieceCount > 0 || g.listenCount > 0),
      listeningActivity: Array.from(activityMap.values()),
      topRatedPieces: topRatedPieces.map((p) => ({
        title: p.title.length > 22 ? `${p.title.slice(0, 20)}…` : p.title,
        fullTitle: p.title,
        avgRating: Number(p.avgRating),
        reviews: p.reviewCount,
      })),
    },
  };
}

export async function getAdminPiecesList(filters?: {
  q?: string;
  status?: string;
  contentType?: string;
}) {
  const db = getDb();
  const conditions = [isNull(literaryPieces.deletedAt)];

  if (filters?.status && filters.status !== "all") {
    conditions.push(eq(literaryPieces.status, filters.status));
  }
  if (filters?.contentType && filters.contentType !== "all") {
    conditions.push(eq(literaryPieces.contentType, filters.contentType));
  }
  if (filters?.q?.trim()) {
    const p = `%${filters.q.trim()}%`;
    conditions.push(
      or(ilike(literaryPieces.title, p), ilike(literaryPieces.authorOrSource, p))!
    );
  }

  const rows = await db
    .select({
      id: literaryPieces.id,
      slug: literaryPieces.slug,
      title: literaryPieces.title,
      authorOrSource: literaryPieces.authorOrSource,
      genreId: literaryPieces.genreId,
      genreName: genres.name,
      contentType: literaryPieces.contentType,
      status: literaryPieces.status,
      isFeatured: literaryPieces.isFeatured,
      isPublicSample: literaryPieces.isPublicSample,
      durationSeconds: literaryPieces.durationSeconds,
      coverImageUrl: literaryPieces.coverImageUrl,
      publishedAt: literaryPieces.publishedAt,
      createdAt: literaryPieces.createdAt,
      updatedAt: literaryPieces.updatedAt,
      verificationStatus: transcripts.verificationStatus,
      sttModel: transcripts.sttModel,
      mediaUrl: mediaFiles.url,
      listenCount: sql<number>`(SELECT COUNT(*)::int FROM listening_sessions ls WHERE ls.piece_id = ${literaryPieces.id})`,
      ratingCount: sql<number>`(SELECT COUNT(*)::int FROM reviews rv WHERE rv.piece_id = ${literaryPieces.id} AND rv.moderation_status = 'approved')`,
      avgRating: sql<number>`(SELECT ROUND(AVG(rv.rating)::numeric, 2)::float FROM reviews rv WHERE rv.piece_id = ${literaryPieces.id} AND rv.moderation_status = 'approved')`,
    })
    .from(literaryPieces)
    .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
    .leftJoin(transcripts, eq(transcripts.pieceId, literaryPieces.id))
    .leftJoin(mediaFiles, eq(literaryPieces.mediaFileId, mediaFiles.id))
    .where(and(...conditions))
    .orderBy(desc(literaryPieces.updatedAt));

  return rows;
}

export async function getAdminStudentsList(search = "", status = "all") {
  const db = getDb();
  const conditions = [eq(userTable.role, "student")];

  if (status === "active" || status === "deactivated") {
    conditions.push(eq(userTable.accountStatus, status));
  }

  if (search.trim()) {
    const p = `%${search.trim()}%`;
    conditions.push(
      or(
        ilike(userTable.name, p),
        ilike(userTable.email, p),
        ilike(userTable.username, p),
        ilike(userTable.studentId, p)
      )!
    );
  }

  return db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      username: userTable.username,
      studentId: userTable.studentId,
      gradeOrSection: userTable.gradeOrSection,
      assignedAdminId: userTable.assignedAdminId,
      assignedAdminName: sql<string | null>`(SELECT u2.name FROM "user" u2 WHERE u2.id = "user"."assigned_admin_id" LIMIT 1)`,
      accountStatus: userTable.accountStatus,
      banned: userTable.banned,
      createdAt: userTable.createdAt,
      exploredCount: sql<number>`(SELECT COUNT(*)::int FROM listening_history lh WHERE lh.student_id = "user"."id")`,
      completedCount: sql<number>`(SELECT COUNT(*)::int FROM listening_history lh WHERE lh.student_id = "user"."id" AND lh.completed = true)`,
      totalListenedSeconds: sql<number>`(SELECT COALESCE(SUM(ls.duration_seconds), 0)::int FROM listening_sessions ls WHERE ls.student_id = "user"."id")`,
      reviewCount: sql<number>`(SELECT COUNT(*)::int FROM reviews rv WHERE rv.student_id = "user"."id")`,
    })
    .from(userTable)
    .where(and(...conditions))
    .orderBy(desc(userTable.createdAt));
}

export async function getAdminAccountsList() {
  const db = getDb();
  return db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      username: userTable.username,
    })
    .from(userTable)
    .where(eq(userTable.role, "admin"))
    .orderBy(asc(userTable.name));
}

export async function getAdminStudentDetail(studentId: string) {
  const db = getDb();
  const [student] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      username: userTable.username,
      studentId: userTable.studentId,
      gradeOrSection: userTable.gradeOrSection,
      assignedAdminId: userTable.assignedAdminId,
      assignedAdminName: sql<string | null>`(SELECT u2.name FROM "user" u2 WHERE u2.id = "user"."assigned_admin_id" LIMIT 1)`,
      accountStatus: userTable.accountStatus,
      banned: userTable.banned,
      banReason: userTable.banReason,
      createdAt: userTable.createdAt,
    })
    .from(userTable)
    .where(and(eq(userTable.id, studentId), eq(userTable.role, "student")))
    .limit(1);

  if (!student) return null;

  const [history, studentReviews] = await Promise.all([
    db
      .select({
        id: listeningHistory.id,
        pieceId: literaryPieces.id,
        pieceTitle: literaryPieces.title,
        genreName: genres.name,
        contentType: literaryPieces.contentType,
        progressPercent: listeningHistory.progressPercent,
        totalListenedSeconds: listeningHistory.totalListenedSeconds,
        completed: listeningHistory.completed,
        lastAccessedAt: listeningHistory.lastAccessedAt,
      })
      .from(listeningHistory)
      .innerJoin(literaryPieces, eq(listeningHistory.pieceId, literaryPieces.id))
      .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
      .where(eq(listeningHistory.studentId, studentId))
      .orderBy(desc(listeningHistory.lastAccessedAt)),
    db
      .select({
        id: reviews.id,
        pieceId: literaryPieces.id,
        pieceTitle: literaryPieces.title,
        rating: reviews.rating,
        comment: reviews.comment,
        moderationStatus: reviews.moderationStatus,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(literaryPieces, eq(reviews.pieceId, literaryPieces.id))
      .where(eq(reviews.studentId, studentId))
      .orderBy(desc(reviews.createdAt)),
  ]);

  return { student, history, reviews: studentReviews };
}

export async function getAdminReviewsList(filters?: {
  q?: string;
  pieceId?: string;
  rating?: number;
  sort?: "newest" | "oldest";
}) {
  const db = getDb();
  const conditions = [];

  if (filters?.pieceId && filters.pieceId !== "all") {
    conditions.push(eq(reviews.pieceId, filters.pieceId));
  }
  if (filters?.rating && filters.rating >= 1 && filters.rating <= 5) {
    conditions.push(eq(reviews.rating, filters.rating));
  }
  if (filters?.q?.trim()) {
    const p = `%${filters.q.trim()}%`;
    conditions.push(
      or(
        ilike(reviews.comment, p),
        ilike(userTable.name, p),
        ilike(userTable.username, p),
        ilike(literaryPieces.title, p)
      )!
    );
  }

  return db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      moderationStatus: reviews.moderationStatus,
      moderationNote: reviews.moderationNote,
      createdAt: reviews.createdAt,
      pieceId: literaryPieces.id,
      pieceSlug: literaryPieces.slug,
      pieceTitle: literaryPieces.title,
      studentId: userTable.id,
      studentName: userTable.name,
      studentUsername: userTable.username,
    })
    .from(reviews)
    .innerJoin(literaryPieces, eq(reviews.pieceId, literaryPieces.id))
    .innerJoin(userTable, eq(reviews.studentId, userTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(filters?.sort === "oldest" ? asc(reviews.createdAt) : desc(reviews.createdAt));
}

export async function getAdminListeningAnalytics(filters?: {
  pieceId?: string;
  studentId?: string;
  from?: string;
  to?: string;
}) {
  const db = getDb();
  const conditions = [];

  if (filters?.pieceId && filters.pieceId !== "all") {
    conditions.push(eq(listeningSessions.pieceId, filters.pieceId));
  }
  if (filters?.studentId && filters.studentId !== "all") {
    conditions.push(eq(listeningSessions.studentId, filters.studentId));
  }
  if (filters?.from) {
    const f = new Date(filters.from);
    if (!Number.isNaN(f.getTime())) conditions.push(gte(listeningSessions.startedAt, f));
  }
  if (filters?.to) {
    const t = new Date(filters.to);
    if (!Number.isNaN(t.getTime())) {
      t.setHours(23, 59, 59, 999);
      conditions.push(lte(listeningSessions.startedAt, t));
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [[overall], records, pieceStats, studentOptions, pieceOptions] = await Promise.all([
    db
      .select({
        totalSessions: sql<number>`COUNT(*)::int`,
        uniqueListeners: sql<number>`COUNT(DISTINCT ${listeningSessions.studentId})::int`,
        avgDurationSeconds: sql<number>`COALESCE(ROUND(AVG(${listeningSessions.durationSeconds}))::int, 0)`,
        completedSessions: sql<number>`COUNT(*) FILTER (WHERE ${listeningSessions.completedInSession} = true)::int`,
      })
      .from(listeningSessions)
      .where(whereClause),
    db
      .select({
        id: listeningSessions.id,
        studentId: userTable.id,
        studentName: userTable.name,
        studentNumber: userTable.studentId,
        pieceId: literaryPieces.id,
        pieceTitle: literaryPieces.title,
        genreName: genres.name,
        startedAt: listeningSessions.startedAt,
        durationSeconds: listeningSessions.durationSeconds,
        progressPercent: listeningSessions.progressPercent,
        completedInSession: listeningSessions.completedInSession,
      })
      .from(listeningSessions)
      .innerJoin(userTable, eq(listeningSessions.studentId, userTable.id))
      .innerJoin(literaryPieces, eq(listeningSessions.pieceId, literaryPieces.id))
      .innerJoin(genres, eq(literaryPieces.genreId, genres.id))
      .where(whereClause)
      .orderBy(desc(listeningSessions.startedAt))
      .limit(100),
    filters?.pieceId && filters.pieceId !== "all"
      ? db
          .select({
            pieceTitle: literaryPieces.title,
            uniqueListeners: sql<number>`COUNT(DISTINCT ${listeningSessions.studentId})::int`,
            totalSessions: sql<number>`COUNT(${listeningSessions.id})::int`,
            avgDurationSeconds: sql<number>`COALESCE(ROUND(AVG(${listeningSessions.durationSeconds}))::int, 0)`,
            completionRate: sql<number>`CASE WHEN COUNT(${listeningSessions.id}) > 0 THEN ROUND((COUNT(*) FILTER (WHERE ${listeningSessions.completedInSession} = true)::numeric / COUNT(${listeningSessions.id})) * 100)::int ELSE 0 END`,
            avgRating: sql<number>`(SELECT ROUND(AVG(r.rating)::numeric, 2)::float FROM reviews r WHERE r.piece_id = ${literaryPieces.id} AND r.moderation_status = 'approved')`,
            reviewCount: sql<number>`(SELECT COUNT(*)::int FROM reviews r WHERE r.piece_id = ${literaryPieces.id} AND r.moderation_status = 'approved')`,
          })
          .from(literaryPieces)
          .leftJoin(listeningSessions, eq(listeningSessions.pieceId, literaryPieces.id))
          .where(eq(literaryPieces.id, filters.pieceId))
          .groupBy(literaryPieces.id, literaryPieces.title)
      : Promise.resolve([]),
    db
      .select({ id: userTable.id, name: userTable.name, studentId: userTable.studentId })
      .from(userTable)
      .where(eq(userTable.role, "student"))
      .orderBy(asc(userTable.name)),
    db
      .select({ id: literaryPieces.id, title: literaryPieces.title })
      .from(literaryPieces)
      .where(isNull(literaryPieces.deletedAt))
      .orderBy(asc(literaryPieces.title)),
  ]);

  return {
    overall: overall ?? {
      totalSessions: 0,
      uniqueListeners: 0,
      avgDurationSeconds: 0,
      completedSessions: 0,
    },
    pieceSpecific: pieceStats[0] ?? null,
    records,
    studentOptions,
    pieceOptions,
  };
}

export async function getAdminAnnouncementsAndLogs() {
  const db = getDb();
  const [announcementRows, logRows] = await Promise.all([
    db
      .select({
        id: announcements.id,
        title: announcements.title,
        body: announcements.body,
        targetGroup: announcements.targetGroup,
        publishedAt: announcements.publishedAt,
        authorName: userTable.name,
      })
      .from(announcements)
      .leftJoin(userTable, eq(announcements.createdById, userTable.id))
      .orderBy(desc(announcements.publishedAt))
      .limit(50),
    db
      .select()
      .from(adminActivityLogs)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(150),
  ]);

  return { announcements: announcementRows, logs: logRows };
}
