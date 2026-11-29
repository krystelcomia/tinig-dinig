import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/dal";
import { transcribeFilipinoAudio } from "@/lib/stt";

export const maxDuration = 300;

export async function POST(request: Request) {
  const user = await getApiUser(request);
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Hindi awtorisado." }, { status: 403 });
  }

  try {
    const contentType = request.headers.get("content-type") || "";
    let result;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("audio");
      const audioUrl = form.get("audioUrl");

      if (file instanceof File && file.size > 0) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        result = await transcribeFilipinoAudio({
          audioBytes: bytes,
          mimeType: file.type || "audio/wav",
        });
      } else if (typeof audioUrl === "string" && audioUrl.startsWith("http")) {
        result = await transcribeFilipinoAudio({
          audioUrl,
          mimeType: String(form.get("mimeType") || "audio/mpeg"),
        });
      } else {
        return NextResponse.json(
          { error: "Walang audio file o URL na naipadala para sa transkripsyon." },
          { status: 400 }
        );
      }
    } else {
      const body = (await request.json()) as { audioUrl?: string; mimeType?: string };
      if (!body.audioUrl || !body.audioUrl.startsWith("http")) {
        return NextResponse.json(
          { error: "Kinakailangan ang wastong media URL para sa transkripsyon." },
          { status: 400 }
        );
      }
      result = await transcribeFilipinoAudio({
        audioUrl: body.audioUrl,
        mimeType: body.mimeType || "audio/mpeg",
      });
    }

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.error,
          details: result.details,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Transcription endpoint error:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Nagkaroon ng error sa proseso ng speech-to-text.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
