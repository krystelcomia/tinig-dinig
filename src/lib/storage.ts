import "server-only";
import { del } from "@vercel/blob";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { getDb, literaryPieces, mediaFiles } from "@/db";

export const ALLOWED_AUDIO_MIME_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/ogg",
  "audio/webm",
  "audio/aac",
  "audio/flac",
];

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
];

export const ALLOWED_COVER_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export const MAX_FILE_SIZES = {
  audio: 120 * 1024 * 1024, // 120 MB
  video: 350 * 1024 * 1024, // 350 MB
  cover: 10 * 1024 * 1024, // 10 MB
} as const;

export type MediaKind = keyof typeof MAX_FILE_SIZES;

export function getAllowedMimeTypes(kind: MediaKind): string[] {
  if (kind === "audio") return ALLOWED_AUDIO_MIME_TYPES;
  if (kind === "video") return ALLOWED_VIDEO_MIME_TYPES;
  return ALLOWED_COVER_MIME_TYPES;
}

/**
 * Deletes a media file from Vercel Blob ONLY if no other active literary piece
 * references it, preventing accidental broken playback or orphaned references.
 */
export async function deleteMediaIfUnreferenced(
  mediaFileId: string,
  excludePieceId?: string
): Promise<{ deletedFromBlob: boolean; reason?: string }> {
  const db = getDb();

  const [media] = await db
    .select()
    .from(mediaFiles)
    .where(eq(mediaFiles.id, mediaFileId))
    .limit(1);

  if (!media) {
    return { deletedFromBlob: false, reason: "Media record not found" };
  }

  const refCondition = and(
    or(
      eq(literaryPieces.mediaFileId, mediaFileId),
      eq(literaryPieces.coverMediaFileId, mediaFileId)
    ),
    isNull(literaryPieces.deletedAt)
  );

  const refs = await db
    .select({ id: literaryPieces.id })
    .from(literaryPieces)
    .where(
      excludePieceId
        ? and(refCondition, sql`${literaryPieces.id} <> ${excludePieceId}`)
        : refCondition
    );

  if (refs.length > 0) {
    return {
      deletedFromBlob: false,
      reason: `Referenced by ${refs.length} active piece(s)`,
    };
  }

  try {
    if (media.url && process.env.BLOB_READ_WRITE_TOKEN) {
      await del(media.url);
    }
  } catch (error) {
    console.error("Failed to remove blob object:", error);
  }

  await db
    .update(mediaFiles)
    .set({ deletedAt: new Date() })
    .where(eq(mediaFiles.id, mediaFileId));

  return { deletedFromBlob: true };
}
