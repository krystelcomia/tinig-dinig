import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/dal";
import { getDb, mediaFiles } from "@/db";

const RegisterMediaSchema = z.object({
  url: z.string().url(),
  pathname: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  fileSizeBytes: z.number().int().nonnegative(),
  durationSeconds: z.number().nonnegative().nullable().optional(),
  mediaKind: z.enum(["audio", "video", "cover"]),
});

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const raw = await request.json();
    const parsed = RegisterMediaSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Hindi wastong metadata ng media.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(mediaFiles)
      .values({
        url: parsed.data.url,
        pathname: parsed.data.pathname,
        fileName: parsed.data.fileName,
        mimeType: parsed.data.mimeType,
        fileSizeBytes: parsed.data.fileSizeBytes,
        durationSeconds: parsed.data.durationSeconds ?? null,
        mediaKind: parsed.data.mediaKind,
        uploadedById: user.id,
      })
      .returning();

    return NextResponse.json({ mediaFile: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to register media file:", error);
    return NextResponse.json({ error: "Nabigo sa pagtatala ng media file." }, { status: 500 });
  }
}
