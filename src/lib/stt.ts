import "server-only";
import { transcribe } from "ai";

export interface TranscriptSegmentInput {
  segmentIndex: number;
  paragraphIndex: number;
  startSeconds: number;
  endSeconds: number;
  text: string;
}

export interface SttResult {
  ok: true;
  text: string;
  segments: TranscriptSegmentInput[];
  language: string;
  durationInSeconds: number | null;
  provider: string;
  model: string;
}

export interface SttFailure {
  ok: false;
  error: string;
  details?: string;
}

/**
 * Groups raw timestamped segments or words into natural readable sentences/clauses
 * and builds paragraph-broken transcript text without changing any spoken words.
 */
export function buildSegmentsFromRawTimings(
  rawText: string,
  rawSegments?: Array<{ text: string; startSecond: number; endSecond: number }>,
  rawWords?: Array<{ text: string; startSecond: number; endSecond: number }>
): { formattedText: string; segments: TranscriptSegmentInput[] } {
  const cleanText = rawText.replace(/\s+/g, " ").trim();

  if (rawSegments && rawSegments.length > 0) {
    // Merge overly tiny fragments into sentence-sized segments while keeping exact words
    const grouped: TranscriptSegmentInput[] = [];
    let bufferText = "";
    let bufferStart = rawSegments[0].startSecond;
    let bufferEnd = rawSegments[0].endSecond;
    let paragraphIdx = 0;

    for (let i = 0; i < rawSegments.length; i++) {
      const seg = rawSegments[i];
      const part = seg.text.trim();
      if (!part) continue;

      if (!bufferText) {
        bufferText = part;
        bufferStart = seg.startSecond;
        bufferEnd = seg.endSecond;
      } else {
        bufferText = `${bufferText} ${part}`;
        bufferEnd = Math.max(bufferEnd, seg.endSecond);
      }

      const endsSentence = /[.!?…]["”']?$/.test(bufferText);
      const longEnough = bufferText.length >= 110;
      const isLast = i === rawSegments.length - 1;

      if (endsSentence || longEnough || isLast) {
        grouped.push({
          segmentIndex: grouped.length,
          paragraphIndex: paragraphIdx,
          startSeconds: Number(bufferStart.toFixed(2)),
          endSeconds: Number(bufferEnd.toFixed(2)),
          text: bufferText.trim(),
        });
        bufferText = "";
        if (grouped.length % 3 === 0) {
          paragraphIdx += 1;
        }
      }
    }

    if (grouped.length > 0) {
      const paragraphs = new Map<number, string[]>();
      for (const s of grouped) {
        const list = paragraphs.get(s.paragraphIndex) ?? [];
        list.push(s.text);
        paragraphs.set(s.paragraphIndex, list);
      }
      const formattedText = Array.from(paragraphs.values())
        .map((sentences) => sentences.join(" "))
        .join("\n\n");

      return { formattedText, segments: grouped };
    }
  }

  if (rawWords && rawWords.length > 0) {
    const grouped: TranscriptSegmentInput[] = [];
    let wordsBuf: string[] = [];
    let segStart = rawWords[0].startSecond;
    let segEnd = rawWords[0].endSecond;
    let paragraphIdx = 0;

    for (let i = 0; i < rawWords.length; i++) {
      const w = rawWords[i];
      const token = w.text.trim();
      if (!token) continue;
      if (wordsBuf.length === 0) {
        segStart = w.startSecond;
      }
      wordsBuf.push(token);
      segEnd = w.endSecond;

      const joined = wordsBuf.join(" ");
      const endsSentence = /[.!?…]["”']?$/.test(token);
      const tooLong = wordsBuf.length >= 22;
      const isLast = i === rawWords.length - 1;

      if (endsSentence || tooLong || isLast) {
        grouped.push({
          segmentIndex: grouped.length,
          paragraphIndex: paragraphIdx,
          startSeconds: Number(segStart.toFixed(2)),
          endSeconds: Number(segEnd.toFixed(2)),
          text: joined,
        });
        wordsBuf = [];
        if (grouped.length % 3 === 0) {
          paragraphIdx += 1;
        }
      }
    }

    if (grouped.length > 0) {
      const paragraphs = new Map<number, string[]>();
      for (const s of grouped) {
        const list = paragraphs.get(s.paragraphIndex) ?? [];
        list.push(s.text);
        paragraphs.set(s.paragraphIndex, list);
      }
      return {
        formattedText: Array.from(paragraphs.values())
          .map((sentences) => sentences.join(" "))
          .join("\n\n"),
        segments: grouped,
      };
    }
  }

  // Fallback: sentence-split text into paragraphs cleanly
  return {
    formattedText: formatParagraphs(cleanText),
    segments: buildSegmentsFromText(formatParagraphs(cleanText), 0),
  };
}

function formatParagraphs(text: string): string {
  if (text.includes("\n\n")) return text.trim();
  const sentences = text.match(/[^.!?]+[.!?]+(?:\s|$)/g);
  if (!sentences || sentences.length <= 3) return text.trim();
  const chunks: string[] = [];
  for (let i = 0; i < sentences.length; i += 3) {
    chunks.push(
      sentences
        .slice(i, i + 3)
        .map((s) => s.trim())
        .join(" ")
    );
  }
  return chunks.join("\n\n");
}

/**
 * Builds ordered paragraph/sentence segments from verified/manual transcript text.
 * If mediaDurationSeconds > 0 and no exact timestamps exist, distributes timings proportionally
 * across character lengths ONLY as fallback alignment while never altering text.
 */
export function buildSegmentsFromText(
  text: string,
  mediaDurationSeconds = 0
): TranscriptSegmentInput[] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const items: Array<{ paragraphIndex: number; text: string }> = [];
  paragraphs.forEach((para, pIdx) => {
    const sentences = para.split(/(?<=[.!?…])\s+/).filter((s) => s.trim().length > 0);
    if (sentences.length === 0) {
      items.push({ paragraphIndex: pIdx, text: para });
    } else {
      for (const s of sentences) {
        items.push({ paragraphIndex: pIdx, text: s.trim() });
      }
    }
  });

  if (items.length === 0) return [];

  const totalChars = items.reduce((sum, item) => sum + Math.max(item.text.length, 1), 0);
  let cursor = 0;

  return items.map((item, idx) => {
    const share =
      mediaDurationSeconds > 0
        ? (Math.max(item.text.length, 1) / totalChars) * mediaDurationSeconds
        : 0;
    const startSeconds = Number(cursor.toFixed(2));
    cursor += share;
    const endSeconds = Number(
      (idx === items.length - 1 && mediaDurationSeconds > 0 ? mediaDurationSeconds : cursor).toFixed(2)
    );
    return {
      segmentIndex: idx,
      paragraphIndex: item.paragraphIndex,
      startSeconds,
      endSeconds,
      text: item.text,
    };
  });
}

async function transcribeWithGroqDirect(
  audioBytes: Uint8Array,
  mimeType: string
): Promise<SttResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not configured");

  const ext = mimeType.includes("wav")
    ? "wav"
    : mimeType.includes("mp4") || mimeType.includes("m4a")
      ? "m4a"
      : mimeType.includes("webm")
        ? "webm"
        : mimeType.includes("ogg")
          ? "ogg"
          : "mp3";

  const form = new FormData();
  const blob = new Blob([Buffer.from(audioBytes)], { type: mimeType || "audio/mpeg" });
  form.append("file", blob, `audio.${ext}`);
  form.append("model", "whisper-large-v3");
  form.append("language", "tl");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq STT failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    text?: string;
    language?: string;
    duration?: number;
    segments?: Array<{ text: string; start: number; end: number }>;
  };

  if (!data.text || !data.text.trim()) {
    throw new Error("Groq STT returned an empty transcript.");
  }

  const rawSegs = (data.segments ?? []).map((s) => ({
    text: s.text,
    startSecond: Number(s.start ?? 0),
    endSecond: Number(s.end ?? 0),
  }));

  const { formattedText, segments } = buildSegmentsFromRawTimings(data.text, rawSegs);

  return {
    ok: true,
    text: formattedText,
    segments,
    language: data.language ?? "tl",
    durationInSeconds: data.duration ?? null,
    provider: "groq",
    model: "whisper-large-v3",
  };
}

