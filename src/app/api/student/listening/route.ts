import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { COMPLETION_THRESHOLD_PERCENT } from "@/lib/constants";
import {
  getDb,
  listeningHistory,
  listeningSessions,
  literaryPieces,
} from "@/db";

const TrackListeningSchema = z.object({
  pieceId: z.string().uuid(),
  sessionId: z.string().uuid().optional().nullable(),
  positionSeconds: z.number().min(0).default(0),
  deltaSeconds: z.number().int().min(0).max(120).default(0),
  durationSeconds: z.number().min(0).optional(),
  textReadProgressPercent: z.number().int().min(0).max(100).optional(),
});

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user) {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const parsed = TrackListeningSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
    }

    const { pieceId, sessionId, positionSeconds, deltaSeconds, durationSeconds, textReadProgressPercent } =
      parsed.data;

    const db = getDb();
    const [piece] = await db
      .select({
        id: literaryPieces.id,
        contentType: literaryPieces.contentType,
        durationSeconds: literaryPieces.durationSeconds,
        status: literaryPieces.status,
      })
      .from(literaryPieces)
      .where(and(eq(literaryPieces.id, pieceId), isNull(literaryPieces.deletedAt)))
      .limit(1);

    if (!piece || (piece.status !== "published" && user.role !== "admin")) {
      return NextResponse.json({ error: "Hindi natagpuan ang piyesa." }, { status: 404 });
    }

    const effectiveDuration = Math.max(
      piece.durationSeconds || 0,
      Math.round(durationSeconds || 0)
    );

    const [existingHistory] = await db
      .select()
      .from(listeningHistory)
      .where(
        and(
          eq(listeningHistory.studentId, user.id),
          eq(listeningHistory.pieceId, pieceId)
        )
      )
      .limit(1);

    let computedProgress = 0;
    if (piece.contentType === "text") {
      computedProgress = Math.max(
        existingHistory?.progressPercent ?? 0,
        textReadProgressPercent ?? 0
      );
    } else if (effectiveDuration > 0) {
      const pct = Math.min(100, Math.round((positionSeconds / effectiveDuration) * 100));
      computedProgress = Math.max(existingHistory?.progressPercent ?? 0, pct);
    }

    const maxPos = Math.max(existingHistory?.maxPositionSeconds ?? 0, positionSeconds);
    const totalSeconds = (existingHistory?.totalListenedSeconds ?? 0) + deltaSeconds;
    const isCompletedNow =
      Boolean(existingHistory?.completed) || computedProgress >= COMPLETION_THRESHOLD_PERCENT;
    const now = new Date();

    if (existingHistory) {
      await db
        .update(listeningHistory)
        .set({
          lastPositionSeconds: positionSeconds,
          maxPositionSeconds: maxPos,
          totalListenedSeconds: totalSeconds,
          progressPercent: computedProgress,
          completed: isCompletedNow,
          completedAt: existingHistory.completedAt ?? (isCompletedNow ? now : null),
          lastAccessedAt: now,
          updatedAt: now,
        })
        .where(eq(listeningHistory.id, existingHistory.id));
    } else {
      await db.insert(listeningHistory).values({
        studentId: user.id,
        pieceId,
        lastPositionSeconds: positionSeconds,
        maxPositionSeconds: maxPos,
        totalListenedSeconds: totalSeconds,
        progressPercent: computedProgress,
        completed: isCompletedNow,
        completedAt: isCompletedNow ? now : null,
        lastAccessedAt: now,
      });
    }

    // Only create/update an active listening session once actual playback or reading progress occurs
    let resolvedSessionId = sessionId ?? null;
    if (deltaSeconds > 0 || (piece.contentType === "text" && (textReadProgressPercent ?? 0) >= 20)) {
      if (resolvedSessionId) {
        const [existingSession] = await db
          .select()
          .from(listeningSessions)
          .where(
            and(
              eq(listeningSessions.id, resolvedSessionId),
              eq(listeningSessions.studentId, user.id)
            )
          )
          .limit(1);

        if (existingSession) {
          await db
            .update(listeningSessions)
            .set({
              endedAt: now,
              durationSeconds: existingSession.durationSeconds + deltaSeconds,
              endPositionSeconds: positionSeconds,
              progressPercent: Math.max(existingSession.progressPercent, computedProgress),
              completedInSession:
                existingSession.completedInSession || isCompletedNow,
            })
            .where(eq(listeningSessions.id, existingSession.id));
        } else {
          resolvedSessionId = null;
        }
      }

      if (!resolvedSessionId) {
        const [createdSession] = await db
          .insert(listeningSessions)
          .values({
            studentId: user.id,
            pieceId,
            startedAt: now,
            endedAt: now,
            durationSeconds: deltaSeconds,
            startPositionSeconds: positionSeconds,
            endPositionSeconds: positionSeconds,
            progressPercent: computedProgress,
            completedInSession: isCompletedNow,
          })
          .returning({ id: listeningSessions.id });
        resolvedSessionId = createdSession.id;
      }
    }

    return NextResponse.json({
      ok: true,
      sessionId: resolvedSessionId,
      progressPercent: computedProgress,
      completed: isCompletedNow,
      lastPositionSeconds: positionSeconds,
    });
  } catch (error) {
    console.error("Listening progress tracking error:", error);
    return NextResponse.json({ error: "Nabigo sa pag-save ng progreso." }, { status: 500 });
  }
}
