import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/dal";
import { getAllowedMimeTypes, MAX_FILE_SIZES, type MediaKind } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as HandleUploadBody;

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const user = await getApiUser(request);
        if (!user || user.role !== "admin") {
          throw new Error("Hindi awtorisado: Admin lamang ang maaaring mag-upload ng media.");
        }

        let mediaKind: MediaKind = "audio";
        if (clientPayload) {
          try {
            const parsed = JSON.parse(clientPayload) as { mediaKind?: string };
            if (
              parsed.mediaKind === "audio" ||
              parsed.mediaKind === "video" ||
              parsed.mediaKind === "cover"
            ) {
              mediaKind = parsed.mediaKind;
            }
          } catch {
            // ignore malformed clientPayload
          }
        }

        return {
          allowedContentTypes: getAllowedMimeTypes(mediaKind),
          maximumSizeInBytes: MAX_FILE_SIZES[mediaKind],
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({
            userId: user.id,
            mediaKind,
          }),
        };
      },
      onUploadCompleted: async ({ blob, tokenPayload }) => {
        // DB persistence happens idempotently via /api/admin/media so localhost & production behave identically
        console.info("Vercel Blob upload completed:", blob.pathname, tokenPayload);
      },
    });

    return NextResponse.json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Nabigo ang pag-upload.";
    const status = message.startsWith("Hindi awtorisado") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