async function transcribeWithOpenAIDirect(
  audioBytes: Uint8Array,
  mimeType: string
): Promise<SttResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY not configured");

  const ext = mimeType.includes("wav")
    ? "wav"
    : mimeType.includes("mp4") || mimeType.includes("m4a")
      ? "m4a"
      : mimeType.includes("webm")
        ? "webm"
        : mimeType.includes("ogg")
          ? "ogg"
          : "mp3";

  const form = new FormData();
  form.append("file", new Blob([Buffer.from(audioBytes)], { type: mimeType || "audio/mpeg" }), `audio.${ext}`);
  form.append("model", "whisper-1");
  form.append("language", "tl");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "segment");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI STT failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    text?: string;
    language?: string;
    duration?: number;
    segments?: Array<{ text: string; start: number; end: number }>;
  };

  if (!data.text || !data.text.trim()) {
    throw new Error("OpenAI STT returned an empty transcript.");
  }

  const rawSegs = (data.segments ?? []).map((s) => ({
    text: s.text,
    startSecond: Number(s.start ?? 0),
    endSecond: Number(s.end ?? 0),
  }));

  const { formattedText, segments } = buildSegmentsFromRawTimings(data.text, rawSegs);

  return {
    ok: true,
    text: formattedText,
    segments,
    language: data.language ?? "tl",
    durationInSeconds: data.duration ?? null,
    provider: "openai",
    model: "whisper-1",
  };
}

/**
 * Transcribes Filipino/Tagalog spoken audio through Vercel AI Gateway (primary)
 * or configured direct STT providers. Never invents or paraphrases text on failure.
 */
export async function transcribeFilipinoAudio(input: {
  audioBytes?: Uint8Array;
  audioUrl?: string;
  mimeType?: string;
}): Promise<SttResult | SttFailure> {
  const errors: string[] = [];

  // Resolve audio bytes if URL provided (needed both for gateway reliability and direct fallback)
  let resolvedBytes = input.audioBytes;
  let resolvedMime = input.mimeType || "audio/mpeg";

  if (!resolvedBytes && input.audioUrl) {
    try {
      const resp = await fetch(input.audioUrl);
      if (!resp.ok) {
        return {
          ok: false,
          error: `Hindi ma-download ang media file para sa transkripsyon (HTTP ${resp.status}).`,
        };
      }
      resolvedMime = resp.headers.get("content-type") || resolvedMime;
      resolvedBytes = new Uint8Array(await resp.arrayBuffer());
    } catch (err) {
      return {
        ok: false,
        error: "Nabigo sa pagkuha ng audio file mula sa storage para sa transkripsyon.",
        details: err instanceof Error ? err.message : String(err),
      };
    }
  }

  if (!resolvedBytes || resolvedBytes.byteLength === 0) {
    return {
      ok: false,
      error: "Walang laman o hindi mabasa ang ibinigay na audio file.",
    };
  }

  const hasGatewayAuth = Boolean(
    process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN
  );

  // 1. Primary: Vercel AI Gateway (ElevenLabs Scribe v2 -> OpenAI Whisper-1 -> GPT-4o Transcribe)
  if (hasGatewayAuth) {
    const gatewayAttempts: Array<{
      model: string;
      providerOptions?: Record<string, Record<string, string | string[]>>;
    }> = [
      {
        model: "elevenlabs/scribe-v2",
        providerOptions: {
          elevenlabs: {
            languageCode: "tgl",
            timestampsGranularity: "word",
          },
        },
      },
      {
        model: "openai/whisper-1",
        providerOptions: {
          openai: {
            language: "tl",
            timestampGranularities: ["segment"],
          },
        },
      },
      {
        model: "openai/gpt-4o-transcribe",
        providerOptions: {
          openai: {
            language: "tl",
          },
        },
      },
    ];

    for (const attempt of gatewayAttempts) {
      try {
        const result = await transcribe({
          model: attempt.model,
          audio: resolvedBytes,
          providerOptions: attempt.providerOptions,
          abortSignal: AbortSignal.timeout(120_000),
        });

        if (result.text && result.text.trim().length > 0) {
          const { formattedText, segments } = buildSegmentsFromRawTimings(
            result.text,
            result.segments,
            result.words
          );

          return {
            ok: true,
            text: formattedText,
            segments,
            language: result.language || "tl",
            durationInSeconds: result.durationInSeconds ?? null,
            provider: "vercel-ai-gateway",
            model: attempt.model,
          };
        }
        errors.push(`${attempt.model}: walang naitalang salita sa audio.`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${attempt.model}: ${msg}`);
        // If AI Gateway requires billing verification or lacks credits, surface that clearly and break gateway loop
        if (
          msg.includes("credit card") ||
          msg.includes("insufficient_funds") ||
          msg.includes("customer_verification_required")
        ) {
          break;
        }
      }
    }
  } else {
    errors.push("AI Gateway token (AI_GATEWAY_API_KEY / VERCEL_OIDC_TOKEN) ay hindi naka-set.");
  }

  // 2. Direct provider fallbacks if configured
  if (process.env.GROQ_API_KEY) {
    try {
      return await transcribeWithGroqDirect(resolvedBytes, resolvedMime);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      return await transcribeWithOpenAIDirect(resolvedBytes, resolvedMime);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  return {
    ok: false,
    error:
      "Hindi nakabuo ng awtomatikong transkripsyon mula sa speech-to-text service. Maaari mong i-type o i-paste nang mano-mano ang eksaktong transkrip sa ibaba.",
    details: errors.join(" | "),
  };
}
